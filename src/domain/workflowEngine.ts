/**
 * Lifecycle Workflow Engine
 * Industrial Vendor & Material Journey Management System
 */

import {
  WorkflowStageCode,
  WorkflowStageDefinition,
  WorkflowTemplate,
  StageProgressStatus,
  UserRole,
  StageHistory,
  WorkflowNextAction,
  MaterialWorkflowInstance,
  MaterialLine,
} from './types';

export const STANDARD_WORKFLOW_STAGES: WorkflowStageDefinition[] = [
  {
    stageCode: 'ORDER_ACKNOWLEDGED',
    name: 'Order Acknowledged',
    order: 1,
    responsibleRole: 'VENDOR_REPRESENTATIVE',
    requiresEvidence: false,
    isGatedApproval: false,
    description: 'Vendor reviews purchase order specifications, item lines, and confirms production slot.',
    allowedTransitions: ['DOCUMENTATION_REVIEW'],
    nextActionDescription: 'Vendor must review PO requirements and confirm production slot.',
    estimatedDurationDays: 3,
  },
  {
    stageCode: 'DOCUMENTATION_REVIEW',
    name: 'Documentation Review',
    order: 2,
    responsibleRole: 'ABB_OPERATIONS',
    requiresEvidence: true,
    isGatedApproval: false,
    description: 'Engineering drawings, BOM alignment, and sub-tier supplier compliance documents reviewed.',
    allowedTransitions: ['MATERIAL_PREPARATION'],
    nextActionDescription: 'ABB Operations must verify engineering drawings, BOM, and technical compliance.',
    estimatedDurationDays: 5,
  },
  {
    stageCode: 'MATERIAL_PREPARATION',
    name: 'Material Preparation',
    order: 3,
    responsibleRole: 'VENDOR_REPRESENTATIVE',
    requiresEvidence: false,
    isGatedApproval: false,
    description: 'Raw materials procured, certified, and staged for machining/assembly.',
    allowedTransitions: ['MANUFACTURING_PROCESSING'],
    nextActionDescription: 'Vendor must procure, inspect, and stage raw materials for fabrication.',
    estimatedDurationDays: 14,
  },
  {
    stageCode: 'MANUFACTURING_PROCESSING',
    name: 'Manufacturing & Processing',
    order: 4,
    responsibleRole: 'VENDOR_REPRESENTATIVE',
    requiresEvidence: false,
    isGatedApproval: false,
    description: 'Active fabrication, component assembly, and preliminary functional checks.',
    allowedTransitions: ['QUALITY_VERIFICATION'],
    nextActionDescription: 'Vendor must execute component machining, sub-assembly, and preliminary bench tests.',
    estimatedDurationDays: 21,
  },
  {
    stageCode: 'QUALITY_VERIFICATION',
    name: 'Quality Verification (FAT)',
    order: 5,
    responsibleRole: 'ABB_QUALITY',
    requiresEvidence: true,
    isGatedApproval: true,
    description: 'Factory Acceptance Testing and quality conformance sign-off. Strict ABB approval required.',
    allowedTransitions: ['DISPATCH_READINESS', 'MANUFACTURING_PROCESSING'],
    nextActionDescription: 'ABB Quality Engineer must review test protocol, verify FAT conformance, and sign off.',
    estimatedDurationDays: 4,
  },
  {
    stageCode: 'DISPATCH_READINESS',
    name: 'Dispatch Readiness',
    order: 6,
    responsibleRole: 'VENDOR_REPRESENTATIVE',
    requiresEvidence: true,
    isGatedApproval: false,
    description: 'Industrial packaging, export crating, customs documentation, and carrier dispatch notice.',
    allowedTransitions: ['DELIVERY_CONFIRMATION'],
    nextActionDescription: 'Vendor must package components, crate for shipment, and generate dispatch notice.',
    estimatedDurationDays: 3,
  },
  {
    stageCode: 'DELIVERY_CONFIRMATION',
    name: 'Delivery Confirmation',
    order: 7,
    responsibleRole: 'ABB_OPERATIONS',
    requiresEvidence: true,
    isGatedApproval: false,
    description: 'Physical receipt on ABB site, inbound inspection match, and inventory acceptance.',
    allowedTransitions: [],
    nextActionDescription: 'ABB Receiving Operations must verify physical goods receipt and post confirmed inventory.',
    estimatedDurationDays: 2,
  },
];

