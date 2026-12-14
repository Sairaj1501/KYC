import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { ImportRowComparison } from '@/domain/types';
import { getAuthorizedActor, requireRole } from '@/lib/authGuard';

export async function POST(request: NextRequest) {
  try {
    const auth = getAuthorizedActor(request);
    const roleError = requireRole(auth, ['ABB_OPERATIONS', 'ABB_ADMIN']);
    if (roleError) {
      return roleError;
    }

    const body = await request.json();
    const { comparisons, fileName } = body;

    if (!comparisons || !Array.isArray(comparisons)) {
      return jsonError('Valid comparisons array is required.', 400);
    }

    const batch = dataStore.applyImportBatch(
      comparisons as ImportRowComparison[],
      fileName || 'Applied_Import.xlsx',
      auth.user.id
    );

    return jsonSuccess(batch, undefined, 201);
  } catch {
    return jsonError('Failed to apply import batch.', 400);
  }
}

