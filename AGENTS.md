# AGENTS.md: Permanent Development & Architecture Rules
# Industrial Vendor & Material Journey Management System (ABB Workflow Evaluation)

## 1. Project Purpose & Standards
This application is an enterprise-grade operational prototype evaluating purchase order tracking, vendor coordination, material delivery management, configurable lifecycle workflows, exception handling, and approvals.
It is built with strict modularity, full-stack separation of concerns, and verifiable business logic.

## 2. Core Architectural Invariants
1. **Vendor-to-Material Cardinality**:
   - A single vendor may have many assigned material lines.
   - Each material line belongs to a specific purchase order (PO).
   - Several lines may belong to the same PO; a PO may contain lines assigned to different vendors.
   - Selecting a vendor displays ALL their assigned material lines across ALL POs.
   - Selecting a material line navigates to that exact line in that exact PO, never conflating POs.
   - Vendor responsibility is explicit per line (`VendorLineAssignment` / `MaterialLine.vendorId`).
2. **Quantity Accounting Invariants**:
   - Distinguish: `orderedQuantity`, `sourceReportedRemainingQuantity`, `confirmedDeliveredQuantity`, and `deliveryTransactions`.
   - Never derive delivered quantity blindly if source records conflict with app transactions.
   - Delivery validation: Quantity must be positive, <= remaining quantity, cannot cause over-delivery, and must create an auditable `DeliveryTransaction`.
   - Re-importing spreadsheets must never overwrite newer delivery transactions or duplicate lines.
3. **Workflow Engine**:
   - Workflows are defined via stages (`WorkflowStageDefinition`) with explicit allowed transitions, responsible roles (ABB vs. Vendor), and approval requirements.
   - Vendors cannot approve their own ABB-only compliance or quality milestones.
   - All state transitions record `StageHistory` with actor, timestamp, notes, and evidence.
4. **Separation of Concerns**:
   - Domain layer (`src/domain/`): Pure TypeScript interfaces, mathematical quantity logic, workflow state machines, conflict matching. Zero UI/DB coupling.
   - Service layer (`src/services/`): Orchestration, validation (Zod), authorization checks, audit logging.
   - Persistence layer (`src/repositories/` / `src/data/`): Repository interfaces and demo persistence store with realistic synthetic data.
   - API layer (`src/app/api/`): REST endpoints with HTTP status codes, structured JSON errors, and role-scoped queries.
   - UI layer (`src/components/`, `src/app/`): Distinct ABB Command Center & Vendor Portal experiences with high information density and industrial design tokens.

## 3. Strict Development Rules
- **No Monolithic Components**: Keep screens partitioned into composable, focused components.
- **Never Hard-code Dashboard Metrics**: All metrics must be dynamically computed by domain aggregation functions over authoritative line items.
- **Role Scoping**: Vendor queries MUST filter records by authorized vendor ID. Never rely on frontend-only concealment.
- **Excel Re-import Integrity**: Matching key is `PO Number + Item Number + Material Number`. Detect and flag conflicts; never silently overwrite or duplicate.
- **Incremental Verification**: Every modification must pass automated unit tests (`npm run test`) and production typecheck/build (`npm run build`).

## 4. Test & Verification Mandates
- Every business rule (quantity calculation, workflow transition, duplicate detection, vendor isolation) must have an automated Vitest test in `tests/`.
- Run tests before concluding any phase.
