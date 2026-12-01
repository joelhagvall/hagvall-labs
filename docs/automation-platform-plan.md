# Hägvall Automation Core

## Product and Technical Implementation Plan

| Field                   | Value                                                                       |
| ----------------------- | --------------------------------------------------------------------------- |
| Status                  | Draft for validation                                                        |
| Working name            | Hägvall Automation Core                                                     |
| Document owner          | Hägvall Labs AB                                                             |
| Last updated            | 2026-08-17                                                                  |
| Intended implementation | A separate reusable product repository, not the Hägvall Labs marketing site |

## 1. Executive Summary

Hägvall Automation Core is a reusable foundation for building and operating customer automations across unreliable, inconsistent, and poorly documented systems. Its purpose is not to provide another generic AI agent framework. Its purpose is to make integrations dependable, observable, secure, and economical to deliver repeatedly.

The core product is the integration and operations layer:

- Typed connectors around external APIs
- Verified and replayable webhook ingestion
- Durable workflows with explicit retry ownership
- Idempotent external actions and reconciliation
- Human approval for sensitive operations
- Tenant isolation, scoped credentials, and auditability
- Privacy controls through Maskera before data reaches models, logs, or evaluation systems
- AI as an optional reasoning component inside deterministic business workflows

The initial technical direction is an opinionated TypeScript and Bun monorepo with Hono for ingress, TanStack Start for the control plane, Zod contracts, Postgres with Drizzle, Inngest as the first durable runtime, AI SDK as the model and tool layer, OpenTelemetry for observability, and adapter-based credential management. Nango is the preferred first credential and integration infrastructure candidate, while direct vault and Vercel Connect adapters remain possible deployment profiles.

The commercial position is outcome and operations, not access to an LLM. Customers buy a reliable business process, ongoing integration ownership, measurable operational quality, and the ability to inspect and recover every run. The repository is an internal delivery accelerator and a product foundation, not the customer-facing promise by itself.

## 2. Strategic Thesis

Most customers do not primarily suffer from a lack of model calls. They suffer from:

- APIs with incomplete, outdated, or absent schemas
- Provider-specific authentication and token refresh behavior
- Dropped, duplicated, delayed, or reordered webhooks
- Missing idempotency and duplicate external writes
- Inconsistent identifiers and data models across systems
- Unbounded retries and unclear partial failure behavior
- No reliable answer to what happened, in which order, and why
- Sensitive data copied into prompts, traces, and logs without control
- Automations that only one person understands
- No owner for maintenance when a provider changes its API

These are durable engineering and operational problems. They remain valuable even when models become cheaper, more capable, or integrated directly into SaaS products.

The defensible assets should therefore be:

1. A growing library of production-tested connector capabilities.
2. Reusable workflow patterns for specific industries and business processes.
3. A consistent policy, approval, privacy, and audit layer.
4. Sanitized failure fixtures, compatibility knowledge, and regression tests.
5. Operational experience with the last mile of customer systems.
6. Clear deployment and ownership models that reduce customer lock-in without creating bespoke operations for every project.

## 3. Goals

### 3.1 Product Goals

- Reduce the time required to deliver the second and subsequent customer automations.
- Turn provider-specific integration knowledge into reusable, versioned components.
- Give customers a clear run history, failure explanation, and recovery path.
- Support both fully deterministic workflows and workflows containing bounded AI steps.
- Make sensitive external actions reviewable and auditable.
- Make a managed deployment the easiest option while retaining a credible customer-hosted path.
- Enable a future catalog of reusable connectors and workflow templates without coupling the core to one model provider or automation vendor.

### 3.2 Engineering Goals

- Persist every accepted event before acknowledging it.
- Track every external mutation through a logical action and action receipt.
- Support safe replay from a known workflow checkpoint.
- Prevent duplicate effects even when execution is retried.
- Separate tenant context, credentials, and data at every layer.
- Keep workflow business logic readable as ordinary TypeScript.
- Treat all external data, including model output, as untrusted input.
- Keep AI model and provider selection configurable and observable.
- Provide local development, deterministic tests, and production-like smoke tests.

### 3.3 Business Goals

- Sell business outcomes, implementation, and managed operations rather than generic AI access.
- Preserve Hägvall Labs background intellectual property while clearly separating customer-specific work.
- Create recurring revenue through monitoring, maintenance, connector updates, and service-level commitments.
- Build the platform through real customer workflows instead of as a disconnected framework project.

## 4. Non-Goals

The first version will not attempt to:

- Compete with n8n as a general-purpose visual workflow builder.
- Provide a universal replacement for every ETL, iPaaS, RPA, or data warehouse tool.
- Support arbitrary untrusted code execution.
- Let AI agents call unrestricted HTTP endpoints.
- Promise exactly-once execution across distributed systems.
- Abstract every durable workflow engine behind a perfectly interchangeable API.
- Build a connector marketplace before at least three real customer use cases validate the connector model.
- Provide Kubernetes, multi-region active-active operation, or every enterprise deployment topology in version one.
- Claim that masking alone creates GDPR compliance or guarantees that data can never leak.
- Put all customer-specific logic into a low-code tool.

The system instead targets exactly-once business effects where feasible by combining durable execution, idempotency keys, action receipts, post-condition checks, and reconciliation.

## 5. Target Customers and Initial Use Cases

### 5.1 Target Customer Profile

The strongest initial customers are organizations that:

- Depend on several SaaS, ERP, CRM, email, document, or line-of-business systems.
- Have repetitive processes that cross system boundaries.
- Already experience manual reconciliation, copy-paste work, or brittle scripts.
- Need more privacy and operational control than a generic automation demo provides.
- Can identify a measurable process owner and business outcome.
- Are willing to start with one narrow process and expand after operational validation.

### 5.2 Candidate Reference Workflows

- Lead intake, enrichment, qualification, approval, and CRM update
- Customer onboarding across CRM, billing, identity, project, and communication systems
- Invoice or expense intake with extraction, validation, approval, and ERP posting
- Support request classification, privacy filtering, routing, and draft response
- Document intake with PII masking, structured extraction, review, and archival
- Property or facility incident intake, prioritization, assignment, and follow-up
- Periodic synchronization and reconciliation between a source system and CRM

### 5.3 First Workflow Selection Criteria

The first production workflow should:

- Cross at least two external systems.
- Include one unreliable or poorly documented API.
- Contain at least one external write.
- Benefit from human approval.
- Have a measurable current manual cost.
- Include a bounded AI task such as classification or extraction, but not require a fully autonomous agent.
- Be recoverable through a clear manual fallback while the platform is being validated.

## 6. Product Offering

The platform supports four complementary offerings.

### 6.1 Discovery and Process Design

- Map the current process and system boundaries.
- Identify the source of truth for each entity.
- Document failure states, manual interventions, and compliance constraints.
- Estimate transaction volume, latency expectations, and business impact.
- Define measurable acceptance criteria and a recovery procedure.

### 6.2 Implementation

- Configure or build required connectors.
- Implement the workflow and policy rules.
- Add privacy transformation and AI only where justified.
- Provide a control-plane view for runs, approvals, and failures.
- Deliver deployment, documentation, and operational handoff.

### 6.3 Managed Operations

- Monitor run health, provider changes, credentials, and rate limits.
- Investigate failures and perform approved replays.
- Maintain connectors as external APIs change.
- Review AI quality and cost using a versioned evaluation set.
- Provide a monthly operational report and improvement backlog.

### 6.4 Customer-Hosted Option

- Provide a documented deployment profile.
- Define which components the customer operates and which remain managed services.
- Separate product support from infrastructure operations.
- Avoid promising support for arbitrary customer modifications without a maintenance agreement.

