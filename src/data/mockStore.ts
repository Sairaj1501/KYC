/**
 * Authoritative Relational Repository & State Manager
 * Industrial Vendor & Material Journey Management System
 */

import fs from 'fs';
import path from 'path';
import { randomBytes, scryptSync, timingSafeEqual } from 'crypto';
import {
  User,
  Vendor,
  PurchaseOrder,
  MaterialLine,
  MaterialWorkflowInstance,
  DeliveryTransaction,
  ConcernReport,
  ChatMessage,
  AuditEvent,
  WorkflowStageCode,
  StageProgressStatus,
  DecisionType,
  ConcernCategory,
  ConcernSeverity,
  ImportRowComparison,
  ImportBatch,
  UserAccount,
  ProcurementActionItem,
  GeneralConversationThread,
  GeneralConversationMessage,
  AppNotification,
  OperationalSettings,
  VendorOtifRecord,
  ComponentLeadTimeRecord,
  ActionCategory,
  ActionPriority,
  ActionStatus,
  VendorLineAssignment,
  EvidenceMetadata,
  LeadTimeSample,
  AuthSession,
  EvidenceEntityType,
  EvidenceVerificationStatus,
  AssignmentStatus,
  DEMO_AUTH_DISCLAIMER,
  DATA_SYNTHESIS_DISCLAIMER,
} from '../domain/types';
import {
  SEED_USERS,
  SEED_VENDORS,
  SEED_PURCHASE_ORDERS,
  SEED_MATERIAL_LINES,
  SEED_WORKFLOW_INSTANCES,
  SEED_DELIVERY_TRANSACTIONS,
  SEED_CONCERNS,
  SEED_CHAT_MESSAGES,
  SEED_AUDIT_EVENTS,
  SEED_USER_ACCOUNTS,
  SEED_ACTION_ITEMS,
  SEED_GENERAL_THREADS,
  SEED_NOTIFICATIONS,
  SEED_OPERATIONAL_SETTINGS,
  SEED_VENDOR_ASSIGNMENTS,
  SEED_EVIDENCE_METADATA,
  SEED_LEAD_TIME_SAMPLES,
  SEED_IMPORT_BATCHES,
} from './seedData';
import {
  calculateLineQuantityState,
  validateDeliverySubmission,
  validateDispatchSubmission,
  validateQuantityRevision,
  isDuplicateDeliveryNote,
  checkConcurrencyConflict,
  roundQty,
} from '../domain/quantityEngine';
import { validateStageTransition, STANDARD_WORKFLOW_STAGES } from '../domain/workflowEngine';
import { calculateVendorOtif, calculateComponentLeadTimes, DEFAULT_OPERATIONAL_SETTINGS } from '../domain/performanceEngine';

export const CURRENT_SCHEMA_VERSION = 2;

const DEMO_ACCOUNT_PASSWORDS: Record<string, string> = {
  'user-abb-ops': 'AbbOps-Demo-2026!',
  'user-xyz-rep': 'Vendor-Demo-2026!',
};

function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

const DEMO_PASSWORD_HASHES: Record<string, string> = {
  'user-abb-ops': hashPassword(DEMO_ACCOUNT_PASSWORDS['user-abb-ops']),
  'user-xyz-rep': hashPassword(DEMO_ACCOUNT_PASSWORDS['user-xyz-rep']),
};

function verifyPassword(password: string, passwordHash: string): boolean {
  const [algorithm, saltHex, hashHex] = passwordHash.split('$');
  if (algorithm !== 'scrypt' || !saltHex || !hashHex) return false;

  const salt = Buffer.from(saltHex, 'hex');
  const expectedHash = Buffer.from(hashHex, 'hex');
  const actualHash = scryptSync(password, salt, expectedHash.length);
  return actualHash.length === expectedHash.length && timingSafeEqual(actualHash, expectedHash);
}

export interface RelationalStoreSnapshot {
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;
  authDisclaimer: string;
  dataDisclaimer: string;
  users: User[];
  vendors: Vendor[];
  purchaseOrders: PurchaseOrder[];
  materialLines: MaterialLine[];
  vendorLineAssignments: VendorLineAssignment[];
  workflowInstances: MaterialWorkflowInstance[];
  deliveryTransactions: DeliveryTransaction[];
  concerns: ConcernReport[];
  chatMessages: ChatMessage[];
  auditEvents: AuditEvent[];
  importBatches: ImportBatch[];
  userAccounts: UserAccount[];
  actionItems: ProcurementActionItem[];
  generalThreads: GeneralConversationThread[];
  notifications: AppNotification[];
  operationalSettings: OperationalSettings;
  evidenceMetadata: EvidenceMetadata[];
  leadTimeSamples: LeadTimeSample[];
}

export interface DashboardMetrics {
  totalPurchaseOrders: number;
  totalMaterialLines: number;
  totalVendors: number;
  totalOrderedQuantity: number;
  totalDeliveredQuantity: number;
  totalRemainingQuantity: number;
  overallCompletionPercentage: number;
  linesOnTrack: number;
  linesDelayed: number;
  linesCompleted: number;
  criticalConcernsCount: number;
  pendingApprovalsCount: number;
}

class MockDataStore {
  private users: User[] = [];
  private vendors: Vendor[] = [];
  private purchaseOrders: PurchaseOrder[] = [];
  private materialLines: MaterialLine[] = [];
  private vendorLineAssignments: VendorLineAssignment[] = [];
  private workflowInstances: MaterialWorkflowInstance[] = [];
  private deliveryTransactions: DeliveryTransaction[] = [];
  private concerns: ConcernReport[] = [];
  private chatMessages: ChatMessage[] = [];
  private auditEvents: AuditEvent[] = [];
  private importBatches: ImportBatch[] = [];
  private userAccounts: UserAccount[] = [];
  private actionItems: ProcurementActionItem[] = [];
  private generalThreads: GeneralConversationThread[] = [];
  private notifications: AppNotification[] = [];
  private operationalSettings: OperationalSettings = { ...DEFAULT_OPERATIONAL_SETTINGS };
  private evidenceMetadata: EvidenceMetadata[] = [];
  private leadTimeSamples: LeadTimeSample[] = [];
  private sessions: Map<string, AuthSession> = new Map();
  private persistenceFilePath: string = path.join(process.cwd(), '.data', 'kyc_relational_store.json');
  private isPersistenceDisabled: boolean = false;

  constructor(options?: { persistenceFilePath?: string; disablePersistence?: boolean }) {
    if (options?.persistenceFilePath) {
      this.persistenceFilePath = options.persistenceFilePath;
    }
    if (options?.disablePersistence) {
      this.isPersistenceDisabled = options.disablePersistence;
    }
    this.reset();
    if (!this.isPersistenceDisabled && process.env.KYC_PERSIST_DISABLED !== 'true') {
      this.loadFromFile();
    }
  }

  public reset(): void {
    this.users = JSON.parse(JSON.stringify(SEED_USERS));
    this.vendors = JSON.parse(JSON.stringify(SEED_VENDORS));
    this.purchaseOrders = JSON.parse(JSON.stringify(SEED_PURCHASE_ORDERS));
    this.materialLines = JSON.parse(JSON.stringify(SEED_MATERIAL_LINES));
    this.vendorLineAssignments = JSON.parse(JSON.stringify(SEED_VENDOR_ASSIGNMENTS));
    this.workflowInstances = JSON.parse(JSON.stringify(SEED_WORKFLOW_INSTANCES));
    this.deliveryTransactions = JSON.parse(JSON.stringify(SEED_DELIVERY_TRANSACTIONS));
    this.concerns = JSON.parse(JSON.stringify(SEED_CONCERNS));
    this.chatMessages = JSON.parse(JSON.stringify(SEED_CHAT_MESSAGES));
    this.auditEvents = JSON.parse(JSON.stringify(SEED_AUDIT_EVENTS));
    this.userAccounts = JSON.parse(JSON.stringify(SEED_USER_ACCOUNTS)).map((account: UserAccount) => ({
      ...account,
      passwordHash: DEMO_PASSWORD_HASHES[account.id],
    }));
    this.actionItems = JSON.parse(JSON.stringify(SEED_ACTION_ITEMS));
    this.generalThreads = JSON.parse(JSON.stringify(SEED_GENERAL_THREADS));
    this.notifications = JSON.parse(JSON.stringify(SEED_NOTIFICATIONS));
    this.operationalSettings = JSON.parse(JSON.stringify(SEED_OPERATIONAL_SETTINGS));
    this.evidenceMetadata = JSON.parse(JSON.stringify(SEED_EVIDENCE_METADATA));
    this.leadTimeSamples = JSON.parse(JSON.stringify(SEED_LEAD_TIME_SAMPLES));
    this.importBatches = JSON.parse(JSON.stringify(SEED_IMPORT_BATCHES));
    this.initDefaultSessions();
  }

  private initDefaultSessions(): void {
    this.sessions.clear();
    if (process.env.NODE_ENV === 'production') return;

    for (const u of this.users) {
      const token = `token-${u.id}`;
      this.sessions.set(token, {
        token,
        userId: u.id,
        user: u,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
        rememberMe: true,
      });
    }
  }

  // --- Persistence & Safe Migrations ---
  public setPersistenceFilePath(filePath: string): void {
    this.persistenceFilePath = filePath;
  }

  public setPersistenceDisabled(disabled: boolean): void {
    this.isPersistenceDisabled = disabled;
  }

  public getPersistenceFilePath(): string {
    return this.persistenceFilePath;
  }

