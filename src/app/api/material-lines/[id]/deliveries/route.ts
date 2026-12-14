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

    // Backend vendor isolation: Vendor representative cannot deliver for another vendor's lines
    if (auth.isVendor && line.vendorId !== auth.vendorId) {
      return jsonError(
        `Forbidden: You cannot record deliveries for material line "${line.materialNumber}". It is assigned to another vendor.`,
        403
      );
    }

    const body = await request.json();
    const { deliveredQuantity, deliveryNoteNumber, batchNumber, notes, expectedVersion } = body;

    if (!deliveryNoteNumber) {
      return jsonError('Delivery note number is mandatory.', 400);
    }
    if (typeof deliveredQuantity !== 'number' || deliveredQuantity <= 0) {
      return jsonError('Delivered quantity must be a strictly positive number.', 400);
    }

    const result = dataStore.recordDeliveryTransaction({
      materialLineId: params.id,
      deliveredQuantity,
      deliveryNoteNumber,
      batchNumber,
      notes,
      actorId: auth.user.id,
      expectedVersion,
    });

    if (!result.success) {
      const statusCode = result.error?.includes('Concurrent modification') ? 409 : 400;
      return jsonError(result.error || 'Failed to record delivery transaction.', statusCode);
    }

    return jsonSuccess({
      transaction: result.transaction,
      line: result.line,
    }, undefined, 201);
  } catch (error) {
    console.error('Error recording delivery transaction:', error);
    return jsonError('Invalid request format.', 400);
  }
}