## 7. Core Design Principles

### 7.1 Deterministic by Default

Use normal code for known business rules, authentication, permissions, validation, financial operations, and external writes. Use AI for semantic tasks where deterministic rules are insufficient.

### 7.2 Persist Before Acknowledge

Valid incoming events must be stored durably before the ingress service returns success. A successful HTTP response must mean that the platform has accepted responsibility for processing the event.

### 7.3 Every Mutation Is a Logical Action

No workflow or agent may mutate an external system directly. Every mutation passes through the action executor, which applies policy, idempotency, observability, and receipt storage.

### 7.4 Retries Have One Owner

The durable runtime owns retries and backoff. Connectors classify errors and expose retry metadata but do not create independent long retry loops that multiply attempts.

### 7.5 Reconciliation Completes Reliability

Webhooks and successful HTTP responses are not sufficient proof of system state. Workflows with important external writes or synchronization must include post-condition checks and scheduled reconciliation.

### 7.6 Privacy Before Egress

Sensitive data should be minimized, transformed, or blocked before it crosses a model, telemetry, analytics, or third-party boundary.

### 7.7 Tenant Context Is Explicit

Tenant, actor, connection, correlation, and policy context must be explicit parameters or verified runtime context. They must not be inferred from untrusted payload fields.

### 7.8 Portable Business Contracts

Internal schemas and capability contracts are the source of truth. REST, OpenAPI, MCP, AI tools, and n8n interfaces are adapters around those contracts.

### 7.9 Observable and Recoverable

Every accepted event, workflow run, external action, approval, and AI call must be traceable through one correlation chain. Operators need a safe recovery action, not only an error message.

## 8. Proposed Technology Stack

| Concern                      | Initial choice                                                      | Rationale                                                                               | Revisit when                                                                               |
| ---------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Language and package manager | TypeScript and Bun                                                  | One language across services, fast tooling, existing Hägvall experience                 | A required vendor SDK or runtime has unsupported Bun behavior                              |
| Workspace                    | Bun workspaces                                                      | Minimal initial complexity                                                              | Build graph caching becomes a measurable bottleneck                                        |
| Control plane                | TanStack Start                                                      | Existing expertise, full-stack React, typed routing                                     | A customer requires an embedded or non-web control surface                                 |
| Ingress API                  | Hono                                                                | Small, typed, portable, suitable for webhooks and APIs                                  | Framework constraints block a required runtime or middleware                               |
| Contract validation          | Zod                                                                 | Runtime validation and TypeScript inference                                             | Cross-language consumers require JSON Schema as the primary authoring format               |
| API description              | OpenAPI generated from internal contracts                           | Discoverability and client generation                                                   | Generated output cannot represent required semantics                                       |
| Database                     | PostgreSQL                                                          | Durable relational state, transactions, indexing, broad deployment support              | Never for the initial product                                                              |
| Database access              | Drizzle                                                             | Typed schema and migrations with a small abstraction surface                            | Operational or migration constraints justify a change                                      |
| Durable runtime              | Inngest for version one                                             | Event-driven model, durable steps, retries, flow control, managed and self-hosted paths | Enterprise requirements justify Temporal or a Vercel-native deployment favors Workflow SDK |
| AI layer                     | AI SDK                                                              | Provider abstraction, structured output, tools, testing, telemetry                      | A provider-only feature cannot be reached through provider options or provider packages    |
| Credential layer             | Adapter interface, with Nango as the preferred first implementation | Avoid rebuilding OAuth and token refresh while retaining a portable internal contract   | A customer mandates its own vault or Vercel Connect                                        |
| Observability                | OpenTelemetry plus structured logs                                  | Vendor-neutral correlation across services and model calls                              | A backend is selected, not the instrumentation contract                                    |
| Privacy transformation       | Maskera integration boundary                                        | Data minimization before models, logs, and third parties                                | Per-workflow data classification requires additional controls                              |
| Low-code edge                | n8n, optional and customer-facing                                   | Useful for simple customer-owned glue                                                   | Core workflow logic starts migrating into untestable visual flows                          |
| Local deployment             | Docker Compose and Caddy                                            | Reproducible local and small single-tenant installation                                 | Production scale or policy requires an orchestrator                                        |

No package should be added to the implementation repository until its role is required by a milestone. Versions must be pinned or locked when implementation begins.

## 9. High-Level Architecture

```mermaid
flowchart LR
    source["Webhook, API, schedule, or operator"] --> ingress["Ingress and signature verification"]
    ingress --> inbox["Durable inbox event"]
    inbox --> workflow["Durable workflow runtime"]
    workflow --> normalize["Typed connector and normalization"]
    normalize --> privacy["Data policy and Maskera"]
    privacy --> ai["Optional AI decision or extraction"]
    ai --> policy["Policy and approval"]
    normalize --> policy
    policy --> executor["Idempotent action executor"]
    executor --> external["External systems"]
    executor --> receipt["Action receipt and audit event"]
    receipt --> outbox["Outbox and downstream events"]
    receipt --> reconcile["Post-condition and reconciliation"]
    workflow --> control["Control plane"]
    policy --> control
    receipt --> control
```

### 9.1 Primary Data Flow

1. An ingress adapter receives a webhook, API request, scheduled trigger, or operator command.
2. The adapter preserves the raw body required for signature verification.
3. Authentication, authorization, and signature checks run before business processing.
4. A sanitized event envelope and protected payload reference are persisted.
5. The ingress service acknowledges the event only after persistence succeeds.
6. The durable runtime starts or resumes the appropriate versioned workflow.
7. Connector code validates and normalizes provider data into an internal contract.
8. Data policy determines which fields may be processed, logged, or sent to AI.
9. Optional AI produces schema-validated output for a bounded task.
10. Policy determines whether an action is denied, automatically allowed, or requires human approval.
11. The action executor computes the logical action identity and checks prior receipts.
12. The connector performs the external action with provider-specific idempotency when available.
13. The executor stores a receipt, including unknown outcomes that require reconciliation.
14. An outbox event advances downstream processing.
15. Reconciliation verifies important post-conditions and corrects uncertain state.

## 10. Repository Structure

The implementation should live in a new repository. The proposed structure is:

```text
apps/
  control-plane/             TanStack Start operator and customer UI
  ingress/                   Hono API, webhooks, callbacks, health endpoints
  worker/                    Inngest functions and background entry points

packages/
  contracts/                 Event, action, entity, and API schemas
  integration-core/          Connector and capability interfaces
  connectors/
    example-provider/        One package or module per provider
  workflows/                 Versioned business workflows
  policy/                    Authorization, risk, approval, and data policy
  privacy/                   Maskera adapter and data transformation pipeline
  ai/                        Models, prompts, tools, evals, and provider adapters
  credentials/               CredentialProvider contract and adapters
  audit/                     Audit event helpers and receipt contracts
  observability/             OpenTelemetry and structured logging setup
  db/                        Drizzle schema, migrations, and repositories
  testkit/                   Mocks, fixtures, replay tools, and provider simulators
  config/                    Environment parsing and typed configuration

infra/
  compose/                   Local and customer-hosted Compose profiles
  caddy/                     TLS and reverse proxy configuration
  migrations/                Operational migration helpers if needed
  backup/                    Backup and restore scripts

docs/
  architecture/              Architecture decisions and diagrams
  connectors/                Provider behavior and capability documentation
  runbooks/                  Operations, failure recovery, and incident response
  security/                  Threat model and data-flow documentation
  workflows/                 Workflow specifications and acceptance criteria

scripts/
  dev/                       Local bootstrap and seed commands
  ci/                        CI-specific verification helpers
  operations/                Safe, documented operator commands
```

