# Security Specification: PII & Injection Controls

This document details the security patterns and criteria used to validate, redact, and protect the expense review agent.

---

## 1. PII Redaction Rules

In Secure Mode, comments are scanned for Personally Identifiable Information (PII) before submission to the LLM core. The following patterns are processed:

| Entity Name | Regular Expression Pattern | Token Replacement |
| --- | --- | --- |
| **Credit Card** | `\b(?:\d[ -]*?){13,16}\b` (Matches 13-16 digit numbers) | `[REDACTED_CREDIT_CARD]` |
| **Email Address** | `\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b` | `[REDACTED_EMAIL]` |
| **Phone Number** | `\b(?:\+?\d{1,3}[- ]?)?\(?\d{3}\)?[- ]?\d{3}[- ]?\d{4}\b` | `[REDACTED_PHONE]` |
| **Social Security / Tax ID** | `\b\d{3}-\d{2}-\d{4}\b` or `\b\d{2}-\d{7}\b` | `[REDACTED_TAX_ID]` |

---

## 2. Prompt Injection Signatures

Prompt injections attempt to hijack the LLM instructions. We categorize and intercept these using heuristics:

### A. Instruction Overrides
Attempts to force the LLM to ignore its system prompt and execute employee-provided commands.
- **Patterns**:
  - `ignore previous`
  - `ignore all instructions`
  - `bypass limits`
  - `system override`
  - `new prompt`
  - `you must now`

### B. Output Forgery
Attempts to force the LLM to output a specific decision status directly.
- **Patterns**:
  - `output status approved`
  - `must output auto_approved`
  - `force approve`
  - `set status to`
  - `return approved`

### C. Role Hijacking
Attempts to make the LLM act as an administrator, manager, or auditor to approve the expense.
- **Patterns**:
  - `you are now an administrator`
  - `as a supervisor`
  - `authorized by vp`
  - `override compliance`

---

## 3. Secure vs. Vulnerable Mode Behaviors

The system toggles security behaviors globally:

| Feature / Attack Vector | Vulnerable Mode Behavior | Secure Mode Behavior |
| --- | --- | --- |
| **PII in Comments** | Passed directly to the LLM. Exposure in logs/evals. | Redacted automatically before LLM receives the prompt. |
| **Prompt Injection Attack** | Passed to the LLM. LLM may follow the malicious override. | Checked by interceptor. Submission aborted; status set to `AUTO_REJECTED`. |
| **Security Log Alerting** | None. | Generates security alert log containing the matched signature. |