export const DEFAULT_WORKFLOW_TEMPLATE: WorkflowTemplate = {
  id: 'standard-industrial-v1',
  code: 'ABB_STANDARD_MFG',
  name: 'Standard Industrial Material Journey',
  stages: STANDARD_WORKFLOW_STAGES,
};

export interface TransitionCheckResult {
  allowed: boolean;
  reason?: string;
  nextStageCode?: WorkflowStageCode;
}

/**
 * Validates whether a user with a given role can transition a workflow stage.
 */
export function validateStageTransition(
  currentStageCode: WorkflowStageCode,
  targetStageCode: WorkflowStageCode,
  actorRole: UserRole,
  stages: WorkflowStageDefinition[] = STANDARD_WORKFLOW_STAGES
): TransitionCheckResult {
  const currentDef = stages.find((s) => s.stageCode === currentStageCode);
  const targetDef = stages.find((s) => s.stageCode === targetStageCode);

  if (!currentDef || !targetDef) {
    return { allowed: false, reason: 'Invalid workflow stage specified.' };
  }

  // If staying on the same stage (updating status e.g. PENDING -> IN_PROGRESS -> COMPLETED)
  const isSameStage = currentStageCode === targetStageCode;

  if (!isSameStage) {
    // Linear advancement fallback: cannot skip intermediate stages
    if (targetDef.order > currentDef.order + 1) {
      return {
        allowed: false,
        reason: `Cannot skip stage ${currentDef.name}. Next required stage is ${stages.find((s) => s.order === currentDef.order + 1)?.name}.`,
      };
    }

    // Check allowedTransitions list if configured
    if (currentDef.allowedTransitions && currentDef.allowedTransitions.length > 0) {
      if (!currentDef.allowedTransitions.includes(targetStageCode)) {
        return {
          allowed: false,
          reason: `Transition from "${currentDef.name}" to "${targetDef.name}" is not an allowed lifecycle transition.`,
        };
      }
    }
  }

  // Role authorization invariant:
  // 1. Vendors cannot approve or advance employee-only stages (ABB_OPERATIONS, ABB_QUALITY, ABB_ADMIN)
  if (actorRole === 'VENDOR_REPRESENTATIVE') {
    if (currentDef.responsibleRole !== 'VENDOR_REPRESENTATIVE' || currentDef.isGatedApproval) {
      return {
        allowed: false,
        reason: `Stage '${currentDef.name}' requires ABB Quality or Operations authorization. Vendors cannot self-approve.`,
      };
    }

    const stageToCheck = isSameStage ? currentDef : targetDef;
    if (stageToCheck.responsibleRole !== 'VENDOR_REPRESENTATIVE') {
      return {
        allowed: false,
        reason: `Stage '${stageToCheck.name}' requires ABB Quality or Operations authorization. Vendors cannot self-approve.`,
      };
    }
  }

  // 2. ABB Quality stages require ABB_QUALITY or ABB_ADMIN
  if (targetDef.responsibleRole === 'ABB_QUALITY') {
    if (actorRole !== 'ABB_QUALITY' && actorRole !== 'ABB_ADMIN') {
      return {
        allowed: false,
        reason: `Stage "${targetDef.name}" requires ABB Quality authorization.`,
      };
    }
  }

  return { allowed: true, nextStageCode: targetStageCode };
}

/**
 * Returns the next sequential stage definition, if any.
 */
export function getNextStage(
  currentStageCode: WorkflowStageCode,
  stages: WorkflowStageDefinition[] = STANDARD_WORKFLOW_STAGES
): WorkflowStageDefinition | null {
  const currentIndex = stages.findIndex((s) => s.stageCode === currentStageCode);
  if (currentIndex === -1 || currentIndex >= stages.length - 1) {
    return null;
  }
  return stages[currentIndex + 1];
}

/**
 * Derives the active next action for a material line's current workflow state.
 */
