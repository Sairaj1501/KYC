/**
 * Comprehensive Relational Data Model, Authorization & Persistence Tests
 * Industrial Vendor & Material Journey Management System
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import { NextRequest } from 'next/server';
import {
  dataStore,
  CURRENT_SCHEMA_VERSION,
  RelationalStoreSnapshot,
} from '@/data/mockStore';
import {
  DEMO_AUTH_DISCLAIMER,
  DATA_SYNTHESIS_DISCLAIMER,
  VendorLineAssignment,
  EvidenceMetadata,
  LeadTimeSample,
} from '@/domain/types';
import {
  getAuthorizedActor,
  requireRole,
  enforceVendorScoping,
  DISCLAIMER_HEADERS,
} from '@/lib/authGuard';
import { GET as getMaterialLines } from '@/app/api/material-lines/route';
import { GET as getMaterialLineDetail } from '@/app/api/material-lines/[id]/route';
import { POST as reassignMaterialLine } from '@/app/api/material-lines/[id]/reassign/route';
import { POST as recordDelivery } from '@/app/api/material-lines/[id]/deliveries/route';
import { POST as advanceWorkflow } from '@/app/api/material-lines/[id]/workflow/route';
import { POST as recordConcernDecision } from '@/app/api/concerns/[id]/decisions/route';
import { GET as getPurchaseOrders } from '@/app/api/purchase-orders/route';
import { GET as getEvidence } from '@/app/api/evidence/route';
import { POST as verifyEvidence } from '@/app/api/evidence/[id]/verify/route';

const TEST_DATA_DIR = path.join(process.cwd(), '.data');
const TEST_STORE_FILE = path.join(TEST_DATA_DIR, 'test_relational_store.json');

describe('Relational Data Model & Multi-PO Cardinality', () => {
  beforeEach(() => {
    dataStore.setPersistenceFilePath(TEST_STORE_FILE);
    dataStore.reset();
  });

  afterEach(() => {
    if (fs.existsSync(TEST_STORE_FILE)) {
      try { fs.unlinkSync(TEST_STORE_FILE); } catch {}
    }
  });

  it('verifies all 18 domain entities are tracked with relational integrity in the repository', () => {
    // 1. Users & Roles
    const users = dataStore.getUsers();
    expect(users.length).toBeGreaterThanOrEqual(4);
    expect(users.some((u) => u.role === 'ABB_OPERATIONS')).toBe(true);
    expect(users.some((u) => u.role === 'ABB_QUALITY')).toBe(true);
    expect(users.some((u) => u.role === 'VENDOR_REPRESENTATIVE')).toBe(true);

    // 2. Vendors
    const vendors = dataStore.getVendors();
    expect(vendors.length).toBeGreaterThanOrEqual(4);

    // 3. Purchase Orders
    const pos = dataStore.getPurchaseOrders();
    expect(pos.length).toBeGreaterThanOrEqual(3);

    // 4. Material Lines
    const lines = dataStore.getMaterialLines();
    expect(lines.length).toBeGreaterThanOrEqual(6);

    // 5. Vendor Line Assignments
    const assignments = dataStore.getVendorLineAssignments();
    expect(assignments.length).toBeGreaterThanOrEqual(6);
    expect(assignments.every((a) => a.id && a.materialLineId && a.vendorId && a.status === 'ACTIVE')).toBe(true);

    // 6. Workflow Instances
    const wf = dataStore.getWorkflowInstance('line-xyz-prod-a');
    expect(wf).toBeDefined();
    expect(wf?.currentStageCode).toBeDefined();

    // 7. Delivery Transactions
    const deliveries = dataStore.getDeliveryTransactions();
    expect(deliveries.length).toBeGreaterThanOrEqual(3);

    // 8. Concerns & 9. Approvals (Decisions)
    const concerns = dataStore.getConcerns();
    expect(concerns.length).toBeGreaterThanOrEqual(2);
    expect(concerns.some((c) => c.decisions.length > 0)).toBe(true);

    // 10. Cryptographic Evidence Metadata
    const evidence = dataStore.getEvidenceMetadata();
    expect(evidence.length).toBeGreaterThanOrEqual(3);
    expect(evidence.every((e) => e.sha256Hash && e.mimeType && e.fileName)).toBe(true);

    // 11. Conversations (Chat Messages & General Threads)
    const chat = dataStore.getChatMessages('line-xyz-prod-a');
    expect(chat.length).toBeGreaterThanOrEqual(1);
    const threads = dataStore.getGeneralThreads();
    expect(threads.length).toBeGreaterThanOrEqual(1);

    // 12. In-App Notifications
    const notifs = dataStore.getNotifications();
    expect(notifs.length).toBeGreaterThanOrEqual(3);

    // 13. OTIF Performance Scorecards
    const otifReports = dataStore.getVendorOtifReports();
    expect(otifReports.length).toBeGreaterThanOrEqual(vendors.length);
    expect(otifReports.every((r) => typeof r.otifPercentage === 'number')).toBe(true);

    // 14. Lead-Time History & Samples
    const leadTimes = dataStore.getComponentLeadTimesReport();
    expect(leadTimes.length).toBeGreaterThanOrEqual(1);
    const samples = dataStore.getLeadTimeSamples();
    expect(samples.length).toBeGreaterThanOrEqual(3);

    // 15. Operational Settings
    const settings = dataStore.getOperationalSettings();
    expect(settings.delayWarningThresholdDays).toBeGreaterThan(0);

    // 16. Audit Events
    const audits = dataStore.getAuditEvents();
    expect(audits.length).toBeGreaterThanOrEqual(3);

    // 17. User Accounts & Sessions
    const session = dataStore.getSessionByToken('token-user-abb-ops');
    expect(session).toBeDefined();
    expect(session?.user.role).toBe('ABB_OPERATIONS');

    // 18. Procurement Action Items
    const actions = dataStore.getActionItems();
    expect(actions.length).toBeGreaterThanOrEqual(3);
  });

  it('guarantees that a single vendor can own material lines across multiple distinct POs without conflation', () => {
    // Vendor XYZ must own lines in PO-1001, PO-1045, and PO-1102
    const vendorXyzLines = dataStore.getMaterialLinesByVendor('vendor-xyz');
    expect(vendorXyzLines.length).toBeGreaterThanOrEqual(3);

    const poNumbersForVendor = new Set(vendorXyzLines.map((l) => l.poNumber));
    expect(poNumbersForVendor.has('PO-1001')).toBe(true);
    expect(poNumbersForVendor.has('PO-1045')).toBe(true);
    expect(poNumbersForVendor.has('PO-1102')).toBe(true);

    // Selecting a vendor displays all their lines across all POs while preserving each line's exact PO reference
    const lineInPo1001 = vendorXyzLines.find((l) => l.poNumber === 'PO-1001');
    const lineInPo1045 = vendorXyzLines.find((l) => l.poNumber === 'PO-1045');

    expect(lineInPo1001?.poId).toBe('po-1001');
    expect(lineInPo1045?.poId).toBe('po-1045');
    expect(lineInPo1001?.poId).not.toEqual(lineInPo1045?.poId);
  });

  it('guarantees that a single PO can contain lines assigned to different vendors', () => {
    // PO-1001 contains line-xyz-prod-a (vendor-xyz) and line-sie-pow-1 (vendor-siemens)
    const linesInPo1001 = dataStore.getMaterialLines({ poNumber: 'PO-1001' });
    expect(linesInPo1001.length).toBeGreaterThanOrEqual(2);

    const assignedVendors = new Set(linesInPo1001.map((l) => l.vendorId));
    expect(assignedVendors.has('vendor-xyz')).toBe(true);
    expect(assignedVendors.has('vendor-siemens')).toBe(true);
  });

  it('tracks vendor reassignment history, supersedes previous assignment, and creates new active assignment', () => {
    const lineId = 'line-xyz-prod-a';
    const initialLine = dataStore.getMaterialLineById(lineId)!;
    expect(initialLine.vendorId).toBe('vendor-xyz');

    const reassignment = dataStore.reassignMaterialLineVendor(
      lineId,
      'vendor-schneider',
      'user-abb-ops',
      'Emergency capacity reallocation'
    );

    expect(reassignment.success).toBe(true);
    expect(reassignment.line?.vendorId).toBe('vendor-schneider');
    expect(reassignment.line?.vendorName).toContain('Schneider');

    // Verify assignment records in store
    const lineAssignments = dataStore.getVendorLineAssignments({ materialLineId: lineId });
    expect(lineAssignments.length).toBeGreaterThanOrEqual(2);

    const activeAssign = lineAssignments.find((a) => a.status === 'ACTIVE');
    const supersededAssign = lineAssignments.find((a) => a.status === 'SUPERSEDED');

    expect(activeAssign).toBeDefined();
    expect(activeAssign?.vendorId).toBe('vendor-schneider');
    expect(activeAssign?.previousVendorId).toBe('vendor-xyz');
    expect(activeAssign?.reassignmentReason).toBe('Emergency capacity reallocation');

    expect(supersededAssign).toBeDefined();
    expect(supersededAssign?.vendorId).toBe('vendor-xyz');
  });
});

describe('Persistent Relational Store & Safe Schema Migrations', () => {
  const customStoreFile = path.join(TEST_DATA_DIR, 'custom_migration_test.json');

  beforeEach(() => {
    if (fs.existsSync(customStoreFile)) {
      try { fs.unlinkSync(customStoreFile); } catch {}
    }
  });

  afterEach(() => {
    if (fs.existsSync(customStoreFile)) {
      try { fs.unlinkSync(customStoreFile); } catch {}
    }
  });

  it('performs atomic snapshot persistence to disk with disclaimers', () => {
    dataStore.setPersistenceFilePath(customStoreFile);
    dataStore.reset();

    const saved = dataStore.saveToFile();
    expect(saved).toBe(true);
    expect(fs.existsSync(customStoreFile)).toBe(true);

    const content = fs.readFileSync(customStoreFile, 'utf-8');
    const snapshot: RelationalStoreSnapshot = JSON.parse(content);

    expect(snapshot.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(snapshot.authDisclaimer).toContain('DEMO EVALUATION PROTOTYPE');
    expect(snapshot.dataDisclaimer).toContain('anonymized synthetic demonstration');
    expect(snapshot.materialLines.length).toBeGreaterThan(0);
    expect(snapshot.vendorLineAssignments.length).toBeGreaterThan(0);
    expect(snapshot.evidenceMetadata.length).toBeGreaterThan(0);
    expect(snapshot.leadTimeSamples.length).toBeGreaterThan(0);
  });

  it('safely migrates a legacy V1 snapshot lacking explicit assignments and evidence metadata up to V2', () => {
    // Synthesize legacy V1 snapshot missing vendorLineAssignments, evidenceMetadata, leadTimeSamples
    const legacyV1Data = {
      schemaVersion: 1,
      materialLines: [
        {
          id: 'line-legacy-01',
          poId: 'po-1001',
          poNumber: 'PO-1001',
          vendorId: 'vendor-xyz',
          vendorName: 'Vendor XYZ Industrial Components GmbH',
          itemNumber: '00010',
          materialNumber: '3HAC-LEGACY-01',
          productShortName: 'Legacy Unit',
          documentDate: '2026-01-01',
          orderedQuantity: 10,
          sourceRemainingQuantity: 10,
          confirmedDeliveredQuantity: 0,
          uom: 'EA',
          targetDeliveryDate: '2026-03-01',
          status: 'IN_PROGRESS',
          workflowInstanceId: 'wf-legacy-01',
          currentMilestone: 'Order Acknowledged',
          hasOpenConcern: false,
          createdAt: '2026-01-01T00:00:00Z',
          updatedAt: '2026-01-01T00:00:00Z',
        },
      ],
      auditEvents: [],
    };

    fs.writeFileSync(customStoreFile, JSON.stringify(legacyV1Data, null, 2), 'utf-8');

    dataStore.setPersistenceFilePath(customStoreFile);
    const loaded = dataStore.loadFromFile();
    expect(loaded).toBe(true);

    // Verify safe migration to V2
    const assignments = dataStore.getVendorLineAssignments({ materialLineId: 'line-legacy-01' });
    expect(assignments.length).toBe(1);
    expect(assignments[0].vendorId).toBe('vendor-xyz');
    expect(assignments[0].status).toBe('ACTIVE');

    const evidence = dataStore.getEvidenceMetadata();
    expect(evidence.length).toBeGreaterThan(0);

    const leadSamples = dataStore.getLeadTimeSamples();
    expect(leadSamples.length).toBeGreaterThan(0);

    // Verify migration audit event recorded
    const audits = dataStore.getAuditEvents();
    expect(audits.some((a) => a.action === 'SCHEMA_MIGRATION_V1_TO_V2')).toBe(true);
  });
});

describe('Backend Authorization & Multi-Vendor Role Scoping', () => {
  beforeEach(() => {
    dataStore.setPersistenceDisabled(true);
    dataStore.reset();
  });

  it('correctly resolves actor from Bearer Token session lookup', () => {
    const req = new NextRequest('http://localhost:3000/api/material-lines', {
      headers: {
        authorization: 'Bearer token-user-xyz-rep',
      },
    });

    const auth = getAuthorizedActor(req);
    expect(auth.user.id).toBe('user-xyz-rep');
    expect(auth.role).toBe('VENDOR_REPRESENTATIVE');
    expect(auth.isVendor).toBe(true);
    expect(auth.vendorId).toBe('vendor-xyz');
  });

  it('correctly resolves actor from x-actor-id header and defaults to Elena Rostova (ABB Operations) when unauthenticated', () => {
    const unauthenticatedReq = new NextRequest('http://localhost:3000/api/material-lines');
    const defaultAuth = getAuthorizedActor(unauthenticatedReq);
    expect(defaultAuth.user.id).toBe('user-abb-ops');
    expect(defaultAuth.isAbbStaff).toBe(true);

    const qualityReq = new NextRequest('http://localhost:3000/api/material-lines', {
      headers: { 'x-actor-id': 'user-abb-quality' },
    });
    const qualityAuth = getAuthorizedActor(qualityReq);
    expect(qualityAuth.user.id).toBe('user-abb-quality');
    expect(qualityAuth.role).toBe('ABB_QUALITY');
  });

  it('enforces vendor isolation on material lines GET endpoint (rejects request for other vendor with 403)', async () => {
    // Marcus Weber (Vendor XYZ) attempts to request lines for Siemens
    const req = new NextRequest('http://localhost:3000/api/material-lines?vendorId=vendor-siemens', {
      headers: {
        authorization: 'Bearer token-user-xyz-rep',
      },
    });

    const res = await getMaterialLines(req);
    expect(res.status).toBe(403);

    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.error).toContain('Forbidden');
    expect(res.headers.get('x-prototype-auth-disclaimer')).toBe(DEMO_AUTH_DISCLAIMER);
  });

  it('automatically forces authorized vendor ID when a vendor queries lines without vendorId param', async () => {
    // Marcus Weber (Vendor XYZ) queries without vendorId param
    const req = new NextRequest('http://localhost:3000/api/material-lines', {
      headers: {
        authorization: 'Bearer token-user-xyz-rep',
      },
    });

    const res = await getMaterialLines(req);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.length).toBeGreaterThan(0);
    // All returned lines must belong strictly to vendor-xyz
    expect(body.data.every((line: any) => line.vendorId === 'vendor-xyz')).toBe(true);
  });

  it('blocks a vendor from accessing details of a material line assigned to another vendor (403 Forbidden)', async () => {
    // line-sie-pow-1 belongs to vendor-siemens. Marcus Weber (vendor-xyz) attempts to access it.
    const req = new NextRequest('http://localhost:3000/api/material-lines/line-sie-pow-1', {
      headers: {
        authorization: 'Bearer token-user-xyz-rep',
      },
    });

    const res = await getMaterialLineDetail(req, { params: { id: 'line-sie-pow-1' } });
    expect(res.status).toBe(403);

    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.error).toContain('Forbidden');
  });

  it('blocks a vendor from recording deliveries on another vendors material lines (403 Forbidden)', async () => {
    const req = new NextRequest('http://localhost:3000/api/material-lines/line-sie-pow-1/deliveries', {
      method: 'POST',
      headers: {
        authorization: 'Bearer token-user-xyz-rep',
      },
      body: JSON.stringify({
        deliveredQuantity: 5,
        deliveryNoteNumber: 'DN-FORBIDDEN-01',
      }),
    });

    const res = await recordDelivery(req, { params: { id: 'line-sie-pow-1' } });
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.success).toBe(false);
  });

  it('blocks vendor representatives from self-approving ABB-gated quality milestones (403 Forbidden)', async () => {
    // Marcus Weber tries to approve Quality Verification (FAT) on his own line
    const req = new NextRequest('http://localhost:3000/api/material-lines/line-xyz-prod-a/workflow', {
      method: 'POST',
      headers: {
        authorization: 'Bearer token-user-xyz-rep',
      },
      body: JSON.stringify({
        targetStageCode: 'QUALITY_VERIFICATION',
        targetStatus: 'COMPLETED',
        notes: 'Self-sign-off attempt',
      }),
    });

    const res = await advanceWorkflow(req, { params: { id: 'line-xyz-prod-a' } });
    expect(res.status).toBe(403);

    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.error).toContain('authoritative ABB sign-off');
  });

  it('blocks vendor representatives from executing approval decisions on concerns (403 Forbidden)', async () => {
    const req = new NextRequest('http://localhost:3000/api/concerns/concern-xyz-a-01/decisions', {
      method: 'POST',
      headers: {
        authorization: 'Bearer token-user-xyz-rep',
      },
      body: JSON.stringify({
        decision: 'ACCEPT_DELAY',
        reason: 'Vendor self-accepting their own schedule delay',
      }),
    });

    const res = await recordConcernDecision(req, { params: { id: 'concern-xyz-a-01' } });
    expect(res.status).toBe(403);

    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.error).toContain('Forbidden');
  });

  it('blocks vendor representatives from reassigning vendors on material lines (403 Forbidden)', async () => {
    const req = new NextRequest('http://localhost:3000/api/material-lines/line-xyz-prod-a/reassign', {
      method: 'POST',
      headers: {
        authorization: 'Bearer token-user-xyz-rep',
      },
      body: JSON.stringify({
        targetVendorId: 'vendor-siemens',
      }),
    });

    const res = await reassignMaterialLine(req, { params: { id: 'line-xyz-prod-a' } });
    expect(res.status).toBe(403);
  });

  it('filters purchase orders for vendors to only include lines and POs assigned to that vendor', async () => {
    // Vendor XYZ requests purchase orders
    const req = new NextRequest('http://localhost:3000/api/purchase-orders', {
      headers: {
        authorization: 'Bearer token-user-xyz-rep',
      },
    });

    const res = await getPurchaseOrders(req);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);

    // Every PO returned must only contain lines assigned to vendor-xyz
    for (const po of body.data) {
      expect(po.lines.length).toBeGreaterThan(0);
      expect(po.lines.every((l: any) => l.vendorId === 'vendor-xyz')).toBe(true);
    }
  });

  it('allows ABB Quality to verify evidence and forbids vendors from verifying evidence', async () => {
    const evidenceList = dataStore.getEvidenceMetadata();
    const targetEvidence = evidenceList[0];

    // Vendor attempt -> 403 Forbidden
    const vendorReq = new NextRequest(`http://localhost:3000/api/evidence/${targetEvidence.id}/verify`, {
      method: 'POST',
      headers: {
        authorization: 'Bearer token-user-xyz-rep',
      },
      body: JSON.stringify({
        status: 'VERIFIED',
        notes: 'Vendor attempting self verification',
      }),
    });
    const vendorRes = await verifyEvidence(vendorReq, { params: { id: targetEvidence.id } });
    expect(vendorRes.status).toBe(403);

    // ABB Quality attempt -> 200 Success
    const abbQualityReq = new NextRequest(`http://localhost:3000/api/evidence/${targetEvidence.id}/verify`, {
      method: 'POST',
      headers: {
        authorization: 'Bearer token-user-abb-quality',
      },
      body: JSON.stringify({
        status: 'VERIFIED',
        notes: 'Quality engineering inspection verified with calibrated laboratory instruments.',
      }),
    });
    const abbRes = await verifyEvidence(abbQualityReq, { params: { id: targetEvidence.id } });
    expect(abbRes.status).toBe(200);

    const updated = dataStore.getEvidenceMetadataById(targetEvidence.id);
    expect(updated?.verificationStatus).toBe('VERIFIED');
    expect(updated?.verifiedByUserId).toBe('user-abb-quality');
  });
});
