/**
 * Core Relational Domain Entities & Types
 * Industrial Vendor & Material Journey Management System
 */

export type UserRole = 'ABB_OPERATIONS' | 'ABB_QUALITY' | 'ABB_ADMIN' | 'VENDOR_REPRESENTATIVE';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  vendorId?: string; // Present only when role is VENDOR_REPRESENTATIVE
  department?: string;
  avatarUrl?: string;
}

export type VendorStatus = 'ACTIVE' | 'ON_HOLD' | 'INACTIVE';

export interface Vendor {
  id: string;
  code: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  status: VendorStatus;
  primaryContact: string;
  rating: number; // 1-5 scale
}

export type PurchaseOrderStatus = 'OPEN' | 'PARTIALLY_DELIVERED' | 'COMPLETED' | 'CANCELLED';

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  documentDate: string; // ISO Date YYYY-MM-DD
  buyerName: string;
  currency: string;
  totalAmount: number;
  status: PurchaseOrderStatus;
  lineCount: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type MaterialLineStatus = 
  | 'PENDING_START'
  | 'IN_PROGRESS'
  | 'QUALITY_HOLD'
  | 'READY_FOR_DISPATCH'
  | 'DELIVERED_PARTIAL'
  | 'COMPLETED'
  | 'CANCELLED';

export interface MaterialLine {
  id: string;
  poId: string;
  poNumber: string;
  vendorId: string;
  vendorName: string;
  itemNumber: string; // e.g., "00010"
  materialNumber: string; // e.g., "3HAC020536-001"
  productShortName: string; // e.g., "Robotic Drive Servo Unit"
  documentDate: string;
  orderedQuantity: number;
  sourceRemainingQuantity: number;
  confirmedDeliveredQuantity: number;
  uom: string; // Unit of measure, e.g. "EA", "SET", "KG"
  targetDeliveryDate: string;
  status: MaterialLineStatus;
  workflowInstanceId: string;
  currentMilestone: string;
  hasOpenConcern: boolean;
  lastDeliveredDate?: string;
  requestedQuantity?: number;
  approvedQuantity?: number;
  dispatchedQuantity?: number;
  version?: number;
  createdAt: string;
  updatedAt: string;
}

export type AssignmentStatus = 'ACTIVE' | 'SUPERSEDED' | 'CANCELLED';

export interface VendorLineAssignment {
  id: string;
  vendorId: string;
  vendorName: string;
  materialLineId: string;
  poId: string;
  poNumber: string;
  itemNumber: string;
  materialNumber: string;
  assignedAt: string;
  assignedByUserId: string;
  assignedByName: string;
  status: AssignmentStatus;
  reassignmentReason?: string;
  previousVendorId?: string;
  supersededAt?: string;
}

export type WorkflowStageCode = 
  | 'ORDER_ACKNOWLEDGED'
  | 'DOCUMENTATION_REVIEW'
  | 'MATERIAL_PREPARATION'
  | 'MANUFACTURING_PROCESSING'
  | 'QUALITY_VERIFICATION'
  | 'DISPATCH_READINESS'
  | 'DELIVERY_CONFIRMATION';

export interface WorkflowStageDefinition {
  stageCode: WorkflowStageCode;
  name: string;
  order: number;
  responsibleRole: UserRole;
  requiresEvidence: boolean;
  isGatedApproval: boolean;
  description: string;
  allowedTransitions?: WorkflowStageCode[];
  nextActionDescription?: string;
  estimatedDurationDays?: number;
}

export interface WorkflowTemplate {
  id: string;
  code: string;
  name: string;
  stages: WorkflowStageDefinition[];
}

export type StageProgressStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED' | 'REJECTED';

export interface StageHistory {
  id: string;
  workflowInstanceId: string;
  materialLineId: string;
  stageCode: WorkflowStageCode;
  stageName: string;
  status: StageProgressStatus;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  timestamp: string;
  notes?: string;
  evidenceFileName?: string;
  durationSeconds?: number;
}

export interface WorkflowNextAction {
  stageCode: WorkflowStageCode;
  stageName: string;
  actionCode: string;
  title: string;
  description: string;
  responsibleRole: UserRole;
  responsiblePartyLabel: string;
  isAuthorized: boolean;
  isGatedApproval: boolean;
  requiresEvidence: boolean;
  isBlocked: boolean;
  blockReason?: string;
}

export interface MaterialWorkflowInstance {
  id: string;
  materialLineId: string;
  templateId: string;
  currentStageCode: WorkflowStageCode;
  currentStageStatus: StageProgressStatus;
  history: StageHistory[];
  startedAt: string;
  completedAt?: string;
  lastUpdatedAt?: string;
  version?: number;
}

export type DeliveryTransactionStatus = 'RECORDED' | 'VERIFIED' | 'ADJUSTED' | 'REJECTED';

