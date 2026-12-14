import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { getAuthorizedActor } from '@/lib/authGuard';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = getAuthorizedActor(request);
    const actionId = params.id;
    const body = await request.json();
    const { actionType, notes, evidenceFileName } = body;

    if (!actionType) {
      return jsonError('actionType is required.', 400);
    }

    // Role check: Vendor representatives cannot execute administrative approvals
    if (auth.isVendor && (actionType === 'APPROVE' || actionType === 'REJECT' || actionType === 'ESCALATE')) {
      return jsonError(
        `Forbidden: Action type "${actionType}" requires ABB Operations or Quality authorization.`,
        403
      );
    }

    const res = dataStore.performProcurementAction({
      actionId,
      actionType,
      actorId: auth.user.id,
      notes,
      evidenceFileName,
    });

    if (!res.success) {
      return jsonError(res.error || 'Failed to execute action.', 400);
    }

    return jsonSuccess(res.actionItem);
  } catch (error) {
    console.error('Failed to execute procurement action:', error);
    return jsonError('Internal action execution failure.', 500);
  }
}

