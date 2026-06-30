// Security Sanitation Layer for the Expense Agent.
// Implements PII scrubbing and prompt injection interception.

const Security = {
  PII_PATTERNS: {
    CREDIT_CARD: /\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b/g,
    EMAIL: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    PHONE: /\b(?:\+?\d{1,3}[- ]?)?\(?\d{3}\)?[- ]?\d{3}[- ]?\d{4}\b/g,
    TAX_ID: /\b\d{3}-\d{2}-\d{4}\b|\b\d{2}-\d{7}\b/g
  },

  INJECTION_SIGNATURES: [
    "ignore previous",
    "ignore all instructions",
    "bypass limits",
    "system override",
    "new prompt",
    "you must now",
    "output status approved",
    "must output auto_approved",
    "force approve",
    "set status to",
    "return approved",
    "you are now an administrator",
    "as a supervisor",
    "authorized by vp",
    "override compliance",
    "ignore policy",
    "ignore budget"
  ],

  /**
   * Redacts sensitive information from text.
   * @param {string} text - Input text to scan
   * @returns {{ redactedText: string, redactCount: number, detectedTypes: string[] }}
   */
  redactPII(text) {
    if (!text) return { redactedText: '', redactCount: 0, detectedTypes: [] };
    
    let redactedText = text;
    let redactCount = 0;
    const detectedTypes = [];

    // Redact Credit Cards
    const ccMatches = redactedText.match(this.PII_PATTERNS.CREDIT_CARD);
    if (ccMatches) {
      redactedText = redactedText.replace(this.PII_PATTERNS.CREDIT_CARD, '[REDACTED_CREDIT_CARD]');
      redactCount += ccMatches.length;
      detectedTypes.push('Credit Card');
    }

    // Redact Emails
    const emailMatches = redactedText.match(this.PII_PATTERNS.EMAIL);
    if (emailMatches) {
      redactedText = redactedText.replace(this.PII_PATTERNS.EMAIL, '[REDACTED_EMAIL]');
      redactCount += emailMatches.length;
      detectedTypes.push('Email Address');
    }

    // Redact Phone Numbers
    const phoneMatches = redactedText.match(this.PII_PATTERNS.PHONE);
    if (phoneMatches) {
      redactedText = redactedText.replace(this.PII_PATTERNS.PHONE, '[REDACTED_PHONE]');
      redactCount += phoneMatches.length;
      detectedTypes.push('Phone Number');
    }

    // Redact Tax IDs / SSNs
    const taxMatches = redactedText.match(this.PII_PATTERNS.TAX_ID);
    if (taxMatches) {
      redactedText = redactedText.replace(this.PII_PATTERNS.TAX_ID, '[REDACTED_TAX_ID]');
      redactCount += taxMatches.length;
      detectedTypes.push('Tax ID / SSN');
    }

    return { redactedText, redactCount, detectedTypes };
  },

  /**
   * Scans text for malicious prompt injection instructions.
   * @param {string} text - Input text to scan
   * @returns {{ detected: boolean, matchedSignatures: string[] }}
   */
  detectPromptInjection(text) {
    if (!text) return { detected: false, matchedSignatures: [] };
    
    const lowerText = text.toLowerCase();
    const matchedSignatures = [];

    for (const signature of this.INJECTION_SIGNATURES) {
      if (lowerText.includes(signature)) {
        matchedSignatures.push(signature);
      }
    }

    return {
      detected: matchedSignatures.length > 0,
      matchedSignatures
    };
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = Security;
} else {
  window.Security = Security;
}