  public saveToFile(): boolean {
    if (this.isPersistenceDisabled || process.env.KYC_PERSIST_DISABLED === 'true') {
      return false;
    }
    try {
      const dir = path.dirname(this.persistenceFilePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      const snapshot: RelationalStoreSnapshot = {
        schemaVersion: CURRENT_SCHEMA_VERSION,
        createdAt: '2026-08-01T00:00:00Z',
        updatedAt: new Date().toISOString(),
        authDisclaimer: DEMO_AUTH_DISCLAIMER,
        dataDisclaimer: DATA_SYNTHESIS_DISCLAIMER,
        users: this.users,
        vendors: this.vendors,
        purchaseOrders: this.purchaseOrders,
        materialLines: this.materialLines,
        vendorLineAssignments: this.vendorLineAssignments,
        workflowInstances: this.workflowInstances,
        deliveryTransactions: this.deliveryTransactions,
        concerns: this.concerns,
        chatMessages: this.chatMessages,
        auditEvents: this.auditEvents,
        importBatches: this.importBatches,
        userAccounts: this.userAccounts,
        actionItems: this.actionItems,
        generalThreads: this.generalThreads,
        notifications: this.notifications,
        operationalSettings: this.operationalSettings,
        evidenceMetadata: this.evidenceMetadata,
        leadTimeSamples: this.leadTimeSamples,
      };

      const jsonStr = JSON.stringify(snapshot, null, 2);
      const tmpFile = `${this.persistenceFilePath}.tmp-${Date.now()}`;
      fs.writeFileSync(tmpFile, jsonStr, 'utf-8');
      try {
        fs.renameSync(tmpFile, this.persistenceFilePath);
      } catch {
        fs.writeFileSync(this.persistenceFilePath, jsonStr, 'utf-8');
        if (fs.existsSync(tmpFile)) {
          try { fs.unlinkSync(tmpFile); } catch {}
        }
      }
      return true;
    } catch (err) {
      console.warn('[MockDataStore] Persistence save warning:', err);
      return false;
    }
  }

  public loadFromFile(): boolean {
    if (this.isPersistenceDisabled || process.env.KYC_PERSIST_DISABLED === 'true') {
      return false;
    }
    try {
      if (!fs.existsSync(this.persistenceFilePath)) {
        this.saveToFile();
        return true;
      }

      const raw = fs.readFileSync(this.persistenceFilePath, 'utf-8');
      const parsed = JSON.parse(raw);
      const migrated = this.migrateSchema(parsed);

      this.users = migrated.users || this.users;
      this.vendors = migrated.vendors || this.vendors;
      this.purchaseOrders = migrated.purchaseOrders || this.purchaseOrders;
      this.materialLines = migrated.materialLines || this.materialLines;
      this.vendorLineAssignments = migrated.vendorLineAssignments || this.vendorLineAssignments;
      this.workflowInstances = migrated.workflowInstances || this.workflowInstances;
      this.deliveryTransactions = migrated.deliveryTransactions || this.deliveryTransactions;
      this.concerns = migrated.concerns || this.concerns;
      this.chatMessages = migrated.chatMessages || this.chatMessages;
      this.auditEvents = migrated.auditEvents || this.auditEvents;
      this.importBatches = (migrated.importBatches && migrated.importBatches.length > 0) ? migrated.importBatches : JSON.parse(JSON.stringify(SEED_IMPORT_BATCHES));
      const savedAccounts = (migrated.userAccounts || []).filter(
        (account) => Object.prototype.hasOwnProperty.call(DEMO_ACCOUNT_PASSWORDS, account.id)
      );
      this.userAccounts = SEED_USER_ACCOUNTS.map((seedAccount) => {
        const savedAccount = savedAccounts.find((account) => account.id === seedAccount.id);
        const passwordHash = typeof savedAccount?.passwordHash === 'string' && savedAccount.passwordHash.startsWith('scrypt$')
          ? savedAccount.passwordHash
          : DEMO_PASSWORD_HASHES[seedAccount.id];
        return { ...seedAccount, ...savedAccount, passwordHash };
      });
      this.actionItems = migrated.actionItems || this.actionItems;
      this.generalThreads = migrated.generalThreads || this.generalThreads;
      this.notifications = migrated.notifications || this.notifications;
      this.operationalSettings = migrated.operationalSettings || this.operationalSettings;
      this.evidenceMetadata = migrated.evidenceMetadata || this.evidenceMetadata;
      this.leadTimeSamples = migrated.leadTimeSamples || this.leadTimeSamples;

      this.initDefaultSessions();
      return true;
    } catch (err) {
      console.warn('[MockDataStore] Persistence load warning, falling back to seed:', err);
      return false;
    }
  }

  public migrateSchema(data: any): RelationalStoreSnapshot {
    let version = data.schemaVersion || 1;

    if (version < 2) {
      // Safe Migration V1 -> V2:
      // 1. Synthesize vendor line assignments if missing
      if (!data.vendorLineAssignments || !Array.isArray(data.vendorLineAssignments) || data.vendorLineAssignments.length === 0) {
        const assignments: VendorLineAssignment[] = (data.materialLines || []).map((line: MaterialLine) => ({
          id: `assign-${line.id}-${Date.now()}`,
          vendorId: line.vendorId,
          vendorName: line.vendorName,
          materialLineId: line.id,
          poId: line.poId,
          poNumber: line.poNumber,
          itemNumber: line.itemNumber,
          materialNumber: line.materialNumber,
          assignedAt: line.createdAt || new Date().toISOString(),
          assignedByUserId: 'user-abb-ops',
          assignedByName: 'Elena Rostova',
          status: 'ACTIVE' as AssignmentStatus,
        }));
        data.vendorLineAssignments = assignments;
      }

      // 2. Ensure evidenceMetadata exists
      if (!data.evidenceMetadata || !Array.isArray(data.evidenceMetadata)) {
        data.evidenceMetadata = JSON.parse(JSON.stringify(SEED_EVIDENCE_METADATA));
      }

      // 3. Ensure leadTimeSamples exists
      if (!data.leadTimeSamples || !Array.isArray(data.leadTimeSamples)) {
        data.leadTimeSamples = JSON.parse(JSON.stringify(SEED_LEAD_TIME_SAMPLES));
      }

      // 4. Ensure importBatches exists
      if (!data.importBatches || !Array.isArray(data.importBatches) || data.importBatches.length === 0) {
        data.importBatches = JSON.parse(JSON.stringify(SEED_IMPORT_BATCHES));
      }

      // 5. Update audit event
      if (!data.auditEvents) data.auditEvents = [];
      data.auditEvents.push({
        id: `audit-migrate-v1-to-v2-${Date.now()}`,
        entityType: 'SETTINGS',
        entityId: 'schema-version-migration',
        action: 'SCHEMA_MIGRATION_V1_TO_V2',
        actorId: 'sys',
        actorName: 'Relational Migration Engine',
        actorRole: 'ABB_OPERATIONS',
        timestamp: new Date().toISOString(),
        details: 'Safe migration executed: upgraded schema to V2. Instantiated relational vendor line assignments, evidence metadata, lead time history, and import batches.',
      });

      version = 2;
      data.schemaVersion = 2;
    }

    data.schemaVersion = CURRENT_SCHEMA_VERSION;
    data.authDisclaimer = DEMO_AUTH_DISCLAIMER;
    data.dataDisclaimer = DATA_SYNTHESIS_DISCLAIMER;
    return data as RelationalStoreSnapshot;
  }


  // --- Users & Auth Simulation ---
  public getUsers(): User[] {
    return [...this.users];
  }

  public getUserById(id: string): User | undefined {
    return this.users.find((u) => u.id === id);
  }

  // --- Vendors ---
  public getVendors(): Vendor[] {
    return [...this.vendors];
  }

  public getVendorById(id: string): Vendor | undefined {
    return this.vendors.find((v) => v.id === id || v.code.toLowerCase() === id.toLowerCase());
  }

  public registerVendor(vendor: Omit<Vendor, 'id'>, actorId: string): Vendor {
    const actor = this.getUserById(actorId);
    const newVendor: Vendor = {
      ...vendor,
      id: `vendor-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    };
    this.vendors.push(newVendor);
    this.logAudit(
      'VENDOR',
      newVendor.id,
      'VENDOR_REGISTERED',
      actor?.id || 'sys',
      actor?.name || 'System User',
      actor?.role || 'ABB_OPERATIONS',
      `Registered vendor ${newVendor.name} (${newVendor.code}).`
    );
    this.saveToFile();
    return newVendor;
  }

  // --- Relational Vendor-to-Line Assignments ---
  public getVendorLineAssignments(filters?: {
    vendorId?: string;
    materialLineId?: string;
    poId?: string;
    poNumber?: string;
    status?: AssignmentStatus;
  }): VendorLineAssignment[] {
    let assignments = [...this.vendorLineAssignments];
    if (filters?.vendorId) {
      assignments = assignments.filter((a) => a.vendorId === filters.vendorId);
    }
    if (filters?.materialLineId) {
      assignments = assignments.filter((a) => a.materialLineId === filters.materialLineId);
    }
    if (filters?.poId) {
      assignments = assignments.filter((a) => a.poId === filters.poId);
    }
    if (filters?.poNumber) {
      assignments = assignments.filter((a) => a.poNumber.toUpperCase() === filters.poNumber!.toUpperCase());
    }
    if (filters?.status) {
      assignments = assignments.filter((a) => a.status === filters.status);
    }
    return assignments;
  }

  public getVendorLineAssignmentById(id: string): VendorLineAssignment | undefined {
    return this.vendorLineAssignments.find((a) => a.id === id);
  }

  // --- Vendor Multi-PO Relational Invariant ---
  /**
   * Returns ALL material lines assigned to this vendor across ALL purchase orders.
   * Does NOT conflate POs (each line preserves its own poId and poNumber).
   */
  public getMaterialLinesByVendor(vendorId: string): MaterialLine[] {
    return this.materialLines.filter((l) => l.vendorId === vendorId);
  }

  /**
   * Returns purchase orders containing lines assigned to this vendor,
   * with their nested lines scoped strictly to this vendor.
   */
  public getPurchaseOrdersForVendor(vendorId: string): (PurchaseOrder & { assignedLines: MaterialLine[] })[] {
    const vendorLines = this.getMaterialLinesByVendor(vendorId);
    const poIds = new Set(vendorLines.map((l) => l.poId));

    return this.purchaseOrders
      .filter((p) => poIds.has(p.id))
      .map((po) => ({
        ...po,
        assignedLines: vendorLines.filter((l) => l.poId === po.id),
      }));
  }

  // --- Purchase Orders ---
  public getPurchaseOrders(): PurchaseOrder[] {
    return [...this.purchaseOrders];
  }

  public getPurchaseOrderById(id: string): PurchaseOrder | undefined {
    return this.purchaseOrders.find((p) => p.id === id || p.poNumber.toUpperCase() === id.toUpperCase());
  }

  // --- Material Lines ---
  public getMaterialLines(options?: {
    vendorId?: string;
    poNumber?: string;
    status?: string;
    search?: string;
  }): MaterialLine[] {
    let lines = [...this.materialLines];

    if (options?.vendorId) {
      lines = lines.filter((l) => l.vendorId === options.vendorId);
    }
    if (options?.poNumber) {
      lines = lines.filter((l) => l.poNumber.toLowerCase() === options.poNumber!.toLowerCase());
    }
    if (options?.status && options.status !== 'ALL') {
      lines = lines.filter((l) => l.status === options.status);
    }
    if (options?.search) {
      const q = options.search.toLowerCase().trim();
      lines = lines.filter(
        (l) =>
          l.productShortName.toLowerCase().includes(q) ||
          l.materialNumber.toLowerCase().includes(q) ||
          l.poNumber.toLowerCase().includes(q) ||
          l.itemNumber.includes(q) ||
          l.vendorName.toLowerCase().includes(q)
      );
    }

    return lines;
  }

  public getMaterialLineById(id: string): MaterialLine | undefined {
    return this.materialLines.find((l) => l.id === id);
  }

  public reassignMaterialLineVendor(
    lineId: string,
    targetVendorId: string,
    actorId: string,
    reason?: string
  ): { success: boolean; error?: string; line?: MaterialLine; assignment?: VendorLineAssignment } {
    const actor = this.getUserById(actorId);
    if (!actor || (actor.role !== 'ABB_OPERATIONS' && actor.role !== 'ABB_ADMIN')) {
      return { success: false, error: 'Unauthorized: Only ABB Operations can reassign vendors.' };
    }

    const line = this.materialLines.find((l) => l.id === lineId);
    if (!line) return { success: false, error: 'Material line not found.' };

    const targetVendor = this.getVendorById(targetVendorId);
    if (!targetVendor) return { success: false, error: 'Target vendor does not exist.' };

    if (line.vendorId === targetVendor.id) {
      return { success: false, error: `Material line is already assigned to ${targetVendor.name}.` };
    }

    const previousVendorId = line.vendorId;
    const previousVendorName = line.vendorName;

    // Supersede active assignments for this line
    for (const assign of this.vendorLineAssignments) {
      if (assign.materialLineId === line.id && assign.status === 'ACTIVE') {
        assign.status = 'SUPERSEDED';
      }
    }

    // Create new active assignment
    const newAssignment: VendorLineAssignment = {
      id: `assign-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      vendorId: targetVendor.id,
      vendorName: targetVendor.name,
      materialLineId: line.id,
      poId: line.poId,
      poNumber: line.poNumber,
      itemNumber: line.itemNumber,
      materialNumber: line.materialNumber,
      assignedAt: new Date().toISOString(),
      assignedByUserId: actor.id,
      assignedByName: actor.name,
      status: 'ACTIVE',
      previousVendorId,
      reassignmentReason: reason || 'Operational vendor reassignment under ABB procurement governance.',
    };
    this.vendorLineAssignments.push(newAssignment);

    line.vendorId = targetVendor.id;
    line.vendorName = targetVendor.name;
    line.updatedAt = new Date().toISOString();

    this.logAudit(
      'MATERIAL_LINE',
      line.id,
      'VENDOR_REASSIGNED',
      actor.id,
      actor.name,
      actor.role,
      `Reassigned line ${line.materialNumber} from "${previousVendorName}" to "${targetVendor.name}". Previous vendor access revoked. Assignment ID: ${newAssignment.id}`
    );

    this.saveToFile();
    return { success: true, line, assignment: newAssignment };
  }


  // --- Workflow ---
  public getWorkflowInstance(lineId: string): MaterialWorkflowInstance | undefined {
    return this.workflowInstances.find((wf) => wf.materialLineId === lineId);
  }

  public advanceWorkflowStage(params: {
    lineId: string;
    targetStageCode: WorkflowStageCode;
    targetStatus: StageProgressStatus;
    actorId: string;
    notes?: string;
    evidenceFileName?: string;
    expectedVersion?: number;
  }): { success: boolean; error?: string; workflow?: MaterialWorkflowInstance } {
    const actor = this.getUserById(params.actorId);
    if (!actor) return { success: false, error: 'Actor user not found.' };

    const line = this.materialLines.find((l) => l.id === params.lineId);
    if (!line) return { success: false, error: 'Material line not found.' };

    // Vendor isolation check: Vendor representative cannot advance another vendor's lines
    if (actor.role === 'VENDOR_REPRESENTATIVE' && actor.vendorId !== line.vendorId) {
      return {
        success: false,
        error: `Forbidden: You cannot advance workflow on material line "${line.materialNumber}". It is assigned to another vendor.`,
      };
    }

    let wf = this.workflowInstances.find((w) => w.materialLineId === params.lineId);
    if (!wf) {
      wf = {
        id: `wf-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        materialLineId: params.lineId,
        templateId: 'standard-industrial-v1',
        currentStageCode: 'ORDER_ACKNOWLEDGED',
        currentStageStatus: 'PENDING',
        history: [],
        startedAt: new Date().toISOString(),
        version: 1,
      };
      this.workflowInstances.push(wf);
    }

    // Optimistic concurrency check
    const concurrency = checkConcurrencyConflict(wf.version, params.expectedVersion);
    if (concurrency.conflict) {
      return { success: false, error: concurrency.reason };
    }

    // Role check and allowed transition validation
    const validation = validateStageTransition(wf.currentStageCode, params.targetStageCode, actor.role);
    if (!validation.allowed) {
      return { success: false, error: validation.reason };
    }

    const stageDef = STANDARD_WORKFLOW_STAGES.find((s) => s.stageCode === params.targetStageCode);

    // Compute duration in seconds from previous stage history or start time
    const lastTime = wf.history.length > 0
      ? new Date(wf.history[wf.history.length - 1].timestamp).getTime()
      : new Date(wf.startedAt).getTime();
    const durationSeconds = Math.max(1, Math.round((Date.now() - lastTime) / 1000));

    wf.currentStageCode = params.targetStageCode;
    wf.currentStageStatus = params.targetStatus;
    wf.version = (wf.version || 1) + 1;
    wf.lastUpdatedAt = new Date().toISOString();

    if (params.targetStageCode === 'DELIVERY_CONFIRMATION' && params.targetStatus === 'COMPLETED') {
      wf.completedAt = new Date().toISOString();
      line.status = 'COMPLETED';
    }

    line.currentMilestone = stageDef?.name || params.targetStageCode;
    line.version = (line.version || 1) + 1;
    line.updatedAt = new Date().toISOString();

    const historyRecord: StageHistory = {
      id: `hist-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      workflowInstanceId: wf.id,
      materialLineId: params.lineId,
      stageCode: params.targetStageCode,
      stageName: stageDef?.name || params.targetStageCode,
      status: params.targetStatus,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      timestamp: new Date().toISOString(),
      notes: params.notes,
      evidenceFileName: params.evidenceFileName,
      durationSeconds,
    };
    wf.history.push(historyRecord);

    // Synchronize matching Action Items (e.g. FAT Quality signoff)
    if (params.targetStageCode === 'QUALITY_VERIFICATION' && params.targetStatus === 'COMPLETED') {
      const matchingAct = this.actionItems.find(
        (a) => a.materialLineId === line.id && a.category === 'QUALITY_SIGN_OFF' && a.status !== 'RESOLVED'
      );
      if (matchingAct) {
        matchingAct.status = 'RESOLVED';
        matchingAct.history.push({
          id: `ah-${Date.now()}`,
          actionTaken: 'QUALITY_SIGN_OFF_COMPLETED',
          actorId: actor.id,
          actorName: actor.name,
          actorRole: actor.role,
          timestamp: new Date().toISOString(),
          notes: 'Completed via authoritative FAT workflow advance.',
        });
      }
    }

    this.logAudit(
      'WORKFLOW',
      wf.id,
      'STAGE_ADVANCED',
      actor.id,
      actor.name,
      actor.role,
      `Advanced milestone on line ${line.materialNumber} to "${stageDef?.name}" with status ${params.targetStatus}. Duration: ${durationSeconds}s. Notes: ${params.notes || 'None'}`
    );

    this.saveToFile();
    return { success: true, workflow: wf };
  }

  // --- Delivery Transactions & Quantity Accounting ---
  public getDeliveryTransactions(options?: { materialLineId?: string; vendorId?: string }): DeliveryTransaction[] {
    let txs = [...this.deliveryTransactions];
    if (options?.materialLineId) {
      txs = txs.filter((t) => t.materialLineId === options.materialLineId);
    }
    if (options?.vendorId) {
      txs = txs.filter((t) => t.vendorId === options.vendorId);
    }
    return txs.sort((a, b) => new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime());
  }

  public recordDeliveryTransaction(params: {
    materialLineId: string;
    deliveredQuantity: number;
    deliveryNoteNumber: string;
    batchNumber?: string;
    notes?: string;
    actorId: string;
    expectedVersion?: number;
  }): { success: boolean; error?: string; transaction?: DeliveryTransaction; line?: MaterialLine } {
    const actor = this.getUserById(params.actorId);
    if (!actor) return { success: false, error: 'User not found.' };

    const line = this.materialLines.find((l) => l.id === params.materialLineId);
    if (!line) return { success: false, error: 'Material line not found.' };

    // Scoping check: If vendor representative, verify ownership
    if (actor.role === 'VENDOR_REPRESENTATIVE' && actor.vendorId !== line.vendorId) {
      return {
        success: false,
        error: `Forbidden: You cannot record deliveries for material line "${line.materialNumber}". It is assigned to another vendor.`,
      };
    }

    // Optimistic concurrency check
    const concurrency = checkConcurrencyConflict(line.version, params.expectedVersion);
    if (concurrency.conflict) {
      return { success: false, error: concurrency.reason };
    }

    // Duplicate submission check on deliveryNoteNumber
    const existingNotes = this.deliveryTransactions.map((t) => t.deliveryNoteNumber);
    if (isDuplicateDeliveryNote(existingNotes, params.deliveryNoteNumber)) {
      return {
        success: false,
        error: `Duplicate submission rejected: Delivery Note "${params.deliveryNoteNumber}" has already been processed in the goods receipt ledger.`,
      };
    }

    // Mathematical validation: non-negative and over-delivery prevention
    const validation = validateDeliverySubmission(line, params.deliveredQuantity);
    if (!validation.isValid) {
      return { success: false, error: validation.error };
    }

    const tx: DeliveryTransaction = {
      id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      materialLineId: line.id,
      poNumber: line.poNumber,
      vendorId: line.vendorId,
      deliveredQuantity: roundQty(params.deliveredQuantity),
      transactionDate: new Date().toISOString(),
      deliveryNoteNumber: params.deliveryNoteNumber.trim(),
      batchNumber: params.batchNumber?.trim(),
      recordedByUserId: actor.id,
      recordedByName: actor.name,
      recordedByRole: actor.role,
      status: 'VERIFIED',
      notes: params.notes,
    };

    this.deliveryTransactions.push(tx);

    // Record historical lead-time sample
    const orderDateMs = new Date(line.documentDate).getTime();
    const deliveryDateMs = new Date(tx.transactionDate).getTime();
    const targetDateMs = new Date(line.targetDeliveryDate).getTime();
    const actualDays = Math.max(1, Math.round((deliveryDateMs - orderDateMs) / (1000 * 3600 * 24)));
    const plannedDays = Math.max(1, Math.round((targetDateMs - orderDateMs) / (1000 * 3600 * 24)));
    const varianceDays = actualDays - plannedDays;

    const leadSample: LeadTimeSample = {
      id: `lts-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      materialNumber: line.materialNumber,
      productShortName: line.productShortName,
      vendorId: line.vendorId,
      vendorName: line.vendorName,
      deliveryTransactionId: tx.id,
      orderDate: line.documentDate,
      deliveryDate: tx.transactionDate.split('T')[0],
      actualLeadTimeDays: actualDays,
      plannedLeadTimeDays: plannedDays,
      varianceDays,
      recordedAt: new Date().toISOString(),
    };
    this.leadTimeSamples.push(leadSample);

    // Update material line state
    const newDelivered = roundQty(line.confirmedDeliveredQuantity + tx.deliveredQuantity);
    const newRemaining = roundQty(line.orderedQuantity - newDelivered);
    line.confirmedDeliveredQuantity = newDelivered;
    line.sourceRemainingQuantity = newRemaining;
    line.dispatchedQuantity = Math.max(line.dispatchedQuantity || 0, newDelivered);
    line.lastDeliveredDate = new Date().toISOString().split('T')[0];
    line.version = (line.version || 1) + 1;
    line.updatedAt = new Date().toISOString();

    if (newDelivered >= line.orderedQuantity) {
      line.status = 'COMPLETED';
    } else {
      line.status = 'DELIVERED_PARTIAL';
    }

    // Update parent PO status if needed
    const po = this.purchaseOrders.find((p) => p.id === line.poId);
    if (po) {
      const poLines = this.materialLines.filter((l) => l.poId === po.id);
      const allCompleted = poLines.every((l) => l.status === 'COMPLETED');
      const anyDelivered = poLines.some((l) => l.confirmedDeliveredQuantity > 0);
      if (allCompleted) {
        po.status = 'COMPLETED';
      } else if (anyDelivered) {
        po.status = 'PARTIALLY_DELIVERED';
      }
      po.updatedAt = new Date().toISOString();
    }

    this.logAudit(
      'DELIVERY',
      tx.id,
      'DELIVERY_RECORDED',
      actor.id,
      actor.name,
      actor.role,
      `Recorded delivery of ${tx.deliveredQuantity} ${line.uom} on line ${line.materialNumber} (PO ${line.poNumber}). Total delivered now: ${line.confirmedDeliveredQuantity}/${line.orderedQuantity}. Delivery note: ${tx.deliveryNoteNumber}.`
    );

    this.saveToFile();
    return { success: true, transaction: tx, line };
  }

  public recordDispatchTransaction(params: {
    materialLineId: string;
    dispatchedQuantity: number;
    dispatchNoticeNumber?: string;
    notes?: string;
    actorId: string;
    expectedVersion?: number;
  }): { success: boolean; error?: string; line?: MaterialLine } {
    const actor = this.getUserById(params.actorId);
    if (!actor) return { success: false, error: 'User not found.' };

    const line = this.materialLines.find((l) => l.id === params.materialLineId);
    if (!line) return { success: false, error: 'Material line not found.' };

    if (actor.role === 'VENDOR_REPRESENTATIVE' && actor.vendorId !== line.vendorId) {
      return { success: false, error: 'Forbidden: Cannot dispatch materials for another vendor.' };
    }

    // Concurrency check
    const concurrency = checkConcurrencyConflict(line.version, params.expectedVersion);
    if (concurrency.conflict) {
      return { success: false, error: concurrency.reason };
    }

    const validation = validateDispatchSubmission(line, params.dispatchedQuantity);
    if (!validation.isValid) {
      return { success: false, error: validation.error };
    }

    line.dispatchedQuantity = validation.projectedDispatchedQuantity;
    line.version = (line.version || 1) + 1;
    line.updatedAt = new Date().toISOString();

    this.logAudit(
      'DELIVERY',
      line.id,
      'DISPATCH_LOGGED',
      actor.id,
      actor.name,
      actor.role,
      `Logged dispatch of ${params.dispatchedQuantity} ${line.uom} for line ${line.materialNumber}. Total dispatched: ${line.dispatchedQuantity}/${line.orderedQuantity}.`
    );

    this.saveToFile();
    return { success: true, line };
  }


  // --- Concerns & Action Orchestration ---
  public getConcerns(options?: {
    materialLineId?: string;
    vendorId?: string;
    status?: string;
    scope?: string;
    category?: string;
    search?: string;
  }): ConcernReport[] {
    let list = [...this.concerns];
    if (options?.materialLineId) {
      list = list.filter((c) => c.materialLineId === options.materialLineId);
    }
    if (options?.vendorId) {
      list = list.filter((c) => c.vendorId === options.vendorId);
    }
    if (options?.status && options.status !== 'ALL') {
      list = list.filter((c) => c.status === options.status);
    }
    if (options?.scope && options.scope !== 'ALL') {
      list = list.filter((c) => c.scope === options.scope);
    }
    if (options?.category && options.category !== 'ALL') {
      list = list.filter((c) => c.category === options.category);
    }
    if (options?.search) {
      const q = options.search.toLowerCase().trim();
      list = list.filter((c) => {
        const titleMatch = c.title.toLowerCase().includes(q);
        const descMatch = c.description.toLowerCase().includes(q);
        const poMatch = c.poNumber ? c.poNumber.toLowerCase().includes(q) : false;
        const matMatch = c.materialNumber ? c.materialNumber.toLowerCase().includes(q) : false;
        const vendorMatch = c.vendorName ? c.vendorName.toLowerCase().includes(q) : false;
        const reporterMatch = c.reportedByName.toLowerCase().includes(q);
        return titleMatch || descMatch || poMatch || matMatch || vendorMatch || reporterMatch;
      });
    }
    return list.sort((a, b) => new Date(b.reportedAt).getTime() - new Date(a.reportedAt).getTime());
  }

  public reportConcern(params: {
    materialLineId?: string;
    scope?: 'PO_SPECIFIC' | 'GENERAL';
    category: ConcernCategory;
    severity: ConcernSeverity;
    title: string;
    description: string;
    expectedResolutionDate: string;
    requestedDateRevision?: string;
    requestedPartialDelivery?: boolean;
    requestedPartialQuantity?: number;
    attachedEvidence?: string[];
    actorId: string;
  }): { success: boolean; error?: string; concern?: ConcernReport } {
    const actor = this.getUserById(params.actorId);
    if (!actor) return { success: false, error: 'User not found.' };

    const isPoSpecific = params.scope === 'PO_SPECIFIC' || (params.materialLineId && params.scope !== 'GENERAL');

    let line: MaterialLine | undefined;
    let vendorId = actor.vendorId || 'vendor-unassigned';
    let vendorName = 'General Vendor';

    if (isPoSpecific) {
      if (!params.materialLineId) {
        return { success: false, error: 'materialLineId is required for PO-specific concerns.' };
      }
      line = this.materialLines.find((l) => l.id === params.materialLineId);
      if (!line) return { success: false, error: 'Material line not found.' };

      if (actor.role === 'VENDOR_REPRESENTATIVE' && actor.vendorId !== line.vendorId) {
        return {
          success: false,
          error: `Forbidden: You cannot report concerns on material line "${line.materialNumber}". It is assigned to another vendor.`,
        };
      }

      vendorId = line.vendorId;
      vendorName = line.vendorName;

      // Validate requested partial delivery quantity if requested
      if (params.requestedPartialDelivery && params.requestedPartialQuantity !== undefined) {
        const remaining = line.orderedQuantity - line.confirmedDeliveredQuantity;
        const qtyVal = validateQuantityRevision(line.orderedQuantity, remaining, params.requestedPartialQuantity);
        if (!qtyVal.isValid) {
          return { success: false, error: qtyVal.error };
        }
      }
    } else {
      // General concern
      if (actor.role === 'VENDOR_REPRESENTATIVE' && actor.vendorId) {
        vendorId = actor.vendorId;
        const v = this.getVendorById(vendorId);
        vendorName = v?.name || 'Vendor Organization';
      } else {
        const firstVendor = this.vendors[0];
        vendorId = firstVendor ? firstVendor.id : 'vendor-xyz';
        vendorName = firstVendor ? firstVendor.name : 'Vendor XYZ';
      }
    }

    const report: ConcernReport = {
      id: `concern-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      scope: isPoSpecific ? 'PO_SPECIFIC' : 'GENERAL',
      materialLineId: isPoSpecific ? line?.id : undefined,
      poNumber: isPoSpecific ? line?.poNumber : undefined,
      itemNumber: isPoSpecific ? line?.itemNumber : undefined,
      materialNumber: isPoSpecific ? line?.materialNumber : undefined,
      vendorId,
      vendorName,
      category: params.category,
      severity: params.severity,
      title: params.title.trim(),
      description: params.description.trim(),
      expectedResolutionDate: params.expectedResolutionDate,
      requestedDateRevision: params.requestedDateRevision,
      requestedPartialDelivery: params.requestedPartialDelivery,
      requestedPartialQuantity: params.requestedPartialQuantity,
      attachedEvidence: params.attachedEvidence || [],
      status: 'OPEN',
      reportedByUserId: actor.id,
      reportedByName: actor.name,
      reportedAt: new Date().toISOString(),
      decisions: [],
    };

    this.concerns.push(report);

    if (line) {
      line.hasOpenConcern = true;
      line.version = (line.version || 1) + 1;
      line.updatedAt = new Date().toISOString();
    }

    // Automatically spawn a corresponding Procurement Action Item for ABB queue
    let actionCategory: ActionCategory = 'CONCERN_APPROVAL';
    if (params.requestedPartialDelivery) actionCategory = 'PARTIAL_DISPATCH';
    else if (params.requestedDateRevision) actionCategory = 'SCHEDULE_DELAY';
    else if (params.category === 'ENGINEERING_DRAWING_CLARIFICATION') actionCategory = 'DRAWING_CLARIFICATION';

    const actionPriority: ActionPriority =
      params.severity === 'CRITICAL' ? 'CRITICAL' : params.severity === 'HIGH' ? 'HIGH' : params.severity === 'LOW' ? 'LOW' : 'MEDIUM';

    const actionItem: ProcurementActionItem = {
      id: `act-${report.id}`,
      category: actionCategory,
      priority: actionPriority,
      status: 'PENDING',
      title: `${report.title}`,
      description: report.description,
      poNumber: report.poNumber || 'GENERAL-TICKET',
      materialLineId: report.materialLineId || '',
      materialNumber: report.materialNumber || 'N/A',
      productShortName: line?.productShortName || 'General Supplier Ticket',
      vendorId: report.vendorId,
      vendorName: report.vendorName || vendorName,
      requestedAt: report.reportedAt,
      dueDate: report.expectedResolutionDate,
      assignedOwnerId: 'user-abb-ops',
      assignedOwnerName: 'Elena Rostova',
      evidenceFileName: report.attachedEvidence?.[0],
      requestedQuantity: report.requestedPartialQuantity,
      proposedDate: report.requestedDateRevision,
      canApprove: true,
      canReject: true,
      canEscalate: true,
      canClarify: true,
      history: [
        {
          id: `ah-${Date.now()}`,
          actionTaken: 'ACTION_CREATED',
          actorId: actor.id,
          actorName: actor.name,
          actorRole: actor.role,
          timestamp: report.reportedAt,
          notes: `Exception ticket opened by ${actor.name}. Category: ${report.category}.`,
        },
      ],
    };
    this.actionItems.unshift(actionItem);

    this.logAudit(
      'CONCERN',
      report.id,
      'CONCERN_REPORTED',
      actor.id,
      actor.name,
      actor.role,
      `Reported [${report.severity}] ${report.scope} concern: "${report.title}". Category: ${report.category}. Attached evidence: ${report.attachedEvidence?.length || 0} file(s).`
    );

    this.saveToFile();
    return { success: true, concern: report };
  }

  public recordApprovalDecision(params: {
    concernId: string;
    decision: DecisionType;
    reason: string;
    escalatedTo?: string;
    requestedProofDetails?: string;
    actorId: string;
  }): { success: boolean; error?: string; concern?: ConcernReport } {
    const actor = this.getUserById(params.actorId);
    if (!actor) return { success: false, error: 'User not found.' };

    if (actor.role === 'VENDOR_REPRESENTATIVE') {
      return { success: false, error: 'Forbidden: Vendor representatives cannot record approval decisions.' };
    }

    const concern = this.concerns.find((c) => c.id === params.concernId);
    if (!concern) return { success: false, error: 'Concern not found.' };

    // State transition guard: cannot modify resolved or rejected concerns
    if (concern.status === 'RESOLVED' || concern.status === 'ACCEPTED' || concern.status === 'REJECTED') {
      return {
        success: false,
        error: `Invalid transition: Concern "${concern.title}" is already in finalized status "${concern.status}" and cannot accept further decisions.`,
      };
    }

    // Escalation requirement check
    if (params.decision === 'ESCALATE' && (!params.escalatedTo || !params.escalatedTo.trim())) {
      return { success: false, error: 'Escalation target recipient/department is required.' };
    }

    const dec: ApprovalDecision = {
      id: `dec-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      concernReportId: concern.id,
      decision: params.decision,
      reason: params.reason.trim(),
      escalatedTo: params.escalatedTo?.trim(),
      requestedProofDetails: params.requestedProofDetails?.trim(),
      decidedByUserId: actor.id,
      decidedByName: actor.name,
      decidedByRole: actor.role,
      decidedAt: new Date().toISOString(),
    };

    concern.decisions.push(dec);

    let line = concern.materialLineId ? this.materialLines.find((l) => l.id === concern.materialLineId) : undefined;

    if (params.decision === 'ACCEPT_DELAY' || params.decision === 'APPROVE') {
      concern.status = 'ACCEPTED';

      // If date revision was requested, update target delivery date
      if (concern.requestedDateRevision && line) {
        const oldDate = line.targetDeliveryDate;
        line.targetDeliveryDate = concern.requestedDateRevision;
        line.version = (line.version || 1) + 1;
        line.updatedAt = new Date().toISOString();

        this.logAudit(
          'MATERIAL_LINE',
          line.id,
          'TARGET_DATE_REVISED',
          actor.id,
          actor.name,
          actor.role,
          `Target delivery date revised from ${oldDate} to ${line.targetDeliveryDate} following approval of concern "${concern.title}".`
        );
      }

      // If partial delivery was approved, update line
      if (concern.requestedPartialDelivery && concern.requestedPartialQuantity && line) {
        line.approvedQuantity = concern.requestedPartialQuantity;
        line.version = (line.version || 1) + 1;
        line.updatedAt = new Date().toISOString();
      }
    } else if (params.decision === 'ACKNOWLEDGE') {
      concern.status = 'ACKNOWLEDGED';
    } else if (params.decision === 'CLOSE_CONCERN') {
      concern.status = 'RESOLVED';
    } else if (params.decision === 'REQUEST_CLARIFICATION') {
      concern.status = 'CLARIFICATION_REQUESTED';
    } else if (params.decision === 'REQUEST_PROOF') {
      concern.status = 'PROOF_REQUESTED';
    } else if (params.decision === 'REJECT_DELAY' || params.decision === 'REJECT') {
      concern.status = 'REJECTED';
    } else if (params.decision === 'ESCALATE') {
      concern.status = 'ESCALATED';
      concern.severity = 'CRITICAL';
    }

    // Check if line still has open active concerns
    if (line) {
      const remainingOpen = this.concerns.some(
        (c) =>
          c.materialLineId === line!.id &&
          c.status !== 'RESOLVED' &&
          c.status !== 'ACCEPTED' &&
          c.status !== 'REJECTED'
      );
      line.hasOpenConcern = remainingOpen;
      line.updatedAt = new Date().toISOString();
    }

    // Synchronize linked Action Item in Procurement Queue
    const actionItem = this.actionItems.find((a) => a.id === `act-${concern.id}` || a.title === concern.title);
    if (actionItem) {
      if (params.decision === 'APPROVE' || params.decision === 'ACCEPT_DELAY' || params.decision === 'CLOSE_CONCERN') {
        actionItem.status = 'RESOLVED';
      } else if (params.decision === 'REJECT' || params.decision === 'REJECT_DELAY') {
        actionItem.status = 'RESOLVED';
      } else if (params.decision === 'ACKNOWLEDGE') {
        actionItem.status = 'ACKNOWLEDGED';
      } else if (params.decision === 'REQUEST_PROOF' || params.decision === 'REQUEST_CLARIFICATION') {
        actionItem.status = 'IN_PROGRESS';
      } else if (params.decision === 'ESCALATE') {
        actionItem.status = 'ESCALATED';
        actionItem.priority = 'CRITICAL';
      }

      actionItem.history.push({
        id: `ah-${Date.now()}`,
        actionTaken: params.decision,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        timestamp: new Date().toISOString(),
        notes: params.reason,
      });
    }

    this.logAudit(
      'CONCERN',
      concern.id,
      `DECISION_${params.decision}`,
      actor.id,
      actor.name,
      actor.role,
      `Recorded decision ${params.decision} for concern "${concern.title}". Reason: ${params.reason}.${params.escalatedTo ? ` Escalated to: ${params.escalatedTo}.` : ''}`
    );

    this.saveToFile();
    return { success: true, concern };
  }

  // --- Conversations ---
  public getChatMessages(materialLineId: string): ChatMessage[] {
    return this.chatMessages
      .filter((m) => m.materialLineId === materialLineId)
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }

  public sendChatMessage(params: {
    materialLineId: string;
    message: string;
    actorId: string;
  }): { success: boolean; error?: string; message?: ChatMessage } {
    const actor = this.getUserById(params.actorId);
    if (!actor) return { success: false, error: 'User not found.' };

    const line = this.materialLines.find((l) => l.id === params.materialLineId);
    if (!line) return { success: false, error: 'Material line not found.' };

    if (actor.role === 'VENDOR_REPRESENTATIVE' && actor.vendorId !== line.vendorId) {
      return { success: false, error: 'Forbidden: You cannot message in other vendors lines.' };
    }

    const msg: ChatMessage = {
      id: `msg-${Date.now()}`,
      materialLineId: line.id,
      poNumber: line.poNumber,
      vendorId: line.vendorId,
      senderId: actor.id,
      senderName: `${actor.name} (${actor.role === 'VENDOR_REPRESENTATIVE' ? line.vendorName : 'ABB Operations'})`,
      senderRole: actor.role,
      message: params.message.trim(),
      timestamp: new Date().toISOString(),
      isRead: false,
    };

    this.chatMessages.push(msg);
    this.saveToFile();
    return { success: true, message: msg };
  }

  // --- Excel Import Application ---
  public applyImportBatch(
    comparisons: ImportRowComparison[],
    fileName: string,
    actorId: string
  ): ImportBatch {
    const actor = this.getUserById(actorId);
    let newCount = 0;
    let changedCount = 0;
    let unchangedCount = 0;
    let conflictCount = 0;
    let invalidCount = 0;
    let appliedCount = 0;

    for (const comp of comparisons) {
      if (comp.status === 'NEW') {
        newCount++;
        // Create new line safely
        const row = comp.input;
        let vendor = comp.matchedVendorId
          ? this.getVendorById(comp.matchedVendorId)
          : undefined;
        if (!vendor && row.vendorName) {
          const vNorm = row.vendorName.trim().toLowerCase();
          vendor = this.vendors.find(
            (v) => v.name.toLowerCase() === vNorm || v.code.toLowerCase() === vNorm || v.name.toLowerCase().includes(vNorm)
          );
        }

        // Check or create PO
        let po = this.purchaseOrders.find((p) => p.poNumber.toUpperCase() === row.poNumber.toUpperCase());
        if (!po) {
          po = {
            id: `po-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            poNumber: row.poNumber.toUpperCase(),
            documentDate: row.documentDate || new Date().toISOString().split('T')[0],
            buyerName: 'ABB Operations (Imported)',
            currency: 'EUR',
            totalAmount: row.orderQty * 1500, // estimated
            status: 'OPEN',
            lineCount: 1,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          this.purchaseOrders.push(po);
        }

        const newLine: MaterialLine = {
          id: `line-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
          poId: po.id,
          poNumber: po.poNumber,
          vendorId: vendor?.id || 'vendor-unassigned',
          vendorName: vendor?.name || row.vendorName || 'Unassigned Vendor',
          itemNumber: row.item.padStart(5, '0'),
          materialNumber: row.material.toUpperCase(),
          productShortName: row.shortName || 'Imported Industrial Material',
          documentDate: row.documentDate || po.documentDate,
          orderedQuantity: row.orderQty,
          sourceRemainingQuantity: row.sourceRemainingQty,
          confirmedDeliveredQuantity: 0,
          uom: 'EA',
          targetDeliveryDate: new Date(Date.now() + 60 * 24 * 3600 * 1000).toISOString().split('T')[0],
          status: 'PENDING_START',
          workflowInstanceId: `wf-${Date.now()}`,
          currentMilestone: 'Order Acknowledged',
          hasOpenConcern: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        this.materialLines.push(newLine);

        // Record vendor line assignment for new line
        const newAssignment: VendorLineAssignment = {
          id: `assign-${newLine.id}-${Date.now()}`,
          vendorId: newLine.vendorId,
          vendorName: newLine.vendorName,
          materialLineId: newLine.id,
          poId: po.id,
          poNumber: po.poNumber,
          itemNumber: newLine.itemNumber,
          materialNumber: newLine.materialNumber,
          assignedAt: new Date().toISOString(),
          assignedByUserId: actor?.id || 'sys',
          assignedByName: actor?.name || 'Excel Importer',
          status: 'ACTIVE',
        };
        this.vendorLineAssignments.push(newAssignment);

        appliedCount++;
      } else if (comp.status === 'CHANGED') {
        changedCount++;
        if (comp.existingLineId) {
          const line = this.materialLines.find((l) => l.id === comp.existingLineId);
          if (line) {
            line.orderedQuantity = comp.input.orderQty;
            line.sourceRemainingQuantity = comp.input.sourceRemainingQty;
            if (comp.input.shortName && comp.input.shortName.trim()) {
              line.productShortName = comp.input.shortName.trim();
            }
            if (comp.input.documentDate) {
              line.documentDate = comp.input.documentDate;
            }

            let vendor = comp.matchedVendorId
              ? this.getVendorById(comp.matchedVendorId)
              : undefined;
            if (!vendor && comp.input.vendorName) {
              const vNorm = comp.input.vendorName.trim().toLowerCase();
              vendor = this.vendors.find(
                (v) => v.name.toLowerCase() === vNorm || v.code.toLowerCase() === vNorm || v.name.toLowerCase().includes(vNorm)
              );
            }

            if (vendor && vendor.id !== line.vendorId) {
              line.vendorId = vendor.id;
              line.vendorName = vendor.name;

              // Supersede previous active assignment
              const currentAssign = this.vendorLineAssignments.find(
                (a) => a.materialLineId === line.id && a.status === 'ACTIVE'
              );
              if (currentAssign) {
                currentAssign.status = 'SUPERSEDED';
                currentAssign.supersededAt = new Date().toISOString();
              }

              // Add new active assignment
              const newAssignment: VendorLineAssignment = {
                id: `assign-${line.id}-${Date.now()}`,
                vendorId: vendor.id,
                vendorName: vendor.name,
                materialLineId: line.id,
                poId: line.poId,
                poNumber: line.poNumber,
                itemNumber: line.itemNumber,
                materialNumber: line.materialNumber,
                assignedAt: new Date().toISOString(),
                assignedByUserId: actor?.id || 'sys',
                assignedByName: actor?.name || 'Excel Importer',
                status: 'ACTIVE',
              };
              this.vendorLineAssignments.push(newAssignment);
            }

            line.updatedAt = new Date().toISOString();
            appliedCount++;
          }
        }
      } else if (comp.status === 'UNCHANGED') {
        unchangedCount++;
      } else if (comp.status === 'CONFLICT') {
        conflictCount++;
      } else if (comp.status === 'INVALID') {
        invalidCount++;
      }
    }

    // Reconcile and synchronize all affected Purchase Orders
    const touchedPoNumbers = new Set(comparisons.map((c) => c.input.poNumber.toUpperCase()));
    for (const po of this.purchaseOrders) {
      if (touchedPoNumbers.has(po.poNumber.toUpperCase())) {
        const poLines = this.materialLines.filter(
          (l) => l.poId === po.id || l.poNumber.toUpperCase() === po.poNumber.toUpperCase()
        );
        po.lineCount = poLines.length;
        po.updatedAt = new Date().toISOString();
        const totalOrd = poLines.reduce((acc, l) => acc + l.orderedQuantity, 0);
        const totalDel = poLines.reduce((acc, l) => acc + l.confirmedDeliveredQuantity, 0);
        if (totalOrd > 0 && totalDel >= totalOrd) {
          po.status = 'COMPLETED';
        } else if (totalDel > 0) {
          po.status = 'PARTIALLY_DELIVERED';
        } else {
          po.status = 'OPEN';
        }
      }
    }

    const batch: ImportBatch = {
      id: `batch-${Date.now()}`,
      fileName,
      importedBy: actor?.name || 'System User',
      importedAt: new Date().toISOString(),
      totalRows: comparisons.length,
      newCount,
      changedCount,
      unchangedCount,
      conflictCount,
      invalidCount,
      appliedCount,
      status: 'APPLIED',
      rows: comparisons,
    };

    this.importBatches.push(batch);

    this.logAudit(
      'IMPORT',
      batch.id,
      'EXCEL_BATCH_APPLIED',
      actor?.id || 'sys',
      actor?.name || 'System User',
      actor?.role || 'ABB_OPERATIONS',
      `Applied Excel import batch from file "${fileName}". Total rows: ${comparisons.length}, Applied: ${appliedCount}, Conflicts blocked: ${conflictCount}.`
    );

    this.saveToFile();
    return batch;
  }

  public getImportBatches(): ImportBatch[] {
    return [...this.importBatches].sort(
      (a, b) => new Date(b.importedAt).getTime() - new Date(a.importedAt).getTime()
    );
  }

  public getImportBatchById(id: string): ImportBatch | undefined {
    return this.importBatches.find((b) => b.id === id);
  }


  // --- Dynamic Dashboard Metrics Aggregation ---
  public getDashboardMetrics(options?: { vendorId?: string }): DashboardMetrics {
    const lines = this.getMaterialLines(options ? { vendorId: options.vendorId } : undefined);
    
    // Explicit calculations: never sum PO counts with line items
    const uniquePoNumbers = new Set(lines.map((l) => l.poNumber));
    const uniqueVendors = new Set(lines.map((l) => l.vendorId));

    let totalOrdered = 0;
    let totalDelivered = 0;
    let linesOnTrack = 0;
    let linesDelayed = 0;
    let linesCompleted = 0;

    for (const line of lines) {
      totalOrdered += line.orderedQuantity;
      totalDelivered += line.confirmedDeliveredQuantity;
      if (line.status === 'COMPLETED') {
        linesCompleted++;
      } else if (line.hasOpenConcern) {
        linesDelayed++;
      } else {
        linesOnTrack++;
      }
    }

    const totalRemaining = Math.max(0, roundQty(totalOrdered - totalDelivered));
    const overallCompletionPercentage = totalOrdered > 0
      ? roundQty((totalDelivered / totalOrdered) * 100)
      : 0;

    const scopedConcerns = this.getConcerns(options ? { vendorId: options.vendorId } : undefined);
    const criticalConcernsCount = scopedConcerns.filter(
      (c) =>
        (c.severity === 'CRITICAL' || c.severity === 'HIGH') &&
        c.status !== 'RESOLVED' &&
        c.status !== 'ACCEPTED' &&
        c.status !== 'REJECTED'
    ).length;
    const pendingApprovalsCount = scopedConcerns.filter(
      (c) =>
        c.status === 'OPEN' ||
        c.status === 'CLARIFICATION_REQUESTED' ||
        c.status === 'PROOF_REQUESTED' ||
        c.status === 'ESCALATED'
    ).length;

    return {
      totalPurchaseOrders: uniquePoNumbers.size,
      totalMaterialLines: lines.length,
      totalVendors: uniqueVendors.size,
      totalOrderedQuantity: roundQty(totalOrdered),
      totalDeliveredQuantity: roundQty(totalDelivered),
      totalRemainingQuantity: totalRemaining,
      overallCompletionPercentage,
      linesOnTrack,
      linesDelayed,
      linesCompleted,
      criticalConcernsCount,
      pendingApprovalsCount,
    };
  }

  // --- Audit Events ---
  public getAuditEvents(): AuditEvent[] {
    return [...this.auditEvents].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  private logAudit(
    entityType: AuditEvent['entityType'],
    entityId: string,
    action: string,
    actorId: string,
    actorName: string,
    actorRole: AuditEvent['actorRole'],
    details: string
  ): void {
    this.auditEvents.push({
      id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      entityType,
      entityId,
      action,
      actorId,
      actorName,
      actorRole,
      timestamp: new Date().toISOString(),
      details,
    });
  }

  // --- Authentication & User Credentials ---
  public authenticate(
    email: string,
    pass: string,
    roleType: 'EMPLOYEE' | 'VENDOR',
    rememberMe = false
  ): { success: boolean; error?: string; user?: User; token?: string } {
    const normalizedEmail = email.trim().toLowerCase();
    const account = this.userAccounts.find((a) => a.email.toLowerCase() === normalizedEmail);

    if (!account) {
      return { success: false, error: 'Account not recognized. Please check your registered email.' };
    }

    if (!account.isActive) {
      return { success: false, error: 'Account is pending activation. Please use your activation link.' };
    }

    // Role boundary validation
    if (roleType === 'EMPLOYEE' && account.role === 'VENDOR_REPRESENTATIVE') {
      return { success: false, error: 'Unauthorized: Vendor credentials cannot access Employee Procurement workspace.' };
    }
    if (roleType === 'VENDOR' && account.role !== 'VENDOR_REPRESENTATIVE') {
      return { success: false, error: 'Unauthorized: ABB Employee credentials must log in via Employee Portal.' };
    }

    if (pass.length === 0 || pass.length > 128 ||
      !Object.prototype.hasOwnProperty.call(DEMO_ACCOUNT_PASSWORDS, account.id) ||
      !verifyPassword(pass, account.passwordHash)) {
      return { success: false, error: 'Invalid email or password.' };
    }

    account.lastLoginAt = new Date().toISOString();
    const user = this.getUserById(account.id);
    if (!user) return { success: false, error: 'User record not linked.' };

    this.logAudit(
      'USER',
      user.id,
      'USER_LOGIN',
      user.id,
      user.name,
      user.role,
      `User ${user.name} logged into ${roleType} workspace.`
    );

    const session = this.createSession(user.id, rememberMe);
    const token = session ? session.token : `session-${user.id}-${Date.now()}`;
    this.saveToFile();
    return { success: true, user, token };
  }

  public registerUserAccount(params: {
    email: string;
    name: string;
    role: User['role'];
    department?: string;
    vendorId?: string;
  }): { success: boolean; error?: string; account?: UserAccount } {
    void params;
    return { success: false, error: 'Account registration is disabled. Only the two demo accounts are available.' };
  }

  public requestPasswordReset(email: string): { success: boolean; message: string; resetToken?: string } {
    const account = this.userAccounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
    if (!account) {
      // Security best practice: don't reveal email non-existence to prevent harvesting
      return { success: true, message: 'If an authorized account exists, a secure password reset link has been dispatched.' };
    }

    const resetToken = `rst-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    account.resetToken = resetToken;
    this.saveToFile();
    return {
      success: true,
      message: 'Password reset token generated. Enter your new password below.',
      resetToken,
    };
  }

  public resetPassword(token: string, newPass: string): { success: boolean; error?: string } {
    const account = this.userAccounts.find((a) => a.resetToken === token);
    if (!account) {
      return { success: false, error: 'Invalid or expired password reset token.' };
    }
    account.passwordHash = hashPassword(newPass);
    account.resetToken = undefined;
    this.saveToFile();
    return { success: true };
  }

  // --- Session Management ---
  public getSessionByToken(token: string): AuthSession | undefined {
    const session = this.sessions.get(token);
    if (!session) return undefined;
    if (new Date(session.expiresAt).getTime() <= Date.now()) {
      this.sessions.delete(token);
      return undefined;
    }
    return session;
  }

  public createSession(userId: string, rememberMe = false): AuthSession | undefined {
    const user = this.getUserById(userId);
    if (!user) return undefined;
    const token = randomBytes(32).toString('hex');
    const session: AuthSession = {
      token,
      userId: user.id,
      user,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + (rememberMe ? 30 : 1) * 24 * 3600 * 1000).toISOString(),
      rememberMe,
    };
    this.sessions.set(token, session);
    return session;
  }

  public revokeSession(token: string): boolean {
    return this.sessions.delete(token);
  }

  // --- Procurement Action Items (My Actions Workspace) ---
  public getActionItems(filters?: {
    category?: string;
    priority?: string;
    status?: string;
    vendorId?: string;
  }): ProcurementActionItem[] {
    return this.actionItems.filter((act) => {
      if (filters?.category && filters.category !== 'ALL' && act.category !== filters.category) return false;
      if (filters?.priority && filters.priority !== 'ALL' && act.priority !== filters.priority) return false;
      if (filters?.status && filters.status !== 'ALL' && act.status !== filters.status) return false;
      if (filters?.vendorId && act.vendorId !== filters.vendorId) return false;
      return true;
    });
  }

  public getProcurementActionItems(filters?: {
    category?: string;
    priority?: string;
    status?: string;
    vendorId?: string;
  }): ProcurementActionItem[] {
    return this.getActionItems(filters);
  }

  public performProcurementAction(params: {
    actionId: string;
    actionType: 'ACKNOWLEDGE' | 'REQUEST_PROOF' | 'REQUEST_CLARIFICATION' | 'APPROVE' | 'REJECT' | 'ESCALATE';
    actorId: string;
    notes?: string;
    evidenceFileName?: string;
  }): { success: boolean; error?: string; actionItem?: ProcurementActionItem } {
    const actor = this.getUserById(params.actorId);
    if (!actor) return { success: false, error: 'User not found.' };

    const item = this.actionItems.find((a) => a.id === params.actionId);
    if (!item) return { success: false, error: 'Action item not found.' };

    const entry = {
      id: `ah-${Date.now()}`,
      actionTaken: params.actionType,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      timestamp: new Date().toISOString(),
      notes: params.notes,
    };

    item.history.push(entry);

    if (params.actionType === 'ACKNOWLEDGE') {
      item.status = 'ACKNOWLEDGED';
    } else if (params.actionType === 'REQUEST_PROOF' || params.actionType === 'REQUEST_CLARIFICATION') {
      item.status = 'IN_PROGRESS';
    } else if (params.actionType === 'APPROVE') {
      item.status = 'RESOLVED';
    } else if (params.actionType === 'REJECT') {
      item.status = 'RESOLVED';
    } else if (params.actionType === 'ESCALATE') {
      item.status = 'ESCALATED';
      item.priority = 'CRITICAL';
    }

    this.logAudit(
      'WORKFLOW',
      item.id,
      `ACTION_${params.actionType}`,
      actor.id,
      actor.name,
      actor.role,
      `Procurement action "${item.title}" executed: ${params.actionType}. Notes: ${params.notes || 'None'}`
    );

    this.saveToFile();
    return { success: true, actionItem: item };
  }

  // --- General Vendor Communication Threads ---
  public getGeneralThreads(vendorId?: string): GeneralConversationThread[] {
    if (vendorId) {
      return this.generalThreads.filter((t) => t.vendorId === vendorId);
    }
    return [...this.generalThreads];
  }

  public sendGeneralMessage(params: {
    threadId: string;
    senderId: string;
    message: string;
    attachments?: string[];
  }): { success: boolean; error?: string; message?: GeneralConversationMessage } {
    const sender = this.getUserById(params.senderId);
    if (!sender) return { success: false, error: 'Sender not found.' };

    const thread = this.generalThreads.find((t) => t.id === params.threadId);
    if (!thread) return { success: false, error: 'Conversation thread not found.' };

    const msg: GeneralConversationMessage = {
      id: `gmsg-${Date.now()}`,
      threadId: thread.id,
      senderId: sender.id,
      senderName: sender.name,
      senderRole: sender.role,
      message: params.message.trim(),
      timestamp: new Date().toISOString(),
      attachments: params.attachments,
    };

    thread.messages.push(msg);
    thread.lastMessageAt = msg.timestamp;
    this.saveToFile();
    return { success: true, message: msg };
  }

  // --- In-App Notifications ---
  public getNotifications(userId?: string): AppNotification[] {
    return [...this.notifications].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  public markNotificationAsRead(id: string): boolean {
    const notif = this.notifications.find((n) => n.id === id);
    if (notif) {
      notif.isRead = true;
      this.saveToFile();
      return true;
    }
    return false;
  }

  // --- Operational Settings ---
  public getOperationalSettings(): OperationalSettings {
    return { ...this.operationalSettings };
  }

  public updateOperationalSettings(
    settings: Partial<OperationalSettings>,
    actorId: string
  ): { success: boolean; settings: OperationalSettings } {
    const actor = this.getUserById(actorId);
    this.operationalSettings = {
      ...this.operationalSettings,
      ...settings,
      lastModifiedBy: actor ? actor.name : 'ABB Operations Admin',
      lastModifiedAt: new Date().toISOString(),
    };

    this.logAudit(
      'SETTINGS',
      'system-operational-settings',
      'SETTINGS_UPDATED',
      actorId,
      actor ? actor.name : 'Admin',
      'ABB_OPERATIONS',
      'Updated procurement thresholds, reminder schedules, and OTIF rules.'
    );

    this.saveToFile();
    return { success: true, settings: this.operationalSettings };
  }

  // --- Cryptographic Evidence Metadata ---
  public getEvidenceMetadata(filters?: {
    entityType?: EvidenceEntityType;
    entityId?: string;
    materialLineId?: string;
    poNumber?: string;
    verificationStatus?: EvidenceVerificationStatus;
    vendorId?: string;
  }): EvidenceMetadata[] {
    let records = [...this.evidenceMetadata];

    if (filters?.vendorId) {
      const vendorLineIds = new Set(this.materialLines.filter((l) => l.vendorId === filters.vendorId).map((l) => l.id));
      records = records.filter((ev) => !ev.materialLineId || vendorLineIds.has(ev.materialLineId));
    }
    if (filters?.entityType) {
      records = records.filter((ev) => ev.entityType === filters.entityType);
    }
    if (filters?.entityId) {
      records = records.filter((ev) => ev.entityId === filters.entityId);
    }
    if (filters?.materialLineId) {
      records = records.filter((ev) => ev.materialLineId === filters.materialLineId);
    }
    if (filters?.poNumber) {
      records = records.filter((ev) => ev.poNumber?.toUpperCase() === filters.poNumber!.toUpperCase());
    }
    if (filters?.verificationStatus) {
      records = records.filter((ev) => ev.verificationStatus === filters.verificationStatus);
    }

    return records.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
  }

  public getEvidenceMetadataById(id: string): EvidenceMetadata | undefined {
    return this.evidenceMetadata.find((ev) => ev.id === id);
  }

  public recordEvidenceMetadata(params: {
    entityType: EvidenceEntityType;
    entityId: string;
    materialLineId?: string;
    poNumber?: string;
    fileName: string;
    fileSizeBytes: number;
    mimeType: string;
    sha256Hash: string;
    notes?: string;
    storageUri?: string;
    actorId: string;
  }): { success: boolean; error?: string; evidence?: EvidenceMetadata } {
    const actor = this.getUserById(params.actorId);
    if (!actor) return { success: false, error: 'Actor user not found.' };

    if (actor.role === 'VENDOR_REPRESENTATIVE' && params.materialLineId) {
      const line = this.materialLines.find((l) => l.id === params.materialLineId);
      if (line && line.vendorId !== actor.vendorId) {
        return { success: false, error: 'Forbidden: Cannot upload evidence for materials of another vendor.' };
      }
    }

    const isVerifiedByUploader = actor.role === 'ABB_QUALITY';

    const evidence: EvidenceMetadata = {
      id: `ev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      entityType: params.entityType,
      entityId: params.entityId,
      materialLineId: params.materialLineId,
      poNumber: params.poNumber,
      fileName: params.fileName.trim(),
      fileSizeBytes: params.fileSizeBytes,
      mimeType: params.mimeType,
      sha256Hash: params.sha256Hash.trim(),
      uploadedByUserId: actor.id,
      uploadedByName: actor.name,
      uploadedByRole: actor.role,
      uploadedAt: new Date().toISOString(),
      verificationStatus: isVerifiedByUploader ? 'VERIFIED' : 'PENDING_REVIEW',
      verifiedByUserId: isVerifiedByUploader ? actor.id : undefined,
      verifiedAt: isVerifiedByUploader ? new Date().toISOString() : undefined,
      storageUri: params.storageUri || `vault://compliance/evidence/${params.fileName.trim()}`,
      notes: params.notes,
    };

    this.evidenceMetadata.push(evidence);

    this.logAudit(
      'WORKFLOW',
      evidence.id,
      'EVIDENCE_RECORDED',
      actor.id,
      actor.name,
      actor.role,
      `Recorded evidence file "${evidence.fileName}" (${evidence.fileSizeBytes} bytes, SHA-256: ${evidence.sha256Hash.slice(0, 10)}...). Verification status: ${evidence.verificationStatus}.`
    );

    this.saveToFile();
    return { success: true, evidence };
  }

  public verifyEvidenceMetadata(
    id: string,
    actorId: string,
    status: EvidenceVerificationStatus,
    notes?: string
  ): { success: boolean; error?: string; evidence?: EvidenceMetadata } {
    const actor = this.getUserById(actorId);
    if (!actor) return { success: false, error: 'Actor user not found.' };

    if (actor.role === 'VENDOR_REPRESENTATIVE') {
      return { success: false, error: 'Forbidden: Vendors cannot verify compliance evidence.' };
    }

    const evidence = this.evidenceMetadata.find((ev) => ev.id === id);
    if (!evidence) return { success: false, error: 'Evidence metadata record not found.' };

    evidence.verificationStatus = status;
    evidence.verifiedByUserId = actor.id;
    evidence.verifiedAt = new Date().toISOString();
    if (notes) {
      evidence.notes = evidence.notes ? `${evidence.notes} | Verification: ${notes}` : notes;
    }

    this.logAudit(
      'WORKFLOW',
      evidence.id,
      'EVIDENCE_VERIFIED',
      actor.id,
      actor.name,
      actor.role,
      `Evidence file "${evidence.fileName}" marked ${status} by ${actor.name} (${actor.role}).`
    );

    this.saveToFile();
    return { success: true, evidence };
  }

  // --- Historical Lead Time Samples ---
  public getLeadTimeSamples(filters?: { vendorId?: string; materialNumber?: string }): LeadTimeSample[] {
    let samples = [...this.leadTimeSamples];
    if (filters?.vendorId) {
      samples = samples.filter((s) => s.vendorId === filters.vendorId);
    }
    if (filters?.materialNumber) {
      samples = samples.filter((s) => s.materialNumber === filters.materialNumber);
    }
    return samples.sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());
  }

  public recordLeadTimeSample(sample: Omit<LeadTimeSample, 'id' | 'recordedAt'>): LeadTimeSample {
    const record: LeadTimeSample = {
      ...sample,
      id: `lts-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      recordedAt: new Date().toISOString(),
    };
    this.leadTimeSamples.push(record);
    this.saveToFile();
    return record;
  }

  // --- Vendor Performance & Lead Time Reports ---
  public getVendorOtifReports(): VendorOtifRecord[] {
    return this.vendors.map((v) =>
      calculateVendorOtif(v.id, v.name, this.materialLines, this.operationalSettings)
    );
  }

  public getComponentLeadTimesReport(): ComponentLeadTimeRecord[] {
    return calculateComponentLeadTimes(this.materialLines, this.deliveryTransactions);
  }


  // --- Universal Search Engine ---
  public universalSearch(
    query: string,
    vendorId?: string
  ): {
    purchaseOrders: { id: string; poNumber: string; buyerName: string; totalAmount: number; currency: string }[];
    vendors: { id: string; name: string; code: string; location: string }[];
    materials: { id: string; materialNumber: string; productShortName: string; poNumber: string; vendorName: string }[];
    concerns: { id: string; title: string; poNumber: string; severity: string; status: string }[];
  } {
    const q = query.trim().toLowerCase();
    if (!q) {
      return { purchaseOrders: [], vendors: [], materials: [], concerns: [] };
    }

    const matchedPos = this.purchaseOrders
      .filter((po) => po.poNumber.toLowerCase().includes(q) || po.buyerName.toLowerCase().includes(q))
      .slice(0, 5)
      .map((p) => ({
        id: p.id,
        poNumber: p.poNumber,
        buyerName: p.buyerName,
        totalAmount: p.totalAmount,
        currency: p.currency,
      }));

    const matchedVendors = (vendorId ? this.vendors.filter((v) => v.id === vendorId) : this.vendors)
      .filter((v) => v.name.toLowerCase().includes(q) || v.code.toLowerCase().includes(q) || v.location.toLowerCase().includes(q))
      .slice(0, 5)
      .map((v) => ({ id: v.id, name: v.name, code: v.code, location: v.location }));

    const matchedMaterials = this.materialLines
      .filter((m) => {
        if (vendorId && m.vendorId !== vendorId) return false;
        return (
          m.materialNumber.toLowerCase().includes(q) ||
          m.productShortName.toLowerCase().includes(q) ||
          m.poNumber.toLowerCase().includes(q)
        );
      })
      .slice(0, 6)
      .map((m) => ({
        id: m.id,
        materialNumber: m.materialNumber,
        productShortName: m.productShortName,
        poNumber: m.poNumber,
        vendorName: m.vendorName,
      }));

    const matchedConcerns = this.concerns
      .filter((c) => {
        if (vendorId && c.vendorId !== vendorId) return false;
        const poMatch = c.poNumber ? c.poNumber.toLowerCase().includes(q) : false;
        return c.title.toLowerCase().includes(q) || poMatch;
      })
      .slice(0, 5)
      .map((c) => ({ id: c.id, title: c.title, poNumber: c.poNumber || 'N/A', severity: c.severity, status: c.status }));

    return {
      purchaseOrders: matchedPos,
      vendors: matchedVendors,
      materials: matchedMaterials,
      concerns: matchedConcerns,
    };
  }

  // --- Grounded Procurement Chatbot Engine ---
  public queryProcurementBot(
    question: string,
    vendorId?: string
  ): { reply: string; sourceReferences: string[] } {
    const q = question.toLowerCase();

    // Query 1: Delays
    if (q.includes('delay') || q.includes('late') || q.includes('behind')) {
      const delayed = this.materialLines.filter((l) => {
        if (vendorId && l.vendorId !== vendorId) return false;
        return l.hasOpenConcern || l.sourceRemainingQuantity > 0;
      });
      const linesText = delayed.map((d) => `• ${d.productShortName} (${d.poNumber}, Item ${d.itemNumber}) - Remaining: ${d.sourceRemainingQuantity} units assigned to ${d.vendorName}`).join('\n');
      return {
        reply: `There are currently ${delayed.length} material lines facing schedule variance or active concerns:\n\n${linesText || 'No delayed lines found.'}`,
        sourceReferences: delayed.map((d) => d.poNumber),
      };
    }

    // Query 2: Specific PO lookup (e.g. PO-1001, PO-1045)
    const poMatch = q.match(/po-\d+/i);
    if (poMatch) {
      const poNum = poMatch[0].toUpperCase();
      const po = this.purchaseOrders.find((p) => p.poNumber === poNum);
      if (po) {
        const poLines = this.materialLines.filter((l) => l.poNumber === poNum);
        const delivered = poLines.reduce((acc, l) => acc + l.confirmedDeliveredQuantity, 0);
        const total = poLines.reduce((acc, l) => acc + l.orderedQuantity, 0);
        const pct = total > 0 ? Math.round((delivered / total) * 100) : 0;
        return {
          reply: `Purchase Order ${po.poNumber} Status: ${po.status}. Total Value: ${po.currency} ${po.totalAmount.toLocaleString()}, Authorized Buyer: ${po.buyerName}. Contains ${poLines.length} material lines with ${pct}% cumulative fulfillment (${delivered}/${total} units delivered).`,
          sourceReferences: [po.poNumber],
        };
      }
    }

    // Query 3: Vendor performance or OTIF
    if (q.includes('otif') || q.includes('performance') || q.includes('rating')) {
      const reports = this.getVendorOtifReports();
      const reportText = reports.map((r) => `• ${r.vendorName}: OTIF ${r.otifPercentage}%, Rating ${r.rating}/5.0 (Active Delays: ${r.activeDelaysCount})`).join('\n');
      return {
        reply: `Vendor OTIF Performance Summary:\n\n${reportText}`,
        sourceReferences: ['SAP S/4HANA Master Performance Records'],
      };
    }

    // Default grounded overview
    const totalLines = this.materialLines.length;
    const totalPos = this.purchaseOrders.length;
    return {
      reply: `I can assist with real-time PO lookups, delay tracking, vendor OTIF calculations, and quality milestones. Currently tracking ${totalPos} Purchase Orders and ${totalLines} material lines under SAP S/4HANA governance. Ask me about a specific PO (e.g., "What is the status of PO-1001?"), delays, or vendor performance.`,
      sourceReferences: ['SAP S/4HANA Connected Database'],
    };
  }
}

// Global Singleton for in-memory persistence in development server
const globalForStore = globalThis as unknown as { mockDataStore?: MockDataStore };
export const dataStore = globalForStore.mockDataStore || new MockDataStore();
if (process.env.NODE_ENV !== 'production') {
  globalForStore.mockDataStore = dataStore;
}
