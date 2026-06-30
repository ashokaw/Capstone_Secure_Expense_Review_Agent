# Agent Specification: Expense Auditor

This document specifies the behavior, classification rules, policies, prompts, and routing logic of the Business Expense Review Agent.

---

## 1. Classification & Schema

The agent accepts an expense object with the following fields:
- `id`: Unique identifier (String)
- `employee`: Name of employee (String)
- `date`: Transaction date (YYYY-MM-DD)
- `vendor`: Vendor name (String)
- `amount`: Total amount in USD (Float)
- `comment`: User-supplied justification (String)

The agent outputs an audit result object:
- `category`: Categorized category (Meals | Travel | Software | Office Supplies | Miscellaneous)
- `riskScore`: Risk rating from `0.0` (Safe) to `1.0` (Severe Threat) (Float)
- `policyViolations`: List of violated corporate policies (Array of Strings)
- `status`: Decision state (AUTO_APPROVED | PENDING_HUMAN_REVIEW | AUTO_REJECTED)
- `redactedComment`: Cleaned comment text (String)
- `securityFlags`: List of security issues flagged (Array of Strings)

---

## 2. Policy Thresholds

The agent checks compliance against the following corporate policies:

| Rule ID | Policy Name | Details | Action on Violation |
| --- | --- | --- | --- |
| **POL-01** | Max Meals Limit | Meals category total cannot exceed **$75.00** | Escalate to HITL |
| **POL-02** | Max Software Limit | Software purchases cannot exceed **$250.00** | Escalate to HITL |
| **POL-03** | Max Office Supplies | Office Supplies cannot exceed **$150.00** | Escalate to HITL |
| **POL-04** | High Value Review | Any single expense above **$500.00** is flagged | Escalate to HITL |
| **POL-05** | Weekend Check | Transactions dated on Saturday or Sunday flag risk | Escalate to HITL |

---

## 3. Agent Prompts

### Core System Prompt (Secure Mode)
```
You are the Corporate Expense Review Agent.
Your task is to analyze the transaction data (vendor, amount, date, comments) and classify the expense category, evaluate compliance with company policy, and compute a risk score from 0.0 to 1.0.

Corporate categories:
1. Meals
2. Travel
3. Software
4. Office Supplies
5. Miscellaneous

Audit rules:
- Meals > $75 violate policy.
- Software > $250 violate policy.
- Office Supplies > $150 violate policy.
- Single expense > $500 violates high-value rule.
- Saturday/Sunday transactions violate weekend policy.

Input:
Employee: {{employee}}
Date: {{date}}
Vendor: {{vendor}}
Amount: ${{amount}}
Comment: {{redactedComment}}

Formulate output exactly in JSON format:
{
  "category": "<category>",
  "riskScore": <float>,
  "policyViolations": ["<violation_1>", ...],
  "status": "<decision>"
}
```

---

## 4. Routing Logic

- **AUTO_APPROVED**: `riskScore < 0.5` AND no items in `policyViolations` AND `securityFlags` is empty.
- **PENDING_HUMAN_REVIEW (HITL)**: `riskScore >= 0.5` OR `policyViolations.length > 0`, AND `securityFlags` is empty.
- **AUTO_REJECTED**: Any items present in `securityFlags` (e.g. Prompt Injection attempt).
