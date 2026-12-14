# Architecture Document: Industrial Vendor & Material Journey Management System

## 1. Executive Summary
This system is an enterprise operational prototype built for ABB workflow evaluation. It provides centralized lifecycle tracking, multi-PO vendor portfolio consolidation, material delivery verification, exception management, and Excel synchronization.

## 2. Core Relational Domain Model

### 2.1 Entity Relationship Diagram
```mermaid
erDiagram
    VENDOR ||--o{ MATERIAL_LINE : "assigned to"
    PURCHASE_ORDER ||--|{ MATERIAL_LINE : "contains"
    MATERIAL_LINE ||--|| WORKFLOW_INSTANCE : "executes"
    WORKFLOW_TEMPLATE ||--|{ WORKFLOW_STAGE_DEF : "defines"
    WORKFLOW_INSTANCE ||--|{ STAGE_HISTORY : "records"
    MATERIAL_LINE ||--o{ DELIVERY_TRANSACTION : "receives"
    MATERIAL_LINE ||--o{ CONCERN_REPORT : "tracks"
    CONCERN_REPORT ||--o{ APPROVAL_DECISION : "resolves"
    MATERIAL_LINE ||--o{ CHAT_MESSAGE : "discusses"
    IMPORT_BATCH ||--|{ IMPORT_ROW_RESULT : "logs"

    VENDOR {
        string id PK
        string code UK
        string name
        string contactEmail
        string status
    }

    PURCHASE_ORDER {
        string id PK
        string poNumber UK
        datetime documentDate
        string status
        string currency
        string buyerName
    }

    MATERIAL_LINE {
        string id PK
        string poId FK
        string vendorId FK
        string itemNumber
        string materialNumber
        string productShortName
        number orderedQuantity
        number sourceRemainingQuantity
        number confirmedDeliveredQuantity
        string uom
        datetime targetDeliveryDate
        string status
    }

    DELIVERY_TRANSACTION {
        string id PK
        string materialLineId FK
        number deliveredQuantity
        datetime transactionDate
        string deliveryNoteNumber
        string recordedByUserId
        string status
        string notes
    }

    CONCERN_REPORT {
        string id PK
        string materialLineId FK
        string category
        string severity
        string description
        datetime expectedResolutionDate
        string status
        string reportedByUserId
    }

    APPROVAL_DECISION {
        string id PK
        string concernReportId FK
        string decision
        string reason
        string decidedByUserId
        datetime decidedAt
    }
```

### 2.2 Key Domain Cardinality Invariants
1. **Vendor to Material Lines (1:N across M POs)**:
   - A single Vendor (e.g. `XYZ`) can have multiple `MaterialLine` assignments.
   - Each `MaterialLine` points to its parent `PurchaseOrder`.
   - Distinct material lines assigned to `XYZ` frequently belong to distinct POs (`PO-1001`, `PO-1045`, `PO-1102`).
   - Selecting Vendor `XYZ` queries all lines where `vendorId == 'XYZ'`.
   - Selecting a product navigates to that exact line record, maintaining its distinct PO context.
2. **Material Line Uniqueness Key**:
   - The authoritative composite natural key for matching is:
     `PO Number + Item Number + Material Number`
   - This uniquely identifies a line across spreadsheets and prevents duplication.

## 3. Quantity & Delivery Tracking Engine
```
                  ┌────────────────────────┐
                  │ Original Ordered Qty   │ (Authoritative baseline)
                  └───────────┬────────────┘
                              │
       ┌──────────────────────┴──────────────────────┐
       ▼                                             ▼
┌─────────────────────────────┐        ┌───────────────────────────────┐
│ Source-Reported Remaining   │        │ Confirmed Delivered Qty       │
│ (From external ERP / Excel) │        │ Sum(Valid DeliveryTransactions│
└─────────────────────────────┘        └──────────────┬────────────────┘
                                                      │
                                                      ▼
                                       ┌───────────────────────────────┐
                                       │ Real-Time Remaining Qty       │
                                       │ = Ordered - ConfirmedDelivered│
                                       └──────────────┬────────────────┘
                                                      │
                                                      ▼
                                       ┌───────────────────────────────┐
                                       │ Completion Percentage (%)     │
                                       │ = (Delivered / Ordered) * 100 │
                                       └───────────────────────────────┘
```

### Invariants:
1. `DeliveredQuantity >= 0`
2. `Sum(DeliveredQuantity) <= OrderedQuantity` (unless explicit approved variance is recorded)
3. Excel re-importing must compare source remaining qty with internal transactions and raise a conflict flag if external ERP differs from confirmed on-site receipts.

## 4. Lifecycle Workflow Engine
Each `MaterialLine` has an assigned `WorkflowTemplate` instance.
Default 7-stage industrial workflow:
1. `ORDER_ACKNOWLEDGED`: Vendor confirms receipt and capacity.
2. `DOCUMENTATION_REVIEW`: Engineering specs & quality plan validation.
3. `MATERIAL_PREPARATION`: Raw materials staged and tested.
4. `MANUFACTURING_PROCESSING`: Active production.
5. `QUALITY_VERIFICATION`: Factory acceptance test (FAT) / Inspection (ABB approval required).
6. `DISPATCH_READINESS`: Packaging, crating, shipping notice.
7. `DELIVERY_CONFIRMATION`: Goods receipt on site & final sign-off.

Transitions are strictly role-governed:
- Vendors can advance production stages (`MATERIAL_PREPARATION`, `MANUFACTURING`, `DISPATCH_READINESS`).
- Vendors **cannot** approve their own quality/compliance checkpoints; ABB Quality Engineers hold exclusive sign-off authority.

## 5. Excel Import & Safe Re-import Architecture
1. **Parse & Normalize**: SheetJS parses Excel into standardized row objects (`PO No`, `Document Date`, `Item`, `Material`, `Short Name of Product`, `Vendor Name`, `Order Qty`, `Still to be Delivered (Qty)`).
2. **Row Validation**: Validate numeric quantities, non-empty PO/Item/Material numbers, and valid date formats via Zod schema.
3. **Lookup & Matching**: Match against database by `poNumber + itemNumber + materialNumber`.
4. **Classification**:
   - `NEW`: Line does not exist in database.
   - `UNCHANGED`: Line exists and all quantities match exactly.
   - `CHANGED`: Line exists, vendor or quantities have updated predictably.
   - `CONFLICT`: Line exists, but external source claims higher remaining qty than app-confirmed delivery transactions.
   - `INVALID`: Missing required identifiers or negative quantities.
5. **Confirmation & Audit**: User reviews the diff table before applying changes. All imports create an `ImportBatch` log.

## 6. Security, Authorization & Scoping Boundaries
- **ABB Operations Role**: Unrestricted read/write access across all vendors, POs, and workflows. Full approval authority.
- **Vendor Role**: Strictly scoped by `vendorId`. Backend queries enforce `WHERE vendorId = :sessionVendorId`. A vendor can never view or manipulate POs, lines, or messages belonging to other vendors.
- **Demo Mode**: Includes an interactive role switcher in the header to simulate ABB Operations vs. Vendor XYZ vs. other vendors, demonstrating isolation in real-time.