export interface DeliveryTransaction {
  id: string;
  materialLineId: string;
  poNumber: string;
  vendorId: string;
  deliveredQuantity: number;
  transactionDate: string;
  deliveryNoteNumber: string;
  batchNumber?: string;
  recordedByUserId: string;
  recordedByName: string;
  recordedByRole: UserRole;
  status: DeliveryTransactionStatus;
  notes?: string;
}

export type ConcernScope = 'PO_SPECIFIC' | 'GENERAL';

export type ConcernCategory = 
  | 'RAW_MATERIAL_SHORTAGE'
  | 'ENGINEERING_DRAWING_CLARIFICATION'
  | 'MACHINE_BREAKDOWN'
  | 'SUB_SUPPLIER_DELAY'
  | 'LOGISTICS_CUSTOMS'
  | 'QUALITY_NON_CONFORMANCE'
  | 'OTHER';

export type ConcernSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type ConcernStatus = 
  | 'OPEN' 
  | 'ACKNOWLEDGED' 
  | 'PROOF_REQUESTED' 
  | 'CLARIFICATION_REQUESTED' 
  | 'ACCEPTED' 
  | 'REJECTED' 
  | 'RESOLVED' 
  | 'ESCALATED';

export interface ConcernReport {
  id: string;
  scope: ConcernScope;
  materialLineId?: string;
  poNumber?: string;
  itemNumber?: string;
  materialNumber?: string;
  vendorId: string;
  vendorName?: string;
  category: ConcernCategory;
  severity: ConcernSeverity;
  title: string;
  description: string;
  expectedResolutionDate: string;
  requestedDateRevision?: string;
  requestedPartialDelivery?: boolean;
  requestedPartialQuantity?: number;
  attachedEvidence?: string[];
  evidenceMetadataIds?: string[];
  status: ConcernStatus;
  reportedByUserId: string;
  reportedByName: string;
  reportedAt: string;
  decisions: ApprovalDecision[];
}

export type DecisionType = 
  | 'ACKNOWLEDGE'
  | 'REQUEST_PROOF'
  | 'REQUEST_CLARIFICATION'
  | 'APPROVE'
  | 'REJECT'
  | 'ESCALATE'
  | 'ACCEPT_DELAY' 
  | 'REJECT_DELAY' 
  | 'CLOSE_CONCERN';

export interface ApprovalDecision {
  id: string;
  concernReportId: string;
  decision: DecisionType;
  reason: string;
  escalatedTo?: string;
  requestedProofDetails?: string;
  decidedByUserId: string;
  decidedByName: string;
  decidedByRole: UserRole;
  decidedAt: string;
}

export interface ChatMessage {
  id: string;
  materialLineId: string;
  poNumber: string;
  vendorId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  message: string;
  timestamp: string;
  isRead: boolean;
}

export interface AuditEvent {
  id: string;
  entityType: 'MATERIAL_LINE' | 'PURCHASE_ORDER' | 'VENDOR' | 'DELIVERY' | 'WORKFLOW' | 'CONCERN' | 'IMPORT' | 'USER' | 'SETTINGS';
  entityId: string;
  action: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  timestamp: string;
  details: string;
}

export type ImportRowStatus = 'NEW' | 'CHANGED' | 'UNCHANGED' | 'CONFLICT' | 'INVALID';

export interface ExcelImportRow {
  poNumber: string;
  documentDate: string;
  item: string;
  material: string;
  shortName: string;
  vendorName: string;
  orderQty: number;
  sourceRemainingQty: number;
}

export interface ImportRowComparison {
  rowNumber: number;
  input: ExcelImportRow;
  status: ImportRowStatus;
  existingLineId?: string;
  matchedVendorId?: string;
  changesSummary?: string;
  validationError?: string;
}

export interface ImportBatch {
  id: string;
  fileName: string;
  importedBy: string;
  importedAt: string;
  totalRows: number;
  newCount: number;
  changedCount: number;
  unchangedCount: number;
  conflictCount: number;
  invalidCount: number;
  appliedCount: number;
  status: 'PENDING_CONFIRMATION' | 'APPLIED' | 'ABORTED';
  rows: ImportRowComparison[];
}

// --- Authentication & User Credentials ---
export interface UserAccount {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: UserRole;
  vendorId?: string;
  department?: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
  activationToken?: string;
  resetToken?: string;
}

export interface AuthSession {
  token: string;
  userId: string;
  user: User;
  createdAt: string;
  expiresAt: string;
  rememberMe: boolean;
}

// --- Action Item (Employee My Actions Workspace) ---
export type ActionCategory = 
  | 'CONCERN_APPROVAL'
  | 'PARTIAL_DISPATCH'
  | 'SCHEDULE_DELAY'
  | 'QUALITY_SIGN_OFF'
  | 'DRAWING_CLARIFICATION';

