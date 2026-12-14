import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { getAuthorizedActor, requireRole } from '@/lib/authGuard';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = getAuthorizedActor(request);

    // Only ABB Operations and Admin can reassign vendors
    const roleError = requireRole(auth, ['ABB_OPERATIONS', 'ABB_ADMIN']);
    if (roleError) {
      return roleError;
    }

    const body = await request.json();
    const { targetVendorId, reason } = body;

    if (!targetVendorId) {
      return jsonError('Target vendor ID is required.', 400);
    }

    const result = dataStore.reassignMaterialLineVendor(
      params.id,
      targetVendorId,
      auth.user.id,
      reason
    );

    if (!result.success) {
      return jsonError(result.error || 'Failed to reassign vendor.', 400);
    }

    return jsonSuccess({
      line: result.line,
      assignment: result.assignment,
    });
  } catch {
    return jsonError('Invalid request payload.', 400);
  }
}