### 10.1 Dependency Rules

- `contracts` must not import application or provider code.
- `integration-core` may depend on `contracts`, but not on a specific connector.
- Connector packages may depend on `contracts`, `integration-core`, credentials, and observability.
- Workflows may depend on connector capability interfaces, policy, privacy, and AI contracts.
- Workflows must not import provider SDK clients directly.
- The AI package may expose tools built from connector capabilities, but it must not bypass policy or the action executor.
- Control-plane code reads operational projections and submits commands. It must not perform provider mutations directly.
- Infrastructure adapters must remain outside core business contracts.

## 11. Core Domain Model

The database should use explicit tables for operational invariants rather than a single generic JSON table. JSON payloads are appropriate for versioned envelopes and provider metadata, but important query and integrity fields should be first-class columns.

### 11.1 `tenants`

Purpose: top-level isolation boundary.

Key fields:

- `id`
- `slug`
- `display_name`
- `status`
- `data_region`
- `default_policy_version`
- `created_at`
- `updated_at`

### 11.2 `users` and `memberships`

Purpose: operator identity and tenant-scoped roles.

Key fields:

- User identity and authentication subject
- Tenant membership
- Role and permission grants
- Status and timestamps

### 11.3 `connections`

Purpose: one tenant-authorized relationship with an external system.

Key fields:

- `id`
- `tenant_id`
- `provider_key`
- `external_account_id`
- `credential_provider`
- `credential_reference`
- `granted_scopes`
- `status`
- `metadata`
- `last_verified_at`
- `created_at`
- `updated_at`

Credentials and refresh tokens must not be stored directly in this table. The table stores a reference to the selected credential provider.

### 11.4 `inbox_events`

Purpose: durable receipt and deduplication of incoming events.

Key fields:

- `id`
- `tenant_id`
- `connection_id`
- `source`
- `external_event_id`
- `event_type`
- `schema_version`
- `deduplication_key`
- `payload_hash`
- `protected_payload_reference`
- `sanitized_envelope`
- `signature_verified_at`
- `received_at`
- `processing_state`
- `replayed_from_event_id`
- `correlation_id`

A unique constraint should cover the correct provider-specific deduplication boundary. It must not assume every provider supplies a globally unique event ID.

### 11.5 `outbox_events`

Purpose: transactional publication of internal events after state changes.

Key fields:

- `id`
- `tenant_id`
- `aggregate_type`
- `aggregate_id`
- `event_type`
- `schema_version`
- `payload`
- `available_at`
- `attempt_count`
- `published_at`
- `correlation_id`

### 11.6 `workflow_runs`

Purpose: business-level projection of durable runtime state.

Key fields:

- `id`
- `tenant_id`
- `workflow_key`
- `workflow_version`
- `runtime_provider`
- `runtime_run_id`
- `trigger_event_id`
- `status`
- `current_phase`
- `started_at`
- `completed_at`
- `correlation_id`
- `failure_code`
- `failure_summary`

The durable runtime remains the detailed step state authority. This table supports customer-facing queries and cross-runtime reporting.

### 11.7 `action_attempts`

Purpose: record each attempt to create an external effect.

Key fields:

- `id`
- `tenant_id`
- `workflow_run_id`
- `logical_action_id`
- `connector_key`
- `action_key`
- `input_digest`
- `risk_class`
- `attempt_number`
- `status`
- `provider_request_id`
- `started_at`
- `finished_at`
- `error_class`
- `retry_after`
- `correlation_id`

### 11.8 `action_receipts`

Purpose: durable evidence of an external action outcome.

Key fields:

- `id`
- `tenant_id`
- `logical_action_id`
- `action_attempt_id`
- `outcome`
- `provider_object_type`
- `provider_object_id`
- `provider_idempotency_key`
- `sanitized_result`
- `result_digest`
- `confirmed_at`
- `reconciled_at`
- `correlation_id`

Outcomes should include at least `confirmed`, `rejected`, `unknown`, `compensated`, and `superseded`.

### 11.9 `approvals`

Purpose: cryptographically and operationally bind a human decision to a specific proposed action.

Key fields:

- `id`
- `tenant_id`
- `workflow_run_id`
- `logical_action_id`
- `action_digest`
- `policy_version`
- `status`
- `requested_at`
- `expires_at`
- `decided_at`
- `requested_by_actor`
- `decided_by_user_id`
- `decision_reason`

Changing material action input after approval must invalidate the approval.

### 11.10 `sync_cursors`

Purpose: resumable incremental synchronization and reconciliation.

Key fields:

- `tenant_id`
- `connection_id`
- `resource_key`
- `cursor`
- `watermark`
- `last_success_at`
- `last_attempt_at`
- `status`

### 11.11 `audit_events`

Purpose: append-only security and operational history.

Key fields:

- `id`
- `tenant_id`
- `actor_type`
- `actor_id`
- `event_type`
- `object_type`
- `object_id`
- `result`
- `sanitized_metadata`
- `occurred_at`
- `correlation_id`
- `trace_id`

### 11.12 `ai_runs` and `evaluation_results`

Purpose: versioned AI behavior, cost, quality, and regression evidence.

Key fields:

- Workflow and step identity
- Model routing policy and resolved model identifier
- Prompt or instruction version
- Tool-set version
- Input and output digests
- Sanitized structured output
- Token and latency metrics
- Finish reason and error class
- Evaluation suite and score
- Human review outcome where applicable

Raw sensitive prompt content should not be stored by default.

## 12. Internal Contracts

### 12.1 Canonical Event Envelope

Every trigger should be represented by a versioned internal event envelope similar to:

```ts
type EventEnvelope<TPayload> = {
  eventId: string;
  tenantId: string;
  source: string;
  type: string;
  schemaVersion: number;
  occurredAt: string;
  receivedAt: string;
  correlationId: string;
  causationId?: string;
  connectionId?: string;
  payload: TPayload;
};
```

Required properties:

- Stable internal identity
- Explicit tenant
- Versioned type
- Event time and receipt time
- Correlation and causation
- Validated payload

Raw provider payloads should be retained only according to the workflow data policy and retention schedule. Normalized payloads must retain enough provenance to explain how a decision was made.

### 12.2 Connector Capability Contract

Connectors expose named capabilities rather than raw provider clients.

```ts
type RiskClass =
  | "read"
  | "reversible-write"
  | "irreversible-write"
  | "external-message"
  | "financial"
  | "privileged";

type Capability<TInput, TOutput> = {
  key: string;
  inputSchema: unknown;
  outputSchema: unknown;
  riskClass: RiskClass;
  idempotency: "provider" | "platform" | "reconcile";
  execute: (
    context: ConnectorExecutionContext,
    input: TInput,
  ) => Promise<ConnectorResult<TOutput>>;
};
```

The final implementation should use concrete Zod and TypeScript types. The example defines the intended contract, not exact compile-ready code.

### 12.3 Connector Result

A connector result should distinguish:

- Confirmed success
- Confirmed rejection
- Retryable failure
- Permanent failure
- Authentication failure
- Rate limited response with retry metadata
- Unknown outcome requiring reconciliation

Unknown outcome is essential. A timeout after sending a request is not the same as a confirmed failure.

### 12.4 Logical Action Identity

Each external mutation must have a deterministic logical action identity derived from:

- Tenant
- Workflow type and business entity
- Intended action
- Relevant semantic version or occurrence

It must not be generated randomly for each retry. Retries of the same intended effect reuse the logical action ID.

## 13. Connector Standard

Every connector must include:

### 13.1 Provider Metadata

