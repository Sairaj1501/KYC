import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { getAuthorizedActor, enforceVendorScoping, requireRole } from '@/lib/authGuard';
import { AssignmentStatus } from '@/domain/types';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = getAuthorizedActor(request);
  const { searchParams } = new URL(request.url);
  const requestedVendorId = searchParams.get('vendorId') || undefined;
  const materialLineId = searchParams.get('materialLineId') || undefined;
  const poId = searchParams.get('poId') || undefined;
  const poNumber = searchParams.get('poNumber') || undefined;
  const status = (searchParams.get('status') as AssignmentStatus) || undefined;

  const { effectiveVendorId, errorResponse } = enforceVendorScoping(auth, requestedVendorId);
  if (errorResponse) {
    return errorResponse;
  }

  const assignments = dataStore.getVendorLineAssignments({
    vendorId: effectiveVendorId,
    materialLineId,
    poId,
    poNumber,
    status,
  });

  return jsonSuccess(assignments);
}

export async function POST(request: NextRequest) {
  try {
    const auth = getAuthorizedActor(request);
    const roleError = requireRole(auth, ['ABB_OPERATIONS', 'ABB_ADMIN']);
    if (roleError) {
      return roleError;
    }

    const body = await request.json();
    const { materialLineId, targetVendorId, reason } = body;

    if (!materialLineId || !targetVendorId) {
      return jsonError('materialLineId and targetVendorId are required.', 400);
    }

    const result = dataStore.reassignMaterialLineVendor(
      materialLineId,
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
    }, undefined, 201);
  } catch {
    return jsonError('Invalid request payload.', 400);
  }
}
