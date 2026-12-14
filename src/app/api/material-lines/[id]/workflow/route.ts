import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { WorkflowStageCode, StageProgressStatus } from '@/domain/types';
import { getAuthorizedActor } from '@/lib/authGuard';
import { STANDARD_WORKFLOW_STAGES, deriveNextAction } from '@/domain/workflowEngine';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = getAuthorizedActor(request);
    const line = dataStore.getMaterialLineById(params.id);
    if (!line) {
      return jsonError(`Material line not found with ID: ${params.id}`, 404);
    }

    if (auth.isVendor && line.vendorId !== auth.vendorId) {
      return jsonError(
        `Forbidden: You cannot view workflow on material line "${line.materialNumber}". It is assigned to another vendor.`,
        403
      );
    }

    const workflow = dataStore.getWorkflowInstance(params.id);
    const nextAction = workflow
      ? deriveNextAction(workflow, line, auth.user.role)
      : undefined;

    return jsonSuccess({
      workflow,
      stages: STANDARD_WORKFLOW_STAGES,
      nextAction,
    });
  } catch (error) {
    console.error('Error fetching workflow:', error);
    return jsonError('Failed to fetch workflow state.', 500);
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = getAuthorizedActor(request);

    const line = dataStore.getMaterialLineById(params.id);
    if (!line) {
      return jsonError(`Material line not found with ID: ${params.id}`, 404);
    }

    if (auth.isVendor && line.vendorId !== auth.vendorId) {
      return jsonError(
        `Forbidden: You cannot advance workflow on material line "${line.materialNumber}". It is assigned to another vendor.`,
        403
      );
    }

    const body = await request.json();
    const { targetStageCode, targetStatus, notes, evidenceFileName, expectedVersion } = body;

    if (!targetStageCode || !targetStatus) {
      return jsonError('targetStageCode and targetStatus are required.', 400);
    }

    // Role check: Vendor representative cannot self-approve employee-only stages or gated quality milestones
    const currentWf = dataStore.getWorkflowInstance(params.id);
    const currentStageDef = currentWf ? STANDARD_WORKFLOW_STAGES.find((s) => s.stageCode === currentWf.currentStageCode) : null;
    const targetStageDef = STANDARD_WORKFLOW_STAGES.find((s) => s.stageCode === targetStageCode);

    if (auth.isVendor) {
      if (currentStageDef && (currentStageDef.isGatedApproval || currentStageDef.responsibleRole !== 'VENDOR_REPRESENTATIVE')) {
        return jsonError(
          `Forbidden: Milestone "${currentStageDef.name}" requires authoritative ABB sign-off. Vendor representatives cannot self-approve gated quality milestones.`,
          403
        );
      }
      if (targetStageDef && (targetStageDef.isGatedApproval || targetStageDef.responsibleRole !== 'VENDOR_REPRESENTATIVE')) {
        return jsonError(
          `Forbidden: Milestone "${targetStageDef.name}" requires authoritative ABB sign-off. Vendor representatives cannot self-approve gated quality milestones.`,
          403
        );
      }
    }

    const result = dataStore.advanceWorkflowStage({
      lineId: params.id,
      targetStageCode: targetStageCode as WorkflowStageCode,
      targetStatus: targetStatus as StageProgressStatus,
      actorId: auth.user.id,
      notes,
      evidenceFileName,
      expectedVersion,
    });

    if (!result.success) {
      const statusCode = result.error?.includes('Concurrent modification') ? 409 : 400;
      return jsonError(result.error || 'Failed to update workflow stage.', statusCode);
    }

    return jsonSuccess(result.workflow);
  } catch (error) {
    console.error('Error advancing workflow:', error);
    return jsonError('Invalid request payload.', 400);
  }
}