export type ActionPriority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type ActionStatus = 'PENDING' | 'IN_PROGRESS' | 'ACKNOWLEDGED' | 'RESOLVED' | 'ESCALATED';

export interface ActionHistoryEntry {
  id: string;
  actionTaken: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  timestamp: string;
  notes?: string;
}

export interface ProcurementActionItem {
  id: string;
  category: ActionCategory;
  priority: ActionPriority;
  status: ActionStatus;
  title: string;
  description: string;
  poNumber: string;
  materialLineId: string;
  materialNumber: string;
  productShortName: string;
  vendorId: string;
  vendorName: string;
  requestedAt: string;
  dueDate: string;
  assignedOwnerId: string;
  assignedOwnerName: string;
  evidenceFileName?: string;
  requestedQuantity?: number;
  proposedDate?: string;
  canApprove: boolean;
  canReject: boolean;
  canEscalate: boolean;
  canClarify: boolean;
  history: ActionHistoryEntry[];
}

// --- General Vendor Communication ---
export interface GeneralConversationMessage {
  id: string;
  threadId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  message: string;
  timestamp: string;
  attachments?: string[];
}

export interface GeneralConversationThread {
  id: string;
  vendorId: string;
  vendorName: string;
  subject: string;
  lastMessageAt: string;
  unreadCount: number;
  messages: GeneralConversationMessage[];
}

// --- In-App Notifications ---
export interface AppNotification {
  id: string;
  userId: string;
  role: UserRole;
  title: string;
  message: string;
  type: 'INFO' | 'WARNING' | 'CRITICAL' | 'SUCCESS';
  linkTab?: string;
  linkId?: string;
  createdAt: string;
  isRead: boolean;
  category: 'DEADLINE' | 'CONCERN' | 'APPROVAL' | 'SYSTEM' | 'DISPATCH';
}

// --- Operational Settings ---
export interface OperationalSettings {
  delayWarningThresholdDays: number;
  delayCriticalThresholdDays: number;
  reminderScheduleDays: number;
  escalationHours: number;
  otifGracePeriodDays: number;
  otifPartialTolerancePercent: number;
  workflowDelegationActive: boolean;
  delegateUserId?: string;
  lastModifiedBy: string;
  lastModifiedAt: string;
}

// --- Vendor Performance & OTIF Metrics ---
export interface VendorOtifRecord {
  vendorId: string;
  vendorName: string;
  totalOrders: number;
  onTimeOrders: number;
  inFullOrders: number;
  otifOrders: number;
  otifPercentage: number;
  onTimePercentage: number;
  inFullPercentage: number;
  averageLeadTimeDays: number;
  activeDelaysCount: number;
  rating: number;
  evaluationPeriod: string;
}

// --- Component Lead Time History ---
export interface ComponentLeadTimeRecord {
  materialNumber: string;
  productShortName: string;
  vendorName: string;
  plannedLeadTimeDays: number;
  actualAverageLeadTimeDays: number;
  sampleDeliveriesCount: number;
  varianceDays: number;
  status: 'OPTIMAL' | 'VARIANCE' | 'CRITICAL';
  lastUpdated: string;
}

// --- Evidence Metadata & Cryptographic Integrity ---
export type EvidenceEntityType = 'STAGE_HISTORY' | 'CONCERN' | 'ACTION_ITEM' | 'DELIVERY';
export type EvidenceVerificationStatus = 'VERIFIED' | 'PENDING_REVIEW' | 'REJECTED';

export interface EvidenceMetadata {
  id: string;
  entityType: EvidenceEntityType;
  entityId: string;
  materialLineId?: string;
  poNumber?: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  sha256Hash: string;
  uploadedByUserId: string;
  uploadedByName: string;
  uploadedByRole: UserRole;
  uploadedAt: string;
  verificationStatus: EvidenceVerificationStatus;
  verifiedByUserId?: string;
  verifiedAt?: string;
  storageUri: string;
  notes?: string;
}

// --- Historical Lead Time Samples ---
export interface LeadTimeSample {
  id: string;
  materialNumber: string;
  productShortName: string;
  vendorId: string;
  vendorName: string;
  deliveryTransactionId: string;
  orderDate: string;
  deliveryDate: string;
  actualLeadTimeDays: number;
  plannedLeadTimeDays: number;
  varianceDays: number;
  recordedAt: string;
}

// --- Architecture & Safety Disclaimers ---
export const DEMO_AUTH_DISCLAIMER =
  'DEMO EVALUATION PROTOTYPE: Session authentication is simulated for operational workflow assessment. Not for production identity or SSO.';

export const DATA_SYNTHESIS_DISCLAIMER =
  'All vendors, parts, contracts, and figures are anonymized synthetic demonstration records. No real ABB proprietary data is exposed.';

