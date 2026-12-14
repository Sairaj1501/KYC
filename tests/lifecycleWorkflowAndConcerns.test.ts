/**
 * End-to-End Material Line Lifecycle Workflow, 5-Quantity Accounting,
 * Concurrency Protections, and Concerns Management Tests
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import {
  STANDARD_WORKFLOW_STAGES,
  validateStageTransition,
  deriveNextAction,
  computeWorkflowProgress,
} from '@/domain/workflowEngine';
import {
  calculateLineQuantityState,
  validateDeliverySubmission,
  validateDispatchSubmission,
  checkConcurrencyConflict,
  isDuplicateDeliveryNote,
} from '@/domain/quantityEngine';
import { GET as getMaterialLineDetail } from '@/app/api/material-lines/[id]/route';
import { GET as getMaterialLines } from '@/app/api/material-lines/route';
import { POST as advanceWorkflow } from '@/app/api/material-lines/[id]/workflow/route';
import { POST as recordDelivery } from '@/app/api/material-lines/[id]/deliveries/route';
import { POST as recordDispatch } from '@/app/api/material-lines/[id]/dispatch/route';
import { GET as getConcerns, POST as createConcern } from '@/app/api/concerns/route';
import { POST as recordConcernDecision } from '@/app/api/concerns/[id]/decisions/route';

const TEST_DATA_DIR = path.join(process.cwd(), '.data');
const TEST_STORE_FILE = path.join(TEST_DATA_DIR, 'test_workflow_lifecycle_store.json');

describe('Material Line Lifecycle Workflow & 5-Quantity System', () => {
  beforeEach(() => {
    dataStore.setPersistenceFilePath(TEST_STORE_FILE);
    dataStore.reset();
  });

  afterEach(() => {
    if (fs.existsSync(TEST_STORE_FILE)) {
      try {
        fs.unlinkSync(TEST_STORE_FILE);
      } catch {}
    }
  });

  // =========================================================================
  // 1. Configurable Stages, Roles, Allowed Transitions, and Next Actions
  // =========================================================================
  describe('1. 7-Stage Workflow Engine & Configurable Lifecycle', () => {
    it('defines all 7 required stages in exact chronological order with responsible roles', () => {
      expect(STANDARD_WORKFLOW_STAGES.length).toBe(7);

      const stageCodes = STANDARD_WORKFLOW_STAGES.map((s) => s.stageCode);
      expect(stageCodes).toEqual([
        'ORDER_ACKNOWLEDGED',
        'DOCUMENTATION_REVIEW',
        'MATERIAL_PREPARATION',
        'MANUFACTURING_PROCESSING',
        'QUALITY_VERIFICATION',
        'DISPATCH_READINESS',
        'DELIVERY_CONFIRMATION',
      ]);

      // Check responsible roles
      expect(STANDARD_WORKFLOW_STAGES[0].responsibleRole).toBe('VENDOR_REPRESENTATIVE');
      expect(STANDARD_WORKFLOW_STAGES[1].responsibleRole).toBe('ABB_OPERATIONS');
      expect(STANDARD_WORKFLOW_STAGES[2].responsibleRole).toBe('VENDOR_REPRESENTATIVE');
      expect(STANDARD_WORKFLOW_STAGES[3].responsibleRole).toBe('VENDOR_REPRESENTATIVE');
      expect(STANDARD_WORKFLOW_STAGES[4].responsibleRole).toBe('ABB_QUALITY');
      expect(STANDARD_WORKFLOW_STAGES[4].isGatedApproval).toBe(true);
      expect(STANDARD_WORKFLOW_STAGES[5].responsibleRole).toBe('VENDOR_REPRESENTATIVE');
      expect(STANDARD_WORKFLOW_STAGES[6].responsibleRole).toBe('ABB_OPERATIONS');

      // Check allowedTransitions are explicitly configured
      expect(STANDARD_WORKFLOW_STAGES[0].allowedTransitions).toContain('DOCUMENTATION_REVIEW');
      expect(STANDARD_WORKFLOW_STAGES[1].allowedTransitions).toContain('MATERIAL_PREPARATION');
      expect(STANDARD_WORKFLOW_STAGES[2].allowedTransitions).toContain('MANUFACTURING_PROCESSING');
      expect(STANDARD_WORKFLOW_STAGES[3].allowedTransitions).toContain('QUALITY_VERIFICATION');
      expect(STANDARD_WORKFLOW_STAGES[4].allowedTransitions).toContain('DISPATCH_READINESS');
      expect(STANDARD_WORKFLOW_STAGES[5].allowedTransitions).toContain('DELIVERY_CONFIRMATION');
    });

    it('accurately derives next actions and role responsibility across workflow states', () => {
      const line = dataStore.getMaterialLines()[0];
      const wf = dataStore.getWorkflowInstance(line.id)!;

      // 1. Order Acknowledged -> Next action for Vendor
      wf.currentStageCode = 'ORDER_ACKNOWLEDGED';
      wf.currentStageStatus = 'IN_PROGRESS';
      const vendorAction1 = deriveNextAction(wf, line, 'VENDOR_REPRESENTATIVE');
      expect(vendorAction1.stageCode).toBe('ORDER_ACKNOWLEDGED');
      expect(vendorAction1.title).toContain('Confirm Order');
      expect(vendorAction1.isAuthorized).toBe(true);

      // 2. Quality Verification -> Next action for ABB Quality vs Vendor
      wf.currentStageCode = 'QUALITY_VERIFICATION';
      wf.currentStageStatus = 'PENDING';
      const vendorActionQuality = deriveNextAction(wf, line, 'VENDOR_REPRESENTATIVE');
      expect(vendorActionQuality.isAuthorized).toBe(false);

      const abbQualityAction = deriveNextAction(wf, line, 'ABB_QUALITY');
      expect(abbQualityAction.stageCode).toBe('QUALITY_VERIFICATION');
      expect(abbQualityAction.isGatedApproval).toBe(true);
      expect(abbQualityAction.requiresEvidence).toBe(true);
      expect(abbQualityAction.isAuthorized).toBe(true);
      expect(abbQualityAction.title).toContain('FAT Inspection');

      // 3. Dispatch Readiness -> Vendor action
      wf.currentStageCode = 'DISPATCH_READINESS';
      wf.currentStageStatus = 'IN_PROGRESS';
      const dispatchAction = deriveNextAction(wf, line, 'VENDOR_REPRESENTATIVE');
      expect(dispatchAction.stageCode).toBe('DISPATCH_READINESS');
      expect(dispatchAction.isAuthorized).toBe(true);
      expect(dispatchAction.title).toContain('Dispatch Batch');
    });

    it('advances sequentially through all 7 stages recording timestamps and stage history', () => {
      const line = dataStore.getMaterialLines()[0];
      const abbUser = dataStore.getUsers().find((u) => u.role === 'ABB_OPERATIONS')!;
      const qualityUser = dataStore.getUsers().find((u) => u.role === 'ABB_QUALITY')!;
      const vendorUser = dataStore.getUsers().find(
        (u) => u.role === 'VENDOR_REPRESENTATIVE' && u.vendorId === line.vendorId
      )!;

      // Step 1: Vendor completes ORDER_ACKNOWLEDGED
      const r1 = dataStore.advanceWorkflowStage({
        lineId: line.id,
        targetStageCode: 'ORDER_ACKNOWLEDGED',
        targetStatus: 'COMPLETED',
        actorId: vendorUser.id,
        notes: 'Order confirmed and slot locked by supplier.',
      });
      expect(r1.success).toBe(true);
      expect(r1.workflow?.currentStageCode).toBe('ORDER_ACKNOWLEDGED');
      expect(r1.workflow?.history.length).toBe(1);
      expect(r1.workflow?.history[0].actorId).toBe(vendorUser.id);
      expect(r1.workflow?.history[0].durationSeconds).toBeGreaterThanOrEqual(1);

      // Step 2: ABB Operations advances to DOCUMENTATION_REVIEW
      const r2 = dataStore.advanceWorkflowStage({
        lineId: line.id,
        targetStageCode: 'DOCUMENTATION_REVIEW',
        targetStatus: 'IN_PROGRESS',
        actorId: abbUser.id,
        notes: 'Technical submittals and BOM approved.',
      });
      expect(r2.success).toBe(true);
      expect(r2.workflow?.currentStageCode).toBe('DOCUMENTATION_REVIEW');

      // Step 3: Vendor advances MATERIAL_PREPARATION -> MANUFACTURING_PROCESSING
      const r3 = dataStore.advanceWorkflowStage({
        lineId: line.id,
        targetStageCode: 'MANUFACTURING_PROCESSING',
        targetStatus: 'IN_PROGRESS',
        actorId: vendorUser.id,
        notes: 'Raw material procurement completed.',
      });
      expect(r3.success).toBe(true);

      // Step 4: Vendor advances MANUFACTURING_PROCESSING -> QUALITY_VERIFICATION
      const r4 = dataStore.advanceWorkflowStage({
        lineId: line.id,
        targetStageCode: 'QUALITY_VERIFICATION',
        targetStatus: 'PENDING',
        actorId: vendorUser.id,
        notes: 'Assembly finished. Ready for FAT.',
      });
      expect(r4.success).toBe(true);

      // Step 5: ABB Quality advances QUALITY_VERIFICATION -> DISPATCH_READINESS
      const r5 = dataStore.advanceWorkflowStage({
        lineId: line.id,
        targetStageCode: 'DISPATCH_READINESS',
        targetStatus: 'IN_PROGRESS',
        actorId: qualityUser.id,
        notes: 'FAT inspection passed without defects.',
        evidenceFileName: 'fat_acceptance_certificate.pdf',
      });
      expect(r5.success).toBe(true);
      expect(r5.workflow?.history[r5.workflow.history.length - 1].evidenceFileName).toBe(
        'fat_acceptance_certificate.pdf'
      );

      // Step 6: Vendor advances DISPATCH_READINESS -> DELIVERY_CONFIRMATION
      const r6 = dataStore.advanceWorkflowStage({
        lineId: line.id,
        targetStageCode: 'DELIVERY_CONFIRMATION',
        targetStatus: 'IN_PROGRESS',
        actorId: vendorUser.id,
        notes: 'Carrier dispatched. Tracking #ABB-TRK-9812.',
      });
      expect(r6.success).toBe(true);

      // Step 7: ABB Operations completes DELIVERY_CONFIRMATION
      const r7 = dataStore.advanceWorkflowStage({
        lineId: line.id,
        targetStageCode: 'DELIVERY_CONFIRMATION',
        targetStatus: 'COMPLETED',
        actorId: abbUser.id,
        notes: 'Physical receipt verified at ABB warehouse.',
      });
      expect(r7.success).toBe(true);
      expect(r7.workflow?.currentStageStatus).toBe('COMPLETED');
      expect(r7.workflow?.completedAt).toBeDefined();

      // Check line status updated
      const updatedLine = dataStore.getMaterialLineById(line.id)!;
      expect(updatedLine.status).toBe('COMPLETED');
      expect(r7.workflow?.history.length).toBe(7);
    });
  });

  // =========================================================================
  // 2. Role Restrictions: Vendors Cannot Self-Approve Employee-Only Stages
  // =========================================================================
  describe('2. Role Enforcement & Vendor Stage Restrictions', () => {
    it('strictly prevents vendor representative from advancing employee-only stages via API', async () => {
      const line = dataStore.getMaterialLines()[0];
      const vendorUser = dataStore.getUsers().find(
        (u) => u.role === 'VENDOR_REPRESENTATIVE' && u.vendorId === line.vendorId
      )!;

      // Ensure line is at ORDER_ACKNOWLEDGED
      const wf = dataStore.getWorkflowInstance(line.id)!;
      wf.currentStageCode = 'ORDER_ACKNOWLEDGED';
      wf.currentStageStatus = 'IN_PROGRESS';

      const abbUser = dataStore.getUsers().find((u) => u.role === 'ABB_OPERATIONS')!;

      // Advance to DOCUMENTATION_REVIEW (order 2, employee-only: ABB_OPERATIONS)
      dataStore.advanceWorkflowStage({
        lineId: line.id,
        targetStageCode: 'DOCUMENTATION_REVIEW',
        targetStatus: 'IN_PROGRESS',
        actorId: abbUser.id,
      });

      // Vendor attempts to self-approve DOCUMENTATION_REVIEW (ABB_OPERATIONS)
      const req = new NextRequest(
        `http://localhost:3000/api/material-lines/${line.id}/workflow`,
        {
          method: 'POST',
          headers: {
            'x-demo-user-id': vendorUser.id,
            'x-demo-user-role': vendorUser.role,
            'x-demo-vendor-id': vendorUser.vendorId || '',
          },
          body: JSON.stringify({
            targetStageCode: 'MATERIAL_PREPARATION',
            targetStatus: 'IN_PROGRESS',
            notes: 'Vendor trying to approve documentation review.',
          }),
        }
      );

      const res = await advanceWorkflow(req, { params: { id: line.id } });
      expect(res.status).toBe(403);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error).toContain('authoritative ABB sign-off');
    });

    it('strictly prevents vendor from self-approving gated Quality Verification FAT stage', async () => {
      const line = dataStore.getMaterialLines()[0];
      const vendorUser = dataStore.getUsers().find(
        (u) => u.role === 'VENDOR_REPRESENTATIVE' && u.vendorId === line.vendorId
      )!;

      // Set workflow to QUALITY_VERIFICATION
      const wf = dataStore.getWorkflowInstance(line.id)!;
      wf.currentStageCode = 'QUALITY_VERIFICATION';
      wf.currentStageStatus = 'PENDING';

      // Vendor attempts to self-approve and advance past FAT
      const req = new NextRequest(
        `http://localhost:3000/api/material-lines/${line.id}/workflow`,
        {
          method: 'POST',
          headers: {
            'x-demo-user-id': vendorUser.id,
            'x-demo-user-role': vendorUser.role,
            'x-demo-vendor-id': vendorUser.vendorId || '',
          },
          body: JSON.stringify({
            targetStageCode: 'DISPATCH_READINESS',
            targetStatus: 'IN_PROGRESS',
            notes: 'Vendor attempting to bypass FAT sign-off.',
          }),
        }
      );

      const res = await advanceWorkflow(req, { params: { id: line.id } });
      expect(res.status).toBe(403);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error).toContain('authoritative ABB sign-off');
    });

    it('prevents non-sequential stage skipping in workflow transition', () => {
      const result = validateStageTransition(
        'ORDER_ACKNOWLEDGED',
        'QUALITY_VERIFICATION',
        'ABB_OPERATIONS'
      );
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain('Cannot skip stage Order Acknowledged');
    });
  });

  // =========================================================================
  // 3. Vendor Line Scoping & Isolation
  // =========================================================================
  describe('3. Vendor Scoping & Multi-PO Cardinality Isolation', () => {
    it('ensures a vendor sees only material lines assigned to their vendor ID', async () => {
      const vendors = dataStore.getVendors();
      const vendor1 = vendors[0];
      const vendor2 = vendors[1];

      const vendor1User = dataStore.getUsers().find(
        (u) => u.role === 'VENDOR_REPRESENTATIVE' && u.vendorId === vendor1.id
      )!;

      const req = new NextRequest('http://localhost:3000/api/material-lines', {
        headers: {
          'x-demo-user-id': vendor1User.id,
          'x-demo-user-role': vendor1User.role,
          'x-demo-vendor-id': vendor1.id,
        },
      });

      const res = await getMaterialLines(req);
      const json = await res.json();
      expect(json.success).toBe(true);

      // Every returned line must belong to vendor1
      for (const line of json.data) {
        expect(line.vendorId).toBe(vendor1.id);
      }
    });

    it('blocks vendor from inspecting a material line assigned to another vendor (403)', async () => {
      const vendors = dataStore.getVendors();
      const vendor1 = vendors[0];
      const vendor2 = vendors[1];

      // Find a line belonging to vendor2
      const lineOfVendor2 = dataStore.getMaterialLines({ vendorId: vendor2.id })[0];
      const vendor1User = dataStore.getUsers().find(
        (u) => u.role === 'VENDOR_REPRESENTATIVE' && u.vendorId === vendor1.id
      )!;

      const req = new NextRequest(
        `http://localhost:3000/api/material-lines/${lineOfVendor2.id}`,
        {
          headers: {
            'x-demo-user-id': vendor1User.id,
            'x-demo-user-role': vendor1User.role,
            'x-demo-vendor-id': vendor1.id,
          },
        }
      );

      const res = await getMaterialLineDetail(req, { params: { id: lineOfVendor2.id } });
      expect(res.status).toBe(403);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error).toContain('assigned to another vendor');
    });

    it('blocks vendor from advancing workflow on another vendor line (403)', async () => {
      const vendors = dataStore.getVendors();
      const vendor1 = vendors[0];
      const vendor2 = vendors[1];

      const lineOfVendor2 = dataStore.getMaterialLines({ vendorId: vendor2.id })[0];
      const vendor1User = dataStore.getUsers().find(
        (u) => u.role === 'VENDOR_REPRESENTATIVE' && u.vendorId === vendor1.id
      )!;

      const req = new NextRequest(
        `http://localhost:3000/api/material-lines/${lineOfVendor2.id}/workflow`,
        {
          method: 'POST',
          headers: {
            'x-demo-user-id': vendor1User.id,
            'x-demo-user-role': vendor1User.role,
            'x-demo-vendor-id': vendor1.id,
          },
          body: JSON.stringify({
            targetStageCode: 'DOCUMENTATION_REVIEW',
            targetStatus: 'IN_PROGRESS',
          }),
        }
      );

      const res = await advanceWorkflow(req, { params: { id: lineOfVendor2.id } });
      expect(res.status).toBe(403);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error).toContain('assigned to another vendor');
    });
  });

  // =========================================================================
  // 4. 5-Quantity Lifecycle Accounting (Ordered, Requested, Approved, Dispatched, Delivered, Remaining)
  // =========================================================================
  describe('4. Authoritative 5-Quantity Lifecycle Accounting', () => {
    it('computes complete quantity state including requested, approved, dispatched, delivered, remaining, and in-transit', () => {
      // Ordered = 1000, Confirmed Delivered = 300, Source Remaining = 700
      // Requested = 400, Approved = 350, Dispatched = 350
      const state = calculateLineQuantityState(1000, 300, 700, {
        requestedQuantity: 400,
        approvedQuantity: 350,
        dispatchedQuantity: 350,
      });

      expect(state.orderedQuantity).toBe(1000);
      expect(state.confirmedDeliveredQuantity).toBe(300);
      expect(state.calculatedRemainingQuantity).toBe(700);
      expect(state.sourceRemainingQuantity).toBe(700);
      expect(state.requestedQuantity).toBe(400);
      expect(state.approvedQuantity).toBe(350);
      expect(state.dispatchedQuantity).toBe(350);
      // In-transit = dispatched (350) - confirmedDelivered (300) = 50
      expect(state.inTransitQuantity).toBe(50);
      expect(state.completionPercentage).toBe(30);
      expect(state.isFullyDelivered).toBe(false);
    });

    it('records dispatch and delivery through the lifecycle updating all 5 quantities consistently', async () => {
      const line = dataStore.getMaterialLines()[0];
      const vendorUser = dataStore.getUsers().find(
        (u) => u.role === 'VENDOR_REPRESENTATIVE' && u.vendorId === line.vendorId
      )!;
      const abbUser = dataStore.getUsers().find((u) => u.role === 'ABB_OPERATIONS')!;

      // Reset quantities for clean test
      line.orderedQuantity = 500;
      line.requestedQuantity = 200;
      line.approvedQuantity = 200;
      line.dispatchedQuantity = 0;
      line.confirmedDeliveredQuantity = 0;
      line.sourceRemainingQuantity = 500;
      line.version = 1;

      // 1. Vendor dispatches 200 units
      const dispatchReq = new NextRequest(
        `http://localhost:3000/api/material-lines/${line.id}/dispatch`,
        {
          method: 'POST',
          headers: {
            'x-demo-user-id': vendorUser.id,
            'x-demo-user-role': vendorUser.role,
            'x-demo-vendor-id': vendorUser.vendorId || '',
          },
          body: JSON.stringify({
            dispatchedQuantity: 200,
            dispatchNoticeNumber: 'DN-TEST-2026-001',
            notes: 'Batch 1 dispatched via DHL Freight.',
            expectedVersion: 1,
          }),
        }
      );

      const dispatchRes = await recordDispatch(dispatchReq, { params: { id: line.id } });
      expect(dispatchRes.status).toBe(200);
      const dispatchJson = await dispatchRes.json();
      expect(dispatchJson.success).toBe(true);
      expect(dispatchJson.data.line.dispatchedQuantity).toBe(200);

      // Verify in-transit calculation
      const lineAfterDispatch = dataStore.getMaterialLineById(line.id)!;
      expect(lineAfterDispatch.dispatchedQuantity).toBe(200);
      expect(lineAfterDispatch.confirmedDeliveredQuantity).toBe(0);

      // 2. ABB Operations records delivery receipt of 200 units
      const deliveryReq = new NextRequest(
        `http://localhost:3000/api/material-lines/${line.id}/deliveries`,
        {
          method: 'POST',
          headers: {
            'x-demo-user-id': abbUser.id,
            'x-demo-user-role': abbUser.role,
          },
          body: JSON.stringify({
            deliveredQuantity: 200,
            deliveryNoteNumber: 'GR-TEST-2026-001',
            batchNumber: 'BATCH-ALPHA-01',
            notes: 'Physical count and inspection accepted.',
            expectedVersion: lineAfterDispatch.version,
          }),
        }
      );

      const deliveryRes = await recordDelivery(deliveryReq, { params: { id: line.id } });
      expect([200, 201]).toContain(deliveryRes.status);
      const deliveryJson = await deliveryRes.json();
      expect(deliveryJson.success).toBe(true);

      const finalLine = dataStore.getMaterialLineById(line.id)!;
      expect(finalLine.confirmedDeliveredQuantity).toBe(200);
      expect(finalLine.dispatchedQuantity).toBe(200);
      expect(finalLine.sourceRemainingQuantity).toBe(300);

      const qState = calculateLineQuantityState(
        finalLine.orderedQuantity,
        finalLine.confirmedDeliveredQuantity,
        finalLine.sourceRemainingQuantity,
        {
          requestedQuantity: finalLine.requestedQuantity,
          approvedQuantity: finalLine.approvedQuantity,
          dispatchedQuantity: finalLine.dispatchedQuantity,
        }
      );
      expect(qState.calculatedRemainingQuantity).toBe(300);
      expect(qState.inTransitQuantity).toBe(0);
      expect(qState.completionPercentage).toBe(40);
    });
  });

  // =========================================================================
  // 5. Validation Protections: Negative, Duplicates, Over-delivery & Concurrency
  // =========================================================================
  describe('5. Safety Controls: Negative, Duplicates, Over-delivery & Concurrency', () => {
    it('blocks negative and zero delivery quantities with clear validation error', () => {
      const zeroCheck = validateDeliverySubmission({ orderedQuantity: 500, confirmedDeliveredQuantity: 100 }, 0);
      expect(zeroCheck.isValid).toBe(false);
      expect(zeroCheck.error).toContain('greater than zero');

      const negativeCheck = validateDeliverySubmission({ orderedQuantity: 500, confirmedDeliveredQuantity: 100 }, -25);
      expect(negativeCheck.isValid).toBe(false);
      expect(negativeCheck.error).toContain('greater than zero');
    });

    it('blocks negative and zero dispatch quantities with clear validation error', () => {
      const zeroDispatch = validateDispatchSubmission({ orderedQuantity: 500, dispatchedQuantity: 0, confirmedDeliveredQuantity: 0 }, 0);
      expect(zeroDispatch.isValid).toBe(false);
      expect(zeroDispatch.error).toContain('greater than zero');

      const negativeDispatch = validateDispatchSubmission({ orderedQuantity: 500, dispatchedQuantity: 0, confirmedDeliveredQuantity: 0 }, -50);
      expect(negativeDispatch.isValid).toBe(false);
      expect(negativeDispatch.error).toContain('greater than zero');
    });

    it('strictly prevents over-delivery beyond ordered quantity', () => {
      // Ordered = 100, already delivered = 80, remaining = 20
      // Attempting to deliver 30 -> 80 + 30 = 110 > 100
      const overCheck = validateDeliverySubmission({ orderedQuantity: 100, confirmedDeliveredQuantity: 80 }, 30);
      expect(overCheck.isValid).toBe(false);
      expect(overCheck.error).toContain('Over-delivery');
      expect(overCheck.error).toContain('exceeds remaining quantity');
    });

    it('rejects duplicate delivery note submission for the same material line', () => {
      const line = dataStore.getMaterialLines()[0];
      const existingTxs = [
        {
          id: 'tx-1',
          materialLineId: line.id,
          deliveryNoteNumber: 'DN-DUPLICATE-99',
          deliveredQuantity: 10,
          transactionDate: new Date().toISOString(),
          poNumber: line.poNumber,
          vendorId: line.vendorId,
          recordedByUserId: 'user-1',
          recordedByName: 'Tester',
        },
      ];

      // Duplicate check
      expect(isDuplicateDeliveryNote(existingTxs, 'DN-DUPLICATE-99')).toBe(true);
      expect(isDuplicateDeliveryNote(existingTxs, 'dn-duplicate-99')).toBe(true); // case-insensitive
      expect(isDuplicateDeliveryNote(existingTxs, 'DN-UNIQUE-100')).toBe(false);

      // Attempt recording duplicate delivery transaction in store
      const abbUser = dataStore.getUsers().find((u) => u.role === 'ABB_OPERATIONS')!;
      dataStore.recordDeliveryTransaction({
        materialLineId: line.id,
        deliveredQuantity: 5,
        deliveryNoteNumber: 'DN-DUPLICATE-99',
        actorId: abbUser.id,
      });

      const duplicateAttempt = dataStore.recordDeliveryTransaction({
        materialLineId: line.id,
        deliveredQuantity: 5,
        deliveryNoteNumber: 'DN-DUPLICATE-99',
        actorId: abbUser.id,
      });

      expect(duplicateAttempt.success).toBe(false);
      expect(duplicateAttempt.error).toContain('Duplicate submission rejected');
    });

    it('detects concurrent updates using optimistic locking (version mismatch returns 409)', async () => {
      const line = dataStore.getMaterialLines()[0];
      const abbUser = dataStore.getUsers().find((u) => u.role === 'ABB_OPERATIONS')!;

      // Concurrency engine helper check
      const conflictCheck = checkConcurrencyConflict(2, 1);
      expect(conflictCheck.conflict).toBe(true);
      expect(conflictCheck.reason).toContain('Concurrent modification detected');

      // Test API 409 Conflict return when expectedVersion is stale
      line.version = 5;

      const staleReq = new NextRequest(
        `http://localhost:3000/api/material-lines/${line.id}/deliveries`,
        {
          method: 'POST',
          headers: {
            'x-demo-user-id': abbUser.id,
            'x-demo-user-role': abbUser.role,
          },
          body: JSON.stringify({
            deliveredQuantity: 1,
            deliveryNoteNumber: 'DN-CONCURRENCY-001',
            expectedVersion: 4, // Outdated version!
          }),
        }
      );

      const res = await recordDelivery(staleReq, { params: { id: line.id } });
      expect(res.status).toBe(409);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error).toContain('Concurrent modification detected');
    });
  });

  // =========================================================================
  // 6. My Actions & Concerns Workflow End-to-End
  // =========================================================================
  describe('6. My Actions & Concerns Workflow End-to-End', () => {
    it('allows vendor to submit PO-specific concern with date revision, partial delivery, and attached evidence', async () => {
      const line = dataStore.getMaterialLines()[0];
      const vendorUser = dataStore.getUsers().find(
        (u) => u.role === 'VENDOR_REPRESENTATIVE' && u.vendorId === line.vendorId
      )!;

      const req = new NextRequest('http://localhost:3000/api/concerns', {
        method: 'POST',
        headers: {
          'x-demo-user-id': vendorUser.id,
          'x-demo-user-role': vendorUser.role,
          'x-demo-vendor-id': vendorUser.vendorId || '',
        },
        body: JSON.stringify({
          materialLineId: line.id,
          scope: 'PO_SPECIFIC',
          category: 'RAW_MATERIAL_SHORTAGE',
          severity: 'HIGH',
          title: 'Copper Core Supply Delay',
          description: 'Sub-tier foundry experiencing 14-day delay in copper casting.',
          expectedResolutionDate: '2026-11-20',
          requestedDateRevision: '2026-11-20',
          requestedPartialDelivery: true,
          requestedPartialQuantity: 30,
          attachedEvidence: ['cryp_cert_copper_delay.pdf'],
        }),
      });

      const res = await createConcern(req);
      expect([200, 201]).toContain(res.status);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.scope).toBe('PO_SPECIFIC');
      expect(json.data.requestedDateRevision).toBe('2026-11-20');
      expect(json.data.requestedPartialDelivery).toBe(true);
      expect(json.data.requestedPartialQuantity).toBe(30);
      expect(json.data.attachedEvidence).toContain('cryp_cert_copper_delay.pdf');

      // Verify automatic generation of procurement action item in store
      const actionItems = dataStore.getProcurementActionItems({ status: 'PENDING_ACKNOWLEDGEMENT' });
      const createdAction = actionItems.find((a) => a.concernId === json.data.id);
      expect(createdAction).toBeDefined();
      expect(createdAction?.urgency).toBe('CRITICAL');
    });

    it('allows vendor to submit General concern across supply relationship', async () => {
      const vendors = dataStore.getVendors();
      const vendor = vendors[0];
      const vendorUser = dataStore.getUsers().find(
        (u) => u.role === 'VENDOR_REPRESENTATIVE' && u.vendorId === vendor.id
      )!;

      const req = new NextRequest('http://localhost:3000/api/concerns', {
        method: 'POST',
        headers: {
          'x-demo-user-id': vendorUser.id,
          'x-demo-user-role': vendorUser.role,
          'x-demo-vendor-id': vendor.id,
        },
        body: JSON.stringify({
          scope: 'GENERAL',
          category: 'LOGISTICS_DISRUPTION',
          severity: 'MEDIUM',
          title: 'Regional Port Congestion Alert',
          description: 'Hamburg port operations backlogged by 5 days affecting all North Sea shipments.',
          expectedResolutionDate: '2026-11-05',
          attachedEvidence: ['port_authority_advisory.pdf'],
        }),
      });

      const res = await createConcern(req);
      expect([200, 201]).toContain(res.status);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.scope).toBe('GENERAL');
      expect(json.data.poNumber).toBeUndefined();
    });

    it('supports procurement search, inspection, acknowledgment, proof requests, escalation, and approval', async () => {
      const line = dataStore.getMaterialLines()[0];
      const abbUser = dataStore.getUsers().find((u) => u.role === 'ABB_OPERATIONS')!;
      const vendorUser = dataStore.getUsers().find((u) => u.role === 'VENDOR_REPRESENTATIVE' && u.vendorId === line.vendorId)!;

      // 1. Create a concern ticket
      const concernRes = dataStore.reportConcern({
        materialLineId: line.id,
        category: 'PRODUCTION_BOTTLENECK',
        severity: 'CRITICAL',
        title: 'CNC Machine Calibration Malfunction',
        description: 'CNC toolhead failure required vendor replacement.',
        expectedResolutionDate: '2026-11-15',
        requestedDateRevision: '2026-11-15',
        requestedPartialDelivery: true,
        requestedPartialQuantity: 30,
        attachedEvidence: ['calib_log_sn991.pdf'],
        actorId: vendorUser.id,
        scope: 'PO_SPECIFIC',
      });
      expect(concernRes.success).toBe(true);
      const concernId = concernRes.concern!.id;

      // 2. Search tickets via GET /api/concerns?search=Calibration
      const searchReq = new NextRequest(
        'http://localhost:3000/api/concerns?search=Calibration',
        {
          headers: {
            'x-demo-user-id': abbUser.id,
            'x-demo-user-role': abbUser.role,
          },
        }
      );
      const searchRes = await getConcerns(searchReq);
      const searchJson = await searchRes.json();
      expect(searchJson.success).toBe(true);
      expect(searchJson.data.some((c: any) => c.id === concernId)).toBe(true);

      // 3. Procurement Acknowledges ticket
      const ackReq = new NextRequest(
        `http://localhost:3000/api/concerns/${concernId}/decisions`,
        {
          method: 'POST',
          headers: {
            'x-demo-user-id': abbUser.id,
            'x-demo-user-role': abbUser.role,
          },
          body: JSON.stringify({
            decision: 'ACKNOWLEDGE',
            reason: 'Procurement acknowledged CNC ticket. Assessment underway.',
          }),
        }
      );
      const ackRes = await recordConcernDecision(ackReq, { params: { id: concernId } });
      expect(ackRes.status).toBe(200);
      const ackJson = await ackRes.json();
      expect(ackJson.data.status).toBe('ACKNOWLEDGED');

      // 4. Procurement Requests Proof
      const proofReq = new NextRequest(
        `http://localhost:3000/api/concerns/${concernId}/decisions`,
        {
          method: 'POST',
          headers: {
            'x-demo-user-id': abbUser.id,
            'x-demo-user-role': abbUser.role,
          },
          body: JSON.stringify({
            decision: 'REQUEST_PROOF',
            reason: 'OEM maintenance work order and parts invoice required.',
            requestedProofDetails: 'OEM dispatch log and service slip.',
          }),
        }
      );
      const proofRes = await recordConcernDecision(proofReq, { params: { id: concernId } });
      expect(proofRes.status).toBe(200);
      const proofJson = await proofRes.json();
      expect(proofJson.data.status).toBe('PROOF_REQUESTED');

      // 5. Procurement Escalates Ticket
      const escReq = new NextRequest(
        `http://localhost:3000/api/concerns/${concernId}/decisions`,
        {
          method: 'POST',
          headers: {
            'x-demo-user-id': abbUser.id,
            'x-demo-user-role': abbUser.role,
          },
          body: JSON.stringify({
            decision: 'ESCALATE',
            reason: 'Critical assembly milestone impacted. Escalating to Global Sourcing Lead.',
            escalatedTo: 'Elena Rostova, Global Sourcing Lead',
          }),
        }
      );
      const escRes = await recordConcernDecision(escReq, { params: { id: concernId } });
      expect(escRes.status).toBe(200);
      const escJson = await escRes.json();
      expect(escJson.data.status).toBe('ESCALATED');

      // 6. Procurement Approves Date Revision and Partial Delivery
      const prevDeliveryDate = line.targetDeliveryDate;
      const appReq = new NextRequest(
        `http://localhost:3000/api/concerns/${concernId}/decisions`,
        {
          method: 'POST',
          headers: {
            'x-demo-user-id': abbUser.id,
            'x-demo-user-role': abbUser.role,
          },
          body: JSON.stringify({
            decision: 'APPROVE',
            reason: 'Approved revised delivery date and partial release of 50 units.',
          }),
        }
      );
      const appRes = await recordConcernDecision(appReq, { params: { id: concernId } });
      expect(appRes.status).toBe(200);
      const appJson = await appRes.json();
      expect(appJson.data.status).toBe('RESOLVED');

      // Verify that line targetDeliveryDate and approvedQuantity were updated
      const updatedLine = dataStore.getMaterialLineById(line.id)!;
      expect(updatedLine.targetDeliveryDate).toBe('2026-11-15');
      expect(updatedLine.approvedQuantity).toBe(50);

      // 7. Prevent invalid transitions: attempting further decisions on resolved ticket is rejected
      const invalidDecision = dataStore.recordApprovalDecision({
        concernId,
        decision: 'REJECT',
        reason: 'Late rejection attempt.',
        decidedByUserId: abbUser.id,
      });
      expect(invalidDecision.success).toBe(false);
      expect(invalidDecision.error).toContain('finalized');

      // 8. Prevent unauthorized decisions: vendor cannot make approval decisions
      const vendorAttempt = dataStore.recordApprovalDecision({
        concernId,
        decision: 'APPROVE',
        reason: 'Vendor self approval attempt.',
        decidedByUserId: 'vendor-user-xyz',
      });
      expect(vendorAttempt.success).toBe(false);
      expect(vendorAttempt.error).toContain('Unauthorized');
    });

    it('dynamically computes dashboard metrics and active critical concern counts', () => {
      const metrics = dataStore.getDashboardMetrics();
      expect(metrics.totalMaterialLines).toBeGreaterThan(0);
      expect(metrics.totalPurchaseOrders).toBeGreaterThan(0);
      expect(typeof metrics.overallCompletionPercentage).toBe('number');
      expect(typeof metrics.criticalConcernsCount).toBe('number');
      expect(typeof metrics.pendingApprovalsCount).toBe('number');
    });
  });
});
