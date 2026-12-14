# Industrial Vendor & Material Journey Management System
## Enterprise-Grade Application for ABB Workflow Evaluation

An industrial-grade web application evaluating purchase order tracking, vendor coordination, material delivery journey management, configurable lifecycle workflows, exception handling, and Excel synchronization.

---

## 🌟 Key Features

1. **Multi-PO Vendor Portfolio Consolidation**:
   - A single vendor (e.g. `Vendor XYZ`) manages multiple assigned material lines spanning distinct purchase orders (`PO-1001`, `PO-1045`, `PO-1102`).
   - Selecting a vendor displays a consolidated portfolio of all assigned material lines across all POs.
   - Selecting any product navigates to the exact line in its specific PO.

2. **Two First-Class Portals**:
   - **ABB Operations Command Center**: High-density operational dashboard, vendor directory, PO management, line-level workflow audits, approval center, and Excel synchronization.
   - **Vendor Portal**: Focused on the 3 critical vendor questions: *What do I deliver? What action must I take now? What is blocking completion?* Consolidated across all POs with a visual milestone journey.

3. **Lifecycle Workflow Engine**:
   - Multi-stage industrial lifecycle: Order Acknowledged → Doc Review → Material Prep → Manufacturing → Quality Verification (ABB gated) → Dispatch Readiness → Delivery Confirmation.
   - Role-enforced transitions: Vendors cannot self-approve quality/compliance checkpoints.

4. **Strict Quantity Accounting**:
   - Separates baseline Ordered Qty, Source-Reported Remaining Qty, Confirmed Delivered Qty, and Application Delivery Transactions.
   - Prevents negative deliveries, over-deliveries, and data corruption.

5. **Safe Excel Import & Re-import**:
   - SheetJS parser supporting standard SAP/ERP purchase order exports.
   - Stable composite key matching: `PO No + Item + Material`.
   - Pre-commit diff classification (`NEW`, `CHANGED`, `UNCHANGED`, `CONFLICT`, `INVALID`).
   - Conflict detection when imported spreadsheet contradicts newer application delivery transactions.

6. **Concerns & Exception Handling**:
   - Categorized delay and discrepancy reports with severity levels, expected resolution dates, and ABB approval decision trails.

7. **Scoped Contextual Messaging**:
   - Line-specific conversation history between ABB procurement engineers and assigned vendor specialists.

---

## 🏗️ Architecture & Technology Stack

- **Framework**: Next.js 14/15 (App Router, Server & Client Components)
- **Language**: TypeScript 5 (Strict Mode)
- **Styling**: Tailwind CSS with an industrial enterprise palette (Slate/Zinc/Charcoal with precision ABB red/cyan/amber accents)
- **Icons**: Lucide React
- **Data Visualizations**: Recharts
- **Validation**: Zod
- **Excel Processing**: SheetJS (`xlsx`)
- **Testing**: Vitest with unit and integration test suites
- **Persistence**: Clean repository pattern with synthetic demonstration database and pluggable PostgreSQL/Prisma adapter

---

## 🚀 Getting Started

### Prerequisites
- Node.js >= 18.18.0 (Tested on Node.js v24.13.0)
- npm >= 9.0.0

### Installation
```bash
# Install dependencies
npm install

# Run automated tests
npm run test

# Launch development server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) in your browser.

### Demo Sign-in Accounts

The sign-in screen provides exactly two synthetic test accounts:

| Workspace | User ID | Login ID (email) | Password |
| :--- | :--- | :--- | :--- |
| ABB Operations | `user-abb-ops` | `elena.rostova@ch.abb.com` | `AbbOps-Demo-2026!` |
| Vendor XYZ | `user-xyz-rep` | `m.weber@vendorxyz-industrial.ch` | `Vendor-Demo-2026!` |

These are public demo credentials, not private or production accounts. The in-app account selector fills the matching email; enter the listed password to sign in. Passwords are stored as scrypt hashes; self-service registration is disabled.

### Deployment Readiness

The app can be built and run as a Next.js Node.js application with `npm run build` and `npm start`. It is currently a synthetic-data evaluation prototype: its repository persists to a local `.data` JSON file and its sessions are in-memory. Use a host with a writable persistent disk for a stateful demo. Before using a serverless host or real business data, replace the mock store with a managed database and implement production identity, durable sessions, rate limiting, and email-backed password recovery. The demo reset flow returns a reset token directly and must not be used as production account recovery.

### Available Scripts
| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Next.js development server at http://localhost:3000 |
| `npm run build` | Builds the production bundle and validates types |
| `npm run start` | Runs the production build |
| `npm run test` | Executes Vitest automated test suite |
| `npm run lint` | Runs ESLint on project files |

---

## 🧪 Acceptance Scenarios Tested

The built-in synthetic dataset demonstrates the core acceptance test:
- **Vendor XYZ** is assigned:
  1. **Product A**: PO-1001, Ordered Qty: 100
  2. **Product B**: PO-1045, Ordered Qty: 200
  3. **Product C**: PO-1102, Ordered Qty: 50
- Demonstrates:
  - ABB employee searches for XYZ in Vendor Directory.
  - Viewing XYZ shows all 3 lines across all 3 independent POs.
  - Clicking Product A opens its distinct line in PO-1001.
  - Switching to Vendor XYZ portal isolates their view to only their 3 products.
  - Recording a delivery on Product A updates PO-1001 without affecting PO-1045 or PO-1102.
  - Re-importing a duplicate spreadsheet creates no duplicate records.