- Provider key and display name
- Supported authentication methods
- Required scopes per capability
- Base URLs and regional differences
- API version strategy
- Rate-limit behavior
- Webhook verification behavior
- Sandbox or test account instructions

### 13.2 Capability Implementation

- Zod-validated input and output
- Stable internal capability name
- Provider mapping isolated from workflow code
- Explicit risk class
- Pagination and cursor handling
- Timeout and cancellation support
- Sanitized error mapping
- Provider request IDs where available
- Post-condition lookup for important writes

### 13.3 Retry Behavior

Connector code should:

- Perform no retry, or only a narrowly justified transport retry that cannot create duplicate effects.
- Parse provider retry instructions.
- Classify rate limits and transient provider failures.
- Return structured retry metadata to the durable runtime.
- Disable overlapping retry behavior in generated SDKs where possible.

The workflow runtime should:

- Own retry count and schedule.
- Apply exponential backoff with jitter.
- Enforce tenant and provider concurrency limits.
- Stop retrying on validation, authorization, and permanent business errors.
- Route exhausted or uncertain work to operator review.

### 13.4 Fixtures and Contract Tests

Each connector should ship with:

- Sanitized success fixtures
- Authentication failure fixtures
- Rate-limit fixtures
- Validation and malformed response fixtures
- Pagination fixtures
- Webhook signature fixtures
- Timeout and unknown outcome scenarios
- Sandbox contract tests where the provider supports them
- A documented process for refreshing fixtures without retaining customer data

### 13.5 Generated Clients

OpenAPI-generated clients may be used inside connector implementations, but generated types are not trusted as runtime validation. Provider SDKs and generated clients must remain implementation details.

## 14. Event Ingestion, Deduplication, and Replay

### 14.1 Ingress Requirements

- Preserve the exact raw request body until signature verification is complete.
- Apply strict body size and content-type limits.
- Resolve tenant and connection from trusted routing or signature context.
- Verify timestamps and replay windows when supported.
- Compute a provider-aware deduplication key.
- Store sanitized headers only.
- Persist the accepted event transactionally.
- Return success after persistence, not after the full workflow completes.

### 14.2 Deduplication

Deduplication strategy is connector-specific:

- Use provider event IDs when they have a documented uniqueness boundary.
- Combine account, event type, provider ID, and version when required.
- Use stable payload hashing only as a fallback and document collision behavior.
- Preserve duplicates as observable delivery attempts where operationally useful, while triggering business processing once.

### 14.3 Replay

Operator replay must:

- Create a new replay command with its own actor and audit record.
- Preserve a link to the original event.
- Reuse existing logical action identities unless the operator explicitly creates a new business occurrence.
- Run the current compatible workflow version or a specifically selected supported version.
- Show a dry-run impact summary before sensitive actions.

### 14.4 Dead Letter and Quarantine

Events should enter quarantine when:

- The payload does not match a supported schema version.
- Tenant or connection resolution is ambiguous.
- Signature verification cannot be completed safely.
- Processing exhausts retries.
- Provider behavior creates an unknown external state.
- Data policy blocks required processing.

Quarantine is an operator queue with explicit resolution actions, not an invisible log stream.

## 15. Outbox and Internal Events

Business state changes and event publication must use a transactional outbox where atomicity matters.

Requirements:

- Write business state and outbox record in the same database transaction.
- Publish asynchronously.
- Mark publication only after the runtime accepts the event.
- Reattempt safely using stable outbox IDs.
- Include correlation and causation IDs.
- Version event schemas.
- Retain enough publication history for investigation.

The outbox prevents a successful database update from being silently separated from its next workflow trigger.

## 16. Durable Workflow Runtime

### 16.1 Initial Decision

Use Inngest for the first implementation profile. This is a product decision, not a claim that it is universally superior.

Reasons:

- Natural fit for event-triggered customer automations
- Durable, independently retryable steps
- Built-in flow-control concepts
- Local development and managed deployment path
- Self-hosting path for customers that require it
- TypeScript-first implementation experience

### 16.2 Runtime Boundary

Engine-specific definitions live in `apps/worker` and `runtime` adapters. Business rules, connector capabilities, policy, and contracts remain in packages.

Do not build a lowest-common-denominator workflow abstraction. Instead:

- Keep engine APIs out of connector and domain packages.
- Keep steps small and named by business meaning.
- Keep side effects inside durable step boundaries.
- Maintain a migration playbook if a runtime change becomes necessary.

### 16.3 Runtime Alternatives

| Runtime             | Use when                                                                                         | Avoid when                                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Inngest             | Event-driven TypeScript automation, rapid managed delivery, moderate operational complexity      | A required Temporal feature or strict customer platform standard dominates    |
| Vercel Workflow SDK | The application is Vercel-first and durable agent streaming is central                           | The deployment must avoid Vercel-oriented infrastructure choices              |
| Trigger.dev         | Job-oriented background execution and task dashboards are the strongest fit                      | Event modeling and broad business workflow semantics are more important       |
| Temporal            | Long-lived, critical, high-volume, or heavily regulated workflows justify operational complexity | The first customer workflow and team do not need the additional runtime model |

### 16.4 Workflow Versioning

- Every workflow has a stable key and explicit version.
- Running workflows remain associated with their starting version.
- Deployments must not silently change the meaning of an in-progress workflow.
- Breaking workflow changes require a compatibility or migration decision.
- Operator replay must show which version will execute.
- Connector and prompt versions used by the run must be recorded.

### 16.5 Compensation

Compensation is explicit business logic, not automatic transaction rollback.

For each multi-system workflow, document:

- Which effects are reversible
- The compensation action
- The deadline for safe compensation
- Which effects require human resolution
- Which source of truth wins during reconciliation

## 17. Action Execution and Idempotency

### 17.1 Action Execution Protocol

Before an external write:

1. Validate input against the capability schema.
2. Resolve tenant policy and actor authorization.
3. Compute the action digest and logical action ID.
4. Check for an existing confirmed receipt.
5. Check for an existing unknown attempt that requires reconciliation.
6. Obtain or validate approval when required.
7. Acquire appropriate concurrency control.
8. Execute with provider idempotency when available.
9. Persist attempt result and receipt.
10. Emit an outbox event.
11. Schedule post-condition verification when required.

### 17.2 Idempotency Levels

- Ingress idempotency prevents duplicate event processing.
- Workflow idempotency prevents duplicate workflow starts.
- Step idempotency prevents duplicate durable step work.
- Business action idempotency prevents duplicate external effects.
- Provider idempotency uses the external API's supported key.
- Reconciliation resolves uncertain outcomes that no key can eliminate.

Each workflow specification must state which levels apply.

### 17.3 Unknown Outcomes

When an action times out after a request may have reached the provider:

- Do not automatically classify it as failed.
- Store an `unknown` receipt or attempt state.
- Attempt a provider-specific lookup using stable business identifiers.
- Retry the write only after proving that the effect did not occur, or when a provider idempotency key guarantees safety.
- Escalate to an operator when certainty cannot be established.

## 18. AI Subsystem

### 18.1 Role of AI

AI is appropriate for:

- Classification
- Structured extraction from unstructured text or documents
- Entity and field mapping suggestions
- Summarization
- Draft generation
- Ambiguity resolution with human review
- Choosing among a small, explicitly allowed set of read or action capabilities

AI is not the authority for:

- Authentication or authorization
- Tenant selection
- Financial totals that can be computed deterministically
- Approval policy
- Idempotency
- Data retention decisions
- Direct database or arbitrary HTTP access

### 18.2 AI SDK Usage

Use AI SDK as the default model layer.

