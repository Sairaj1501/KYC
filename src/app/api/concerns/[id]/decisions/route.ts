import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { DecisionType } from '@/domain/types';
import { getAuthorizedActor, requireRole } from '@/lib/authGuard';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = getAuthorizedActor(request);

    // Only authorized ABB roles can render approval determinations on concerns
    const roleError = requireRole(auth, ['ABB_OPERATIONS', 'ABB_QUALITY', 'ABB_ADMIN']);
    if (roleError) {
      return roleError;
    }

    const body = await request.json();
    const { decision, reason, escalatedTo, requestedProofDetails } = body;

    if (!decision || !reason) {
      return jsonError('Decision type and justification reason are required.', 400);
    }

    if (decision === 'ESCALATE' && (!escalatedTo || !escalatedTo.trim())) {
      return jsonError('Escalation recipient or department is mandatory when escalating an exception.', 400);
    }

    const result = dataStore.recordApprovalDecision({
      concernId: params.id,
      decision: decision as DecisionType,
      reason,
      escalatedTo,
      requestedProofDetails,
      actorId: auth.user.id,
    });

    if (!result.success) {
      return jsonError(result.error || 'Failed to record decision.', 400);
    }

    return jsonSuccess(result.concern);
  } catch (error) {
    console.error('Error recording approval decision:', error);
    return jsonError('Invalid request format.', 400);
  }
}