export function deriveNextAction(
  wf: Pick<MaterialWorkflowInstance, 'currentStageCode' | 'currentStageStatus'>,
  line: Pick<MaterialLine, 'hasOpenConcern' | 'status'>,
  actorRole?: UserRole,
  stages: WorkflowStageDefinition[] = STANDARD_WORKFLOW_STAGES
): WorkflowNextAction {
  const currentDef = stages.find((s) => s.stageCode === wf.currentStageCode) || stages[0];
  const isCurrentCompleted = wf.currentStageStatus === 'COMPLETED';

  let activeDef = currentDef;
  if (isCurrentCompleted) {
    const next = getNextStage(wf.currentStageCode, stages);
    if (next) {
      activeDef = next;
    }
  }

  const roleLabel =
    activeDef.responsibleRole === 'VENDOR_REPRESENTATIVE'
      ? 'Vendor Representative'
      : activeDef.responsibleRole === 'ABB_QUALITY'
      ? 'ABB Quality Engineering'
      : 'ABB Operations';

  let actionTitle = `Advance ${activeDef.name}`;
  if (activeDef.stageCode === 'ORDER_ACKNOWLEDGED') actionTitle = 'Confirm Order & Production Slot';
  else if (activeDef.stageCode === 'DOCUMENTATION_REVIEW') actionTitle = 'Verify BOM & Engineering Drawings';
  else if (activeDef.stageCode === 'MATERIAL_PREPARATION') actionTitle = 'Stage Raw Materials';
  else if (activeDef.stageCode === 'MANUFACTURING_PROCESSING') actionTitle = 'Execute Assembly & Machining';
  else if (activeDef.stageCode === 'QUALITY_VERIFICATION') actionTitle = 'Conduct & Sign Off FAT Inspection';
  else if (activeDef.stageCode === 'DISPATCH_READINESS') actionTitle = 'Authorize & Dispatch Batch';
  else if (activeDef.stageCode === 'DELIVERY_CONFIRMATION') actionTitle = 'Confirm Goods Receipt (GR)';

  const isAuthorized = actorRole ? (
    actorRole === 'ABB_ADMIN' ||
    (activeDef.responsibleRole === 'VENDOR_REPRESENTATIVE' && actorRole === 'VENDOR_REPRESENTATIVE') ||
    (activeDef.responsibleRole === 'ABB_OPERATIONS' && (actorRole === 'ABB_OPERATIONS' || actorRole === 'ABB_QUALITY')) ||
    (activeDef.responsibleRole === 'ABB_QUALITY' && actorRole === 'ABB_QUALITY')
  ) : true;

  const isBlocked = line.hasOpenConcern && wf.currentStageCode !== 'ORDER_ACKNOWLEDGED';
  const blockReason = isBlocked ? 'Blocked by active bottleneck or technical clarification report.' : undefined;

  return {
    stageCode: activeDef.stageCode,
    stageName: activeDef.name,
    actionCode: `ACTION_${activeDef.stageCode}`,
    title: actionTitle,
    description: activeDef.nextActionDescription || activeDef.description,
    responsibleRole: activeDef.responsibleRole,
    responsiblePartyLabel: roleLabel,
    isAuthorized,
    isGatedApproval: activeDef.isGatedApproval,
    requiresEvidence: activeDef.requiresEvidence,
    isBlocked,
    blockReason,
  };
}

/**
 * Returns overall milestone progress summary.
 */
export function computeWorkflowProgress(
  currentStageCode: WorkflowStageCode,
  currentStatus: StageProgressStatus,
  stages: WorkflowStageDefinition[] = STANDARD_WORKFLOW_STAGES
): {
  currentStageIndex: number;
  totalStages: number;
  progressPercentage: number;
  isComplete: boolean;
} {
  const stageIndex = stages.findIndex((s) => s.stageCode === currentStageCode);
  const total = stages.length;

  if (stageIndex === -1) {
    return { currentStageIndex: 0, totalStages: total, progressPercentage: 0, isComplete: false };
  }

  let completedCount = stageIndex;
  if (currentStatus === 'COMPLETED') {
    completedCount = stageIndex + 1;
  }

  const pct = Math.min(100, Math.round((completedCount / total) * 100));
  const isComplete = completedCount === total;

  return {
    currentStageIndex: stageIndex,
    totalStages: total,
    progressPercentage: pct,
    isComplete,
  };
}