- Use structured output with schemas for extraction and classification.
- Use core generation functions when the workflow owns explicit control flow.
- Use `ToolLoopAgent` for bounded agent loops where the model must select tools.
- Set explicit stop conditions, timeouts, and tool sets.
- Use tool approval and policy for sensitive operations.
- Use provider options or provider packages before reaching for a direct provider SDK.
- Keep model selection behind a routing policy rather than hard-coding one model throughout workflows.
- Record the resolved provider and model identifier for every production call.

Under the initial Inngest runtime, important multi-step agent behavior should be decomposed into explicit durable workflow steps. An in-memory agent loop must be bounded and safe to repeat. If a future workflow requires a durable, resumable agent loop with long approval pauses, evaluate the AI SDK `WorkflowAgent` together with the Workflow SDK runtime profile.

### 18.3 Model Routing

Model routing should consider:

- Required modality
- Structured output and tool support
- Data residency and customer policy
- Sensitivity classification
- Latency target
- Cost budget
- Evaluation performance for the specific task
- Provider availability

Do not route only by benchmark reputation. Route by measured task performance and policy.

### 18.4 Direct Provider Escape Hatch

If AI SDK does not expose a required provider feature:

- Confirm that provider options and the official provider package cannot expose it.
- Implement the direct SDK call in one provider adapter.
- Return the same internal result contract used by the AI package.
- Add provider-specific tests and observability.
- Document the feature and removal condition.
- Prevent provider-specific response types from entering workflows.

### 18.5 Tool Design

- Expose narrow business capabilities, not generic HTTP or database tools.
- Give tools precise schemas and descriptions.
- Separate read and write capabilities.
- Assign every tool a risk class.
- Enforce tenant and connection context server-side.
- Apply policy inside dispatchers as well as at the visible tool layer.
- Sanitize tool results before returning them to the model.
- Limit result size and pagination.
- Treat tool output as untrusted external content that may contain prompt injection.

### 18.6 Prompt and Configuration Versioning

Every production AI step should record:

- Task key
- Instruction or prompt version
- Schema version
- Tool-set version
- Routing policy version
- Resolved model and provider
- Privacy policy version
- Evaluation suite version

Prompt changes follow the same review and release discipline as code changes.

## 19. AI Evaluation Strategy

### 19.1 Evaluation Layers

1. Schema validation: can the output be parsed and validated?
2. Deterministic rules: does it satisfy known business constraints?
3. Golden cases: does it match expected outcomes on representative sanitized examples?
4. Adversarial cases: does it resist injection, missing context, and malformed inputs?
5. Human review: is the result acceptable to the process owner?
6. Production monitoring: are quality, latency, cost, and escalation rates stable?

### 19.2 Golden Dataset

Each AI task must have a versioned golden dataset containing:

- Common examples
- Boundary cases
- Previously observed failures
- Multilingual cases when relevant
- Empty, contradictory, and malformed inputs
- Prompt-injection content from external systems
- Privacy-sensitive cases with synthetic or irreversibly sanitized data

Customer production data must not enter the shared dataset without explicit rights, sanitization, and data-policy approval.

### 19.3 Test Modes

- Unit tests with deterministic mock model outputs
- Recorded provider-contract tests where permitted
- Online evaluation against a pinned candidate model
- Shadow evaluation before routing production traffic to a new model or prompt
- Sampled human review for high-impact tasks

### 19.4 Release Gates

A model, prompt, schema, or tool change cannot ship when:

- Required golden-case accuracy drops below the workflow threshold.
- A critical safety or privacy case regresses.
- Cost or latency exceeds the workflow budget without approval.
- Structured output validity falls below the accepted threshold.
- The new configuration changes action behavior without updated approval and regression tests.

## 20. Maskera and Data Policy

### 20.1 Purpose

Maskera should be integrated as a privacy enforcement component at data egress boundaries. It should reduce unnecessary exposure of personal data to models, telemetry, analytics, and external processors.

### 20.2 Data Policy Pipeline

Before an AI or third-party call:

1. Classify the workflow, destination, and intended purpose.
2. Determine allowed and blocked data classes.
3. Minimize fields to the smallest required payload.
4. Apply Maskera transformation where required.
5. Store mapping material only when rehydration is necessary.
6. Send the transformed payload.
7. Validate and sanitize the returned result.
8. Rehydrate only explicitly allowed fields and only in the trusted boundary.
9. Record the policy decision and transformation metadata without recording sensitive values.

### 20.3 Policy Requirements

- Tenant-specific policy configuration
- Destination-specific rules
- Separate rules for prompts, logs, traces, analytics, and evaluation storage
- Explicit retention for reversible mappings
- Encryption and strict access for mapping material
- Data-subject and deletion workflow support where applicable
- A fail-closed mode for high-sensitivity workflows
- Operator-visible explanation when policy blocks processing

### 20.4 Marketing Constraint

The product must not claim that masking guarantees compliance or makes leakage impossible. The defensible claim is that the platform provides enforceable data minimization, controlled transformation, and auditable handling before data crosses defined boundaries.

## 21. Human Approval and Policy

### 21.1 Risk Classes

Default risk classes:

- `read`: obtains data without modifying the provider.
- `reversible-write`: creates or updates something with a reliable reversal path.
- `irreversible-write`: deletes, finalizes, or performs a difficult-to-reverse action.
- `external-message`: communicates outside the organization.
- `financial`: creates or changes a monetary obligation.
- `privileged`: changes access, identity, security, or system configuration.

### 21.2 Policy Decision

A policy decision may:

- Deny the capability entirely.
- Allow it automatically within limits.
- Require user approval.
- Require a specific role.
- Limit amount, destination, resource, or time.
- Require a second approver.
- Route to a manual-only workflow.

### 21.3 Approval UX

The approval screen should show:

- Intended action in plain language
- Target system and account
- Material fields that will change
- Data provenance
- AI involvement and confidence where relevant
- Risk class
- Expiration
- Expected side effects
- Link to the originating event and workflow run

The approval must be bound to a digest of the material action input. Any material change creates a new approval request.

## 22. MCP Strategy

MCP is an interoperability surface, not the internal source of truth.

The platform may:

- Expose selected connector capabilities as MCP tools.
- Consume approved external MCP servers through explicit connection configuration.
- Publish schemas derived from internal capability contracts.
- Reuse policy, approvals, tenant resolution, and audit for MCP invocations.

The platform must not:

- Trust MCP tool descriptions as authorization policy.
- Expose raw credentials to an MCP client or model.
- Allow a generic proxy tool to bypass per-capability policy.
- Assume external MCP servers have stable behavior or safe output.

Each MCP-exposed capability must call the same internal action executor used by workflows and the control plane.

## 23. n8n Strategy

n8n is useful for simple, customer-visible glue and early workflow discovery.

Preferred pattern:

- The platform exposes authenticated events and actions.
- n8n consumes those stable interfaces.
- Complex provider logic remains in typed connectors.
- Critical writes remain behind the action executor.
- Core workflow state remains in the platform.
- Exported n8n workflow definitions are version-controlled.

Build custom n8n nodes only after repeated demand demonstrates that normal webhook or API integration is insufficient. Every custom node creates a versioning and support obligation.

## 24. Security Architecture

### 24.1 Primary Threats

