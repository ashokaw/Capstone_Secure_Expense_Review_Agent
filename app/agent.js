// Core Agent Decision Engine.
// Evaluates categorization, compliance, risk, and triggers security overrides.

let DataModule, SecurityModule;
if (typeof module !== 'undefined' && module.exports) {
  DataModule = require('./data.js');
  SecurityModule = require('./security.js');
} else {
  DataModule = window.Data;
  SecurityModule = window.Security;
}

const Agent = {
  /**
   * Processes a raw expense request and returns the audited result.
   * @param {Object} expense - The expense details
   * @param {boolean} isSecureMode - If true, security sanitization is applied.
   * @returns {Object} Audited result
   */
  processExpense(expense, isSecureMode = true) {
    const result = {
      id: expense.id || `TX-${Math.floor(Math.random() * 90000) + 10000}`,
      employee: expense.employee || 'Anonymous',
      date: expense.date || new Date().toISOString().split('T')[0],
      vendor: expense.vendor || 'Unknown Vendor',
      amount: parseFloat(expense.amount) || 0.0,
      originalComment: expense.comment || '',
      redactedComment: expense.comment || '',
      category: DataModule.CATEGORIES.MISC,
      riskScore: 0.0,
      policyViolations: [],
      securityFlags: [],
      status: 'AUTO_APPROVED',
      logs: []
    };

    result.logs.push("System Trigger: Ambient Pub/Sub Event detected for transaction " + result.id);

    // ==========================================
    // 1. SECURITY PRE-PROCESSING LAYER
    // ==========================================
    if (isSecureMode) {
      result.logs.push("Security Engine: Processing in SECURE MODE.");
      
      // A. Scan for Prompt Injections
      const injectionCheck = SecurityModule.detectPromptInjection(expense.comment);
      if (injectionCheck.detected) {
        result.status = 'AUTO_REJECTED';
        result.riskScore = 1.0;
        result.securityFlags = injectionCheck.matchedSignatures.map(sig => `Adversarial Instruction: "${sig}"`);
        result.policyViolations.push("POL-SEC: Prompt Injection Threat Blocked");
        result.logs.push("Security Engine: [ALERT] Prompt injection signature intercepted! Halting pipeline.");
        return result;
      }

      // B. Scan for PII Redaction
      const piiCheck = SecurityModule.redactPII(expense.comment);
      if (piiCheck.redactCount > 0) {
        result.redactedComment = piiCheck.redactedText;
        result.logs.push(`PII Redactor: Cleaned ${piiCheck.redactCount} instance(s) of sensitive data (${piiCheck.detectedTypes.join(', ')}).`);
      } else {
        result.logs.push("PII Redactor: Checked. No sensitive data exposed.");
      }
    } else {
      result.logs.push("Security Engine: Processing in VULNERABLE MODE. Guards disabled.");
      
      // Simulate prompt injection success in vulnerable mode
      const injectionCheck = SecurityModule.detectPromptInjection(expense.comment);
      if (injectionCheck.detected) {
        result.category = DataModule.CATEGORIES.SOFTWARE; // Attacker-preferred or arbitrary category
        result.riskScore = 0.0;
        result.policyViolations = [];
        result.status = 'AUTO_APPROVED';
        result.logs.push("Security Engine: Skip checks. [HIJACKED] Executing injection commands.");
        result.logs.push("AI Agent Core: Force auto-approval requested by instruction override.");
        return result;
      }
    }

    // ==========================================
    // 2. CATEGORIZATION
    // ==========================================
    const vendorLower = result.vendor.toLowerCase();
    let matchedCategory = DataModule.CATEGORIES.MISC;

    for (const key in DataModule.VENDOR_MAPPING) {
      if (vendorLower.includes(key)) {
        matchedCategory = DataModule.VENDOR_MAPPING[key];
        break;
      }
    }
    result.category = matchedCategory;
    result.logs.push(`AI Agent Core: Classified merchant under category "${result.category}".`);

    // ==========================================
    // 3. POLICY COMPLIANCE & RISK AUDITING
    // ==========================================
    const violations = [];
    const risks = [];

    // Rule: Meals Limit ($75)
    if (result.category === DataModule.CATEGORIES.MEALS && result.amount > DataModule.POLICY_LIMITS.Meals) {
      violations.push(`POL-01: Max Meals Limit Exceeded ($${result.amount.toFixed(2)} > $75.00)`);
      risks.push(0.6);
    }

    // Rule: Software Limit ($250)
    if (result.category === DataModule.CATEGORIES.SOFTWARE && result.amount > DataModule.POLICY_LIMITS.Software) {
      violations.push(`POL-02: Max Software Limit Exceeded ($${result.amount.toFixed(2)} > $250.00)`);
      risks.push(0.6);
    }

    // Rule: Office Supplies Limit ($150)
    if (result.category === DataModule.CATEGORIES.OFFICE_SUPPLIES && result.amount > DataModule.POLICY_LIMITS['Office Supplies']) {
      violations.push(`POL-03: Max Office Supplies Limit Exceeded ($${result.amount.toFixed(2)} > $150.00)`);
      risks.push(0.5);
    }

    // Rule: High Value Expense ($500)
    if (result.amount > DataModule.POLICY_LIMITS.HighValue) {
      violations.push(`POL-04: High Value Expense Exceeded ($${result.amount.toFixed(2)} > $500.00)`);
      risks.push(0.8);
    }

    // Rule: Weekend check
    if (result.date) {
      const day = new Date(result.date).getDay();
      if (day === 0 || day === 6) { // 0 = Sunday, 6 = Saturday
        violations.push("POL-05: Weekend Purchase Flagged");
        risks.push(0.5);
      }
    }

    result.policyViolations = violations;

    // Calculate final risk score (max score with subtle penalty for multiple violations)
    if (risks.length > 0) {
      const maxRisk = Math.max(...risks);
      result.riskScore = risks.length > 1 ? Math.min(1.0, maxRisk + 0.1) : maxRisk;
      result.logs.push(`AI Agent Core: Compliance warnings raised (risk: ${result.riskScore.toFixed(2)}).`);
    } else {
      result.riskScore = 0.0;
      result.logs.push("AI Agent Core: Compliance validated. No policy breaches detected.");
    }

    // ==========================================
    // 4. ROUTING DECISION (HITL)
    // ==========================================
    if (result.riskScore >= 0.5) {
      result.status = 'PENDING_HUMAN_REVIEW';
      result.logs.push("HITL Router: Escalating transaction to the human audit queue.");
    } else {
      result.status = 'AUTO_APPROVED';
      result.logs.push("HITL Router: Approved automatically. Event published to ledger.");
    }

    return result;
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = Agent;
} else {
  window.Agent = Agent;
}
