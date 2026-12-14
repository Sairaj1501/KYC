# Changelog
All notable changes to the Industrial Vendor & Material Journey Management System will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

## [0.1.0] - 2026-10-14
### Added
- Project initialization with Next.js 14/15 App Router, TypeScript, Tailwind CSS, Lucide icons, Recharts, and Vitest.
- Permanent project architecture specifications (`AGENTS.md`, `CLAUDE.md`, `docs/ARCHITECTURE.md`).
- Core relational domain entities: User, Role, Vendor, PurchaseOrder, MaterialLine, WorkflowTemplate, WorkflowStageDefinition, MaterialWorkflowInstance, StageHistory, DeliveryTransaction, ConcernReport, ApprovalDecision, ImportBatch.
- Realistic synthetic dataset containing Vendor XYZ with Product A (PO-1001), Product B (PO-1045), Product C (PO-1102), plus multiple industrial vendors.
- Domain calculation engine for delivery quantities, remaining balances, and progress percentages.
- Safe Excel import validation and conflict detection engine based on `PO No + Item + Material`.
- ABB Command Center dashboard and consolidated Vendor Directory.
- Vendor Portal with cross-PO consolidated portfolio and Journey Timeline.
- Exception, Concern, and Delivery update modals with auditable transactions.
- Unit and integration tests covering core domain invariants.