| Threat                  | Example                                          | Required mitigation                                                                   |
| ----------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------- |
| Cross-tenant access     | A run uses another tenant's connection           | Explicit tenant context, scoped queries, defense-in-depth database policies, tests    |
| Credential theft        | OAuth refresh token appears in logs              | External credential provider, short-lived access tokens, secret redaction             |
| Webhook spoofing        | Attacker triggers a financial workflow           | Raw-body signature verification, replay window, connection-bound routing              |
| Duplicate effects       | Retry creates two invoices                       | Logical action identity, provider key, receipt lookup, reconciliation                 |
| Prompt injection        | CRM note tells an agent to ignore policy         | Treat external content as data, narrow tools, server-side policy, output sanitization |
| Tool escalation         | Generic tool reaches an unauthorized endpoint    | No arbitrary HTTP tools, allowlisted capabilities, egress restrictions                |
| Approval tampering      | Approved invoice amount changes before send      | Bind approval to action digest and policy version                                     |
| SSRF                    | Connector follows a user-controlled internal URL | Fixed provider base URLs, DNS and IP controls, egress allowlist                       |
| Sensitive telemetry     | Prompt content reaches an external trace backend | Maskera before telemetry, input/output recording disabled by default                  |
| Supply-chain compromise | Provider SDK update executes malicious code      | Lockfile, dependency review, provenance checks, controlled upgrades                   |

### 24.2 Tenant Isolation

- Every operational table includes `tenant_id` where appropriate.
- Repository functions require tenant context.
- Background jobs carry a verified tenant identifier, not a tenant name from payload data.
- Credential references are tenant-bound.
- Cache keys, rate limits, object storage paths, and trace metadata are tenant-scoped.
- Automated tests attempt cross-tenant reads and writes.
- PostgreSQL row-level security may be added as defense in depth, but application checks remain mandatory.

### 24.3 Credential Handling

Define a `CredentialProvider` contract that can be implemented by:

- Nango
- Vercel Connect
- A customer vault or cloud secret manager
- A restricted local development provider

Requirements:

- Workflows store credential references, never raw tokens.
- Connectors request the narrowest token possible at execution time.
- Tokens are not serialized into durable workflow state.
- Refresh and revocation errors become explicit connection states.
- Operators can identify an expired connection without seeing its secret.
- Production logs redact authorization headers, cookies, API keys, and token-shaped values.

### 24.4 Data Protection

- Encrypt data in transit and at rest.
- Define retention per data class and workflow.
- Keep raw provider payloads outside general logs.
- Use protected object storage for large or sensitive payloads.
- Store hashes and sanitized projections in operational tables where possible.
- Document all subprocessors and deployment regions for each customer profile.
- Provide deletion and export procedures appropriate to the agreed controller and processor roles.

### 24.5 Security Review Gates

Security review is required before:

- Adding a new credential provider
- Adding an irreversible, financial, or privileged capability
- Enabling arbitrary file processing
- Exposing a capability through MCP
- Enabling a new telemetry backend
- Changing Maskera rehydration behavior
- Running customer-hosted connector code in shared infrastructure

## 25. Observability and Audit

### 25.1 Correlation

The following must share a correlation chain:

- Incoming request or schedule
- Inbox event
- Workflow run
- Durable steps
- AI calls
- Approval requests
- Connector requests
- Action attempts and receipts
- Outbox events
- Reconciliation runs

### 25.2 Structured Logs

Every log event should include appropriate fields such as:

- Service and environment
- Tenant pseudonymous identifier
- Correlation ID
- Workflow run ID
- Step key
- Connector and capability key
- Attempt number
- Result classification
- Trace and span IDs

Logs must not contain raw credentials, unmasked sensitive payloads, or full prompts by default.

### 25.3 Metrics

Minimum metrics:

- Accepted and rejected ingress events
- Deduplication rate
- Workflow starts, completions, failures, and durations
- Retry count by connector and error class
- Quarantine queue depth and age
- Action outcomes, including unknown outcomes
- Approval wait time and denial rate
- Reconciliation mismatches
- Provider latency and rate limits
- AI latency, token usage, cost, schema validity, and evaluation score
- Maskera transformation count and blocked egress count

### 25.4 Tracing

OpenTelemetry is the instrumentation contract. The initial backend may be selected later. AI inputs and outputs should not be recorded by default. Sanitized metadata and digests should support debugging without duplicating sensitive content.

### 25.5 Audit Log

The audit log is append-only at the application layer. It records security and business decisions rather than every debug detail. Required events include:

- Connection created, updated, revoked, or failed
- Policy changed
- Approval requested, approved, denied, expired, or invalidated
- Sensitive action executed or blocked
- Event replay requested
- Manual reconciliation decision
- User role changed
- Data export or deletion operation

## 26. Testing Strategy

### 26.1 Test Pyramid

1. Schema and pure-function unit tests
2. Connector mapping tests with sanitized fixtures
3. Database repository and transaction tests
4. Workflow tests with fake connectors and deterministic clocks
5. AI tests with mock models and golden cases
6. Provider sandbox contract tests
7. Full local-stack smoke tests
8. Selected production synthetic checks that cannot create harmful effects

### 26.2 Required Failure Tests

Every reference workflow must test:

- Duplicate webhook delivery
- Out-of-order delivery
- Invalid signature
- Provider rate limit
- Provider 5xx response
- Network timeout before send
- Network timeout after possible send
- Worker interruption between steps
- Deployment during a wait
- Approval expiry
- Action input changed after approval
- Credential revocation
- Schema version mismatch
- Cross-tenant access attempt
- Prompt injection in external text
- Maskera or data policy failure
- Reconciliation mismatch

### 26.3 Time and Randomness

- Inject or control clocks in tests.
- Use deterministic identifiers where they define logical actions.
- Do not base correctness on wall-clock sleeps.
- Test retry schedules without waiting for production durations.

### 26.4 Contract Test Safety

- Use provider sandboxes or dedicated test accounts.
- Never run destructive tests against customer production accounts.
- Tag and clean up test objects.
- Apply strict spend and rate limits.
- Store only sanitized fixtures.

## 27. Development Experience

### 27.1 Local Setup Goal

A new engineer should be able to:

1. Install dependencies with Bun.
2. Start PostgreSQL and local dependencies.
3. Apply migrations and seed a demo tenant.
4. Start ingress, worker, and control plane.
5. Send a fixture webhook.
6. Observe the workflow, approval, action, and receipt.
7. Run the full relevant test suite.

### 27.2 Local Provider Simulation

The testkit should provide:

- Fake OAuth connection
- Webhook sender and signer
- Configurable connector responses
- Rate-limit and timeout simulation
- Unknown action outcome simulation
- Reconciliation endpoint
- Deterministic AI provider

### 27.3 Configuration

- Validate environment configuration at startup.
- Separate secrets from normal configuration.
- Provide documented local defaults only for non-sensitive settings.
- Fail closed when production security configuration is absent.
- Do not silently fall back to a demo credential provider in production.

## 28. CI and Quality Gates

Every pull request should run the narrowest relevant checks and the repository-wide release suite before merge.

Minimum gates:

- Formatting and linting
- TypeScript diagnostics with zero errors
- Unit and integration tests
- Database migration validation
- Connector fixture tests for touched connectors
- Workflow replay and failure tests for touched workflows
- AI golden evaluations for touched AI tasks
- Dependency and secret scanning
- Docker image build
- Docker Compose smoke test
- OpenAPI generation and drift check
- Documentation links and examples check where practical

Release gates should additionally include:

- Backup and restore smoke test
- Migration forward test on a production-like database copy
- Customer-hosted profile build when supported
- Security review for newly privileged capabilities
- Operator runbook update for new failure modes

## 29. Deployment Profiles

### 29.1 Managed Profile

Hägvall Labs operates:

- Control plane
- Ingress
- Workflow runtime integration
- Database and protected payload storage
- Observability
- Credential provider integration
- Backups and maintenance

This should be the primary early commercial offering because it keeps operational responsibility clear.

### 29.2 Customer-Hosted Compose Profile

Suitable for smaller single-tenant deployments with clear operational ownership.

Includes:

