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

    const line = dataStore.getMaterialLineById(params.id);
    if (!line) {
      return jsonError(`Material line not found with ID: ${params.id}`, 404);
    }

    if (auth.isVendor && line.vendorId !== auth.vendorId) {
      return jsonError(
        `Forbidden: You cannot dispatch material line "${line.materialNumber}". It is assigned to another vendor.`,
        403
      );
    }

    const body = await request.json();
    const { dispatchedQuantity, dispatchNoticeNumber, notes, expectedVersion } = body;

    if (typeof dispatchedQuantity !== 'number' || dispatchedQuantity <= 0) {
      return jsonError('Dispatched quantity must be a strictly positive number.', 400);
    }

    const result = dataStore.recordDispatchTransaction({
      materialLineId: params.id,
      dispatchedQuantity,
      dispatchNoticeNumber,
      notes,
      actorId: auth.user.id,
      expectedVersion,
    });

    if (!result.success) {
      const statusCode = result.error?.includes('Concurrent modification') ? 409 : 400;
      return jsonError(result.error || 'Failed to record dispatch transaction.', statusCode);
    }

    return jsonSuccess({ line: result.line });
  } catch (error) {
    console.error('Error recording dispatch transaction:', error);
    return jsonError('Invalid request format.', 400);
  }
}
