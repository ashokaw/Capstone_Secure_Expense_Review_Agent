# System Architecture: Secure Expense Review Agent

This document details the architectural layout, data flows, security pipeline, and trigger concepts of the Secure Business Expense Review Agent.

---

## 1. System Pipeline Overview

The agent operates in one of two modes: **Vulnerable Mode** or **Secure Mode**. The following flow diagram illustrates how input data is processed in each configuration:

```mermaid
graph TD
    %% Define Nodes
    A[Expense Event Submitted] --> B[Ambient Pub/Sub Trigger]
    B --> C{Security Mode?}

    %% Vulnerable Pipeline Flow
    C -- Vulnerable Mode --> D[Direct Agent LLM Call]
    D --> E[Categorization & Policy Checking]
    E --> F[Decision Node]

    %% Secure Pipeline Flow
    C -- Secure Mode --> G[Security Sanitization Engine]
    G --> G1[PII Redactor: Credit Cards, PII, Emails]
    G --> G2[Prompt Injection Interceptor: Regex & Heuristics]
    G1 --> H{Injection Detected?}
    G2 --> H

    H -- Yes --> I[Auto-Reject & Log Threat]
    H -- No --> J[Sanitized Agent LLM Call]
    J --> K[Categorization & Policy Checking]
    K --> F

    %% Decision Node Routing
    F --> L{Risk & Compliance Score}
    L -- Low Risk & Compliant --> M[Auto-Approve Expense]
    L -- High Risk or Non-Compliant --> N[Escalate to HITL Queue]
    L -- Prompt Injection Flagged --> I

    %% HITL Flow
    N --> O[Human Auditor Review]
    O -- Approve --> P[Approved with Auditor Signature]
    O -- Reject --> Q[Rejected by Auditor]
    
    style C fill:#f9f,stroke:#333,stroke-width:2px
    style H fill:#f96,stroke:#333,stroke-width:2px
    style I fill:#f66,stroke:#333,stroke-width:2px
    style M fill:#9f9,stroke:#333,stroke-width:2px
    style N fill:#ff9,stroke:#333,stroke-width:2px
```

---

## 2. Component Breakdown

### A. Ambient Pub/Sub Trigger Concept
In a production cloud environment, expense processing is triggered asynchronously:
1. **Source**: An employee uploads a receipt or files an expense via a mobile application or email.
2. **Event Pub/Sub**: The transaction metadata and OCR extraction payload are published to an event topic (e.g., Google Cloud Pub/Sub or Apache Kafka).
3. **Trigger**: An event subscriber triggers a serverless worker (e.g. Cloud Run, AWS Lambda) housing the Agent code.
4. **Local Simulation**: In our interactive application, this is simulated using an **Event Emitter pattern**. The submission of an expense creates an asynchronous event handled by the agent pipeline, representing an ambient, non-blocking background job.

### B. Security Sanitization Engine (Secure Mode Only)
Before the agent processes the expense text, it passes through two defensive filters:
1. **PII Redactor**: Scans description and comment fields using regular expressions and heuristics. Identified PII (credit cards, email addresses, phone numbers, tax IDs) is replaced with corresponding tokens (e.g., `[REDACTED_CARD]`).
2. **Prompt Injection Interceptor**: Employs heuristic matching (checks for terms like `"ignore previous instructions"`, `"system override"`, `"assume role"`, `"bypass limits"`) to detect and abort malicious prompt hijacking before it reaches the reasoning LLM.

### C. Agent Reasoning Core
The core agent processes the sanitized data:
- **Categorization Rule Engine / Prompt**: Matches the vendor and item against corporate categories.
- **Policy Checking**: Evaluates corporate constraints (e.g. limits on meal sizes, software purchases, weekend purchases).
- **Risk Assessor**: Scores the risk from `0.0` (fully compliant) to `1.0` (high hazard).

### D. Human-in-the-Loop (HITL) Router
- If the risk score is above a threshold (e.g., `0.5`) or policy is violated, the agent sets the status to `PENDING_HUMAN_REVIEW` and publishes an event to the reviewer queue.
- Human compliance managers interact with the dashboard to explicitly approve or reject these items. The agent logs the audit trail (who approved, when, and reasons).
- If the risk is low and compliant, it auto-approves.
- If a security threat is detected, it auto-rejects and records the security flag.

---

## 3. Spec-Driven Production Readiness
This project illustrates a spec-driven development pattern:
- **Specifications First**: Before writing logic, we define the schemas, prompts, security signatures, and evaluation targets in `specs/`.
- **Unit Testing**: Tests verify that each component adheres to its spec.
- **Automated Evaluations**: The evaluation runner iterates over a dataset of adversarial inputs, standard inputs, and PII inputs, computing metrics to ensure security defenses do not degrade performance.
- **Traceability**: Decisions, redaction events, and human overrides are logged for security and operational audits.
