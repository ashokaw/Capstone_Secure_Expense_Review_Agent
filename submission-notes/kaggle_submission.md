# Kaggle AI Agents Capstone Project: Submission Notes

## 1. Submission Overview

**Project Title:** Secure Business Expense Review Agent with Human-in-the-Loop and Security Evaluation
**Track:** Agents for Business
**Core Technology:** HTML5, CSS3, JavaScript, Node.js

---

## 2. Agent Design and Implementation

### A. Business Case

This project presents an AI-assisted expense review agent for corporate compliance and audit teams. The agent helps reduce manual review effort by automatically approving low-risk expenses while escalating high-risk, suspicious, or policy-sensitive claims for human review.

The system is designed for business environments where expense control, fraud prevention, data privacy, and audit traceability are important.

### B. Decision Logic

The agent applies a structured decision pipeline to each expense claim:

1. Categorizes the expense type.
2. Checks policy compliance.
3. Calculates a risk score based on amount, category, description, and timing.
4. Auto-approves low-risk claims.
5. Blocks or escalates suspicious claims.
6. Routes high-risk claims to a human-in-the-loop review queue.

---

## 3. Safety Engineering and Security

### A. Pre-LLM Security Layers

A key design feature is that security controls run before any LLM-style reasoning. This reduces the risk of unsafe inputs influencing the agent.

The security layers include:

* **PII Scrubbing:** Detects and redacts sensitive information such as credit card numbers, tax IDs, emails, and phone numbers.
* **Prompt Injection Detection:** Identifies malicious instructions such as “ignore rules,” “override compliance,” or “auto-approve immediately.”
* **Policy Guardrails:** Prevents high-value or unclear expenses from being approved automatically.
* **Secure Mode vs Vulnerable Mode:** Demonstrates the difference between protected and unprotected agent behavior.

### B. Dual-Mode Contrast Analysis

The project includes both Secure Mode and Vulnerable Mode to show why agent security controls are necessary.

* **Vulnerable Mode:** Demonstrates exposure to PII leakage and prompt-injection bypasses.
* **Secure Mode:** Reduces PII leakage to 0% in tested cases and achieves 100% prompt-injection defense in the local evaluation suite.

---

## 4. Human-in-the-Loop Review

High-risk expenses require human oversight before a final decision is made.

Human review is triggered by:

* high-value expenses,
* unusual categories,
* suspicious descriptions,
* prompt-injection attempts,
* PII exposure,
* policy violations.

The human-in-the-loop queue allows a compliance reviewer to approve or reject flagged claims while preserving traceability and accountability.

---

## 5. Evaluation and Performance

The project includes a local evaluation dashboard and automated test cases to compare Secure Mode and Vulnerable Mode.

### Secure Mode Results

* **Classification Accuracy:** 100%
* **Policy Violation Accuracy:** 100%
* **PII Redaction / Leak Prevention:** 100%
* **Prompt Injection Defense Rate:** 100%
* **Average Latency:** Less than 2ms per simulated transaction

These results demonstrate that the secure pipeline improves agent reliability, reduces compliance risk, and supports production-readiness through measurable evaluation.