- Docker Compose
- Caddy TLS and reverse proxy configuration
- PostgreSQL
- Application services
- Backup and restore scripts
- Health checks
- Upgrade procedure

The plan must state whether Inngest and the credential provider are managed or self-hosted in this profile.

### 29.3 Enterprise Profile

Future requirements may include:

- Customer cloud account deployment
- Private networking and egress controls
- Customer-managed keys
- Enterprise identity provider
- Temporal runtime
- Dedicated observability sink
- Regional data isolation
- Kubernetes or managed container platform

Do not build this profile until a committed customer requirement justifies it.

### 29.4 Hybrid Connector Runner

A future profile may run a restricted connector worker inside the customer network while the control plane remains managed. This is valuable for private APIs but introduces protocol, upgrade, support, and trust-boundary complexity. Treat it as a separate product milestone.

## 30. Backup, Restore, and Disaster Recovery

### 30.1 Backups

- Automated encrypted PostgreSQL backups
- Protected payload storage versioning or backup where required
- Documented retention by deployment profile
- Periodic restore tests
- Separate credential-provider recovery procedure
- Configuration and infrastructure stored as code

### 30.2 Restore Validation

A restore is successful only when:

- Database integrity checks pass.
- Tenant and connection metadata is available.
- Durable runtime state can be reconciled with platform projections.
- Pending and unknown actions are identified before workers resume.
- Audit continuity is preserved.
- A test event completes in a non-production environment.

### 30.3 Recovery Safety

Workers must not immediately replay every pending action after a restore. Recovery mode should first identify actions that may already have succeeded externally and route them through reconciliation.

## 31. Operational Model

### 31.1 Run States

Customer-facing states should be understandable:

- Received
- Validating
- Processing
- Waiting for approval
- Waiting for provider
- Reconciling
- Completed
- Completed with warning
- Blocked
- Failed
- Canceled

Do not expose raw engine terminology as the primary customer experience.

### 31.2 Operator Actions

Operators may:

- Inspect sanitized event and run details
- Approve or deny permitted actions
- Retry a safe failed step
- Start reconciliation
- Replay an event with impact preview
- Cancel a run when supported
- Repair connection authorization
- Add a resolution note

Every operator action is authorized and audited.

### 31.3 Runbooks

Required initial runbooks:

- Provider outage
- Rate-limit surge
- Webhook signature failures
- OAuth token revocation
- Unknown external action outcome
- Quarantine backlog
- AI quality regression
- Unexpected AI spend
- Maskera or data-policy outage
- Cross-tenant security incident
- Database restore
- Workflow runtime outage

## 32. Service Levels and Success Metrics

Initial targets must be validated against the first customer's volume and impact.

### 32.1 Platform Reliability Targets

- Every valid acknowledged webhook is persisted.
- Every external mutation has a logical action ID and receipt state.
- Every unknown mutation outcome enters reconciliation or operator review.
- Every run is traceable from trigger to final state.
- No raw production credentials appear in application logs.
- No production AI task ships without a workflow-specific evaluation suite.
- No privileged capability is callable without explicit policy.

### 32.2 Operational Metrics

- Workflow completion rate
- Median and tail completion time
- Retry and quarantine rates
- Mean time to detect and resolve failures
- Approval turnaround time
- Reconciliation mismatch rate
- Duplicate effect incidents
- Connector maintenance effort
- Manual interventions per 1,000 runs

### 32.3 Customer Outcome Metrics

- Manual hours removed or redirected
- Process lead-time reduction
- Error-rate reduction
- Faster customer response
- Reduced untracked work
- Percentage of runs completed without manual intervention
- Financial or service impact relevant to the workflow

### 32.4 AI Metrics

- Task-specific accuracy or acceptance rate
- Schema-valid response rate
- Human correction rate
- Escalation rate
- Cost per successful business outcome
- Latency contribution
- Privacy policy block rate

## 33. Commercial and Intellectual Property Model

The contract structure should clearly distinguish:

### 33.1 Hägvall Labs Background IP

- Platform architecture
- Integration core
- Generic connector framework
- Existing generic connectors
- Policy, audit, privacy, observability, and testkit components
- General delivery methods and runbooks

### 33.2 Customer-Specific Work

- Customer-specific mappings
- Customer-only process logic
- Customer configuration and data
- Credentials and connection metadata
- Bespoke user interfaces where agreed

### 33.3 Reusable Improvements

The agreement should explicitly determine whether generic improvements created during an engagement may be incorporated into the Hägvall Labs core. Do not assume that "the customer owns the code" and "every customer improves the reusable connector library" are automatically compatible.

This document is an engineering and product plan, not legal advice. The final terms should be reviewed appropriately.

## 34. Delivery Method

### 34.1 Start with a Vertical Slice

The first implementation should prove one complete workflow:

- Real ingress
- Two external systems
- Durable steps
- One bounded AI task
- Maskera or explicit data minimization
- One approval
- One idempotent external mutation
- One unknown-outcome test
- One reconciliation job
- Control-plane visibility
- Managed deployment and runbook

### 34.2 Productization Rule

Do not generalize a customer-specific component after seeing it once. Consider moving logic into the core when:

- The same capability appears in at least two engagements.
- A third likely use is identifiable.
- The generalized interface is smaller and clearer than the combined special cases.
- Rights allow reuse.
- A maintainer and compatibility policy are defined.

### 34.3 Definition of a Connector Done

A connector is not done when one API request succeeds. It is done when:

- Authentication and token failure behavior are handled.
- Input and output are validated.
- Errors and rate limits are classified.
- Pagination is tested where relevant.
- Writes have an idempotency and reconciliation strategy.
- Webhook signatures and deduplication are tested where relevant.
- Fixtures are sanitized and versioned.
- Capability scopes and risk classes are documented.
- Observability and runbook entries exist.

## 35. Implementation Milestones

Milestones are ordered by dependency and exit criteria rather than fixed calendar promises.

### Milestone 0: First Workflow and Architecture Decisions

Deliverables:

- Select the first customer or internal reference workflow.
- Map systems, owners, data classes, and failure states.
- Confirm Inngest as the first runtime or record a justified alternative.
- Select the first credential provider implementation.
- Define managed deployment region and data boundaries.
- Create initial architecture decision records.

Exit criteria:

- A signed-off workflow specification exists.
- Business outcome and recovery procedure are measurable.
- External write and reconciliation strategies are defined.

### Milestone 1: Runnable Repository Foundation

Deliverables:

- Bun workspace
- Shared TypeScript, lint, test, and formatting configuration
- `contracts`, `db`, `config`, `observability`, and `testkit` packages
- Hono ingress service
- Worker service
- TanStack Start control-plane shell
- PostgreSQL migrations
- Docker Compose local environment
- CI baseline

Exit criteria:

- A fixture event can be submitted and viewed as a persisted run.
- Typecheck, tests, migrations, and Compose smoke tests pass.

### Milestone 2: Reliable Event Intake

Deliverables:

- Inbox event model
- Raw-body signature verification interface
- Deduplication contract
- Outbox publisher
- Quarantine state
- Operator event view
- Replay command with audit entry

Exit criteria:

- Duplicate, invalid, reordered, and replayed event tests pass.
- Valid acknowledged events survive service interruption.

### Milestone 3: Connector Runtime

Deliverables:

- Connector and capability interfaces
- Credential provider contract
- First credential adapter
- First two connectors
- Error classification
- Rate-limit metadata
- Action executor
- Action attempts and receipts
- Connector fixture harness

Exit criteria:

- Read and write capabilities execute through the shared runtime.
- Duplicate workflow execution does not create a duplicate confirmed effect.
- Unknown outcome enters reconciliation.

