import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { getAuthorizedActor, requireRole } from '@/lib/authGuard';
import { EvidenceVerificationStatus } from '@/domain/types';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = getAuthorizedActor(request);

    // Only ABB Quality or Operations can verify evidence documents
    const roleError = requireRole(auth, ['ABB_QUALITY', 'ABB_OPERATIONS', 'ABB_ADMIN']);
    if (roleError) {
      return roleError;
    }

    const body = await request.json();
    const { status, notes } = body;

    if (!status || (status !== 'VERIFIED' && status !== 'REJECTED' && status !== 'PENDING_REVIEW')) {
      return jsonError('Valid status (VERIFIED, REJECTED, PENDING_REVIEW) is required.', 400);
    }

    const result = dataStore.verifyEvidenceMetadata(
      params.id,
      auth.user.id,
      status as EvidenceVerificationStatus,
      notes
    );

    if (!result.success) {
      return jsonError(result.error || 'Failed to verify evidence.', 400);
    }

    return jsonSuccess(result.evidence);
  } catch {
    return jsonError('Invalid request payload.', 400);
  }
}
