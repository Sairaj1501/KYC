import { describe, it, expect } from 'vitest';
import {
  validateStageTransition,
  getNextStage,
  computeWorkflowProgress,
  STANDARD_WORKFLOW_STAGES,
} from '../src/domain/workflowEngine';

describe('Lifecycle Workflow Engine', () => {
  it('allows vendor to advance production preparation steps', () => {
    // Transition from ORDER_ACKNOWLEDGED to DOCUMENTATION_REVIEW (order 1 -> order 2)
    const result = validateStageTransition('ORDER_ACKNOWLEDGED', 'DOCUMENTATION_REVIEW', 'ABB_OPERATIONS');
    expect(result.allowed).toBe(true);
  });

  it('strictly prevents vendor from self-approving gated Quality Verification FAT stage', () => {
    // Current stage is QUALITY_VERIFICATION (order 5), vendor attempts to advance or complete it
    const vendorAttempt = validateStageTransition(
      'QUALITY_VERIFICATION',
      'DISPATCH_READINESS',
      'VENDOR_REPRESENTATIVE'
    );
    expect(vendorAttempt.allowed).toBe(false);
    expect(vendorAttempt.reason).toContain('requires ABB Quality or Operations authorization');

    // ABB Quality engineer is authorized
    const abbQualityAttempt = validateStageTransition(
      'QUALITY_VERIFICATION',
      'DISPATCH_READINESS',
      'ABB_QUALITY'
    );
    expect(abbQualityAttempt.allowed).toBe(true);
  });

  it('prevents skipping intermediate lifecycle stages', () => {
    // Cannot jump from ORDER_ACKNOWLEDGED (order 1) to MANUFACTURING_PROCESSING (order 4)
    const skipAttempt = validateStageTransition(
      'ORDER_ACKNOWLEDGED',
      'MANUFACTURING_PROCESSING',
      'ABB_OPERATIONS'
    );
    expect(skipAttempt.allowed).toBe(false);
    expect(skipAttempt.reason).toContain('Cannot skip stage Order Acknowledged');
  });

  it('correctly computes milestone completion percentage', () => {
    // Total stages = 7
    // Stage 1 (order 1) completed = 1/7 = 14%
    const p1 = computeWorkflowProgress('ORDER_ACKNOWLEDGED', 'COMPLETED');
    expect(p1.progressPercentage).toBe(14);
    expect(p1.isComplete).toBe(false);

    // Final stage completed = 100%
    const pFinal = computeWorkflowProgress('DELIVERY_CONFIRMATION', 'COMPLETED');
    expect(pFinal.progressPercentage).toBe(100);
    expect(pFinal.isComplete).toBe(true);
  });

  it('determines the next sequential stage', () => {
    const next = getNextStage('ORDER_ACKNOWLEDGED');
    expect(next?.stageCode).toBe('DOCUMENTATION_REVIEW');

    const last = getNextStage('DELIVERY_CONFIRMATION');
    expect(last).toBeNull();
  });
});