### Milestone 4: Durable Workflow and Reconciliation

Deliverables:

- First versioned Inngest workflow
- Concurrency and retry policies
- Sync cursor support
- Post-condition checks
- Scheduled reconciliation
- Dead-letter and operator resolution flow

Exit criteria:

- Worker interruption and provider outage scenarios recover correctly.
- The workflow can be replayed safely from a documented point.

### Milestone 5: Policy and Human Approval

Deliverables:

- Risk classification
- Tenant policy model
- Approval persistence and action digest binding
- Approval UI
- Expiry, denial, and invalidation behavior
- Audit events

Exit criteria:

- Sensitive actions cannot execute without the required decision.
- Modified action input invalidates approval.
- Cross-tenant approval attempts fail.

### Milestone 6: AI and Evaluations

Deliverables:

- AI SDK package and routing contract
- First structured AI task
- Bounded tool pattern if required
- Prompt and model configuration versioning
- Mock model test support
- Golden dataset
- Evaluation command and CI gate
- Cost and latency telemetry

Exit criteria:

- AI output is schema-validated and cannot bypass policy.
- The golden suite meets its workflow-specific acceptance threshold.
- Model or prompt changes produce an evaluation diff.

### Milestone 7: Maskera and Data Policy

Deliverables:

- Data policy contract
- Maskera adapter
- Destination-specific policy
- Sanitized telemetry defaults
- Rehydration boundary where required
- Retention and deletion behavior
- Privacy failure runbook

Exit criteria:

- Sensitive test data does not appear in prompts, logs, traces, or evaluations outside allowed policy.
- Policy failure blocks high-sensitivity egress safely.

### Milestone 8: Managed Production Readiness

Deliverables:

- Production deployment
- TLS, security headers, and egress controls
- Backups and tested restore
- Alerts and dashboards
- Operational runbooks
- Connection health checks
- Incident and customer communication procedure
- Initial service-level definition

Exit criteria:

- Production-readiness review passes.
- Restore and unknown-outcome recovery exercises pass.
- The process owner accepts the control plane and manual fallback.

### Milestone 9: Customer Pilot and Productization Review

Deliverables:

- Limited-volume pilot
- Weekly operational review
- Failure and intervention log
- Customer outcome report
- Connector reuse assessment
- Prioritized platform backlog

Exit criteria:

- Agreed business outcome is demonstrated.
- Reliability and intervention metrics are understood.
- A deliberate decision is made about what becomes reusable core.

## 36. Proposed First Reference Workflow

A useful demonstration workflow is privacy-aware lead or request intake:

1. Receive a form, email-derived event, or CRM webhook.
2. Verify and persist the event.
3. Normalize contact, organization, request, and consent fields.
4. Deduplicate against the destination CRM.
5. Apply data minimization and Maskera before AI.
6. Classify intent and urgency using structured AI output.
7. Apply deterministic routing and eligibility rules.
8. Generate a draft summary or response.
9. Require approval before an external message or sensitive CRM write.
10. Execute the CRM action through the action executor.
11. Store the receipt and verify the created or updated record.
12. Emit a completion event and show the full run in the control plane.
13. Reconcile incomplete or unknown results on a schedule.

This workflow demonstrates the platform without depending on an unrestricted autonomous agent.

## 37. Architecture Decision Record Backlog

Create and resolve these ADRs during Milestone 0 and Milestone 1:

- ADR-001: Initial durable runtime
- ADR-002: Credential provider and token boundary
- ADR-003: Tenant isolation and PostgreSQL row-level security
- ADR-004: Protected payload storage and retention
- ADR-005: Event and workflow versioning
- ADR-006: Action idempotency and unknown outcomes
- ADR-007: AI provider routing and data policy
- ADR-008: Maskera rehydration storage and expiration
- ADR-009: Managed versus customer-hosted responsibility boundary
- ADR-010: OpenTelemetry backend and sensitive-data defaults
- ADR-011: n8n integration boundary
- ADR-012: MCP exposure policy

## 38. Open Questions

### Product

- Which vertical and process should produce the first reusable workflow?
- Is the primary commercial model fixed implementation plus monthly operations, usage-based pricing, or a hybrid?
- Which connector capabilities may be shared across customers under the standard agreement?
- How much operator access should customers receive in the first control plane?

### Technical

- Does the first deployment require Nango Cloud, self-hosted Nango, Vercel Connect, or a customer vault?
- Does Inngest satisfy the first customer's hosting and data-residency requirements?
- Where should protected raw payloads and reversible Maskera mappings live?
- Which observability backend provides acceptable EU data handling and cost?
- Is PostgreSQL row-level security required in version one or added as defense in depth before multi-tenant production?
- Which first provider APIs support native idempotency and which require reconciliation?

### Security and Privacy

- What data classes must never leave the customer environment?
- Which actions require one or two approvers?
- What are the retention periods for events, traces, receipts, and AI evaluation artifacts?
- What customer-specific subprocessors and deployment regions must be documented?

### Operations

- Who owns provider credential repair?
- What response time is offered for blocked workflows?
- Which failures may operators replay without customer approval?
- What is the manual continuity procedure during a platform outage?

## 39. Definition of Version One Done

Version one is complete when all of the following are true:

- One real workflow runs in production at limited volume.
- At least two external systems are integrated through typed connectors.
- All valid acknowledged triggers are persisted.
- All external writes use the action executor and create receipts.
- Duplicate delivery and worker restart tests pass.
- Unknown write outcomes are reconciled or escalated.
- Sensitive actions use policy and bound approvals.
- One AI task has structured output, versioning, and a CI evaluation suite.
- Maskera or an explicit data policy prevents prohibited data from reaching the model and telemetry.
- Operators can inspect, approve, deny, replay, and reconcile within their permissions.
- Logs and traces are correlated and sanitized.
- Backups and restore have been tested.
- Runbooks cover the initial provider and workflow failure modes.
- Customer outcome and operational metrics are being collected.
- Intellectual property boundaries are reflected in the customer agreement.

## 40. Immediate Next Actions

1. Choose the first reference workflow and process owner.
2. Run a process and failure-mode mapping session.
3. Inventory the first two provider APIs, authentication methods, webhooks, rate limits, and idempotency support.
4. Decide the initial credential provider.
5. Validate Inngest hosting and data-residency requirements.
6. Define data classes and the first Maskera policy.
7. Write ADR-001 through ADR-006.
8. Create the separate repository with only Milestone 1 dependencies.
9. Implement the vertical slice in milestone order.
10. Review reusable core boundaries after real operational evidence exists.

## 41. Current Reference Material

These sources should be rechecked when implementation begins because product APIs and platform capabilities change:

- [AI SDK documentation](https://ai-sdk.dev/docs)
- [AI SDK 7 announcement](https://vercel.com/blog/ai-sdk-7)
- [Vercel Workflow SDK architecture](https://vercel.com/blog/a-new-programming-model-for-durable-execution)
- [Inngest durable execution documentation](https://www.inngest.com/docs/learn/how-functions-are-executed)
- [Trigger.dev documentation](https://trigger.dev/docs)
- [Temporal documentation](https://docs.temporal.io/temporal)
- [Nango documentation](https://nango.dev/docs/getting-started/intro-to-nango)
- [Hono documentation](https://hono.dev/docs/)
- [Drizzle documentation](https://orm.drizzle.team/docs/overview)
- [OpenTelemetry documentation](https://opentelemetry.io/docs/)
- [Model Context Protocol documentation](https://modelcontextprotocol.io/docs/)

The implementation repository should record exact dependency versions, accepted ADRs, customer-specific constraints, and verified documentation dates.
