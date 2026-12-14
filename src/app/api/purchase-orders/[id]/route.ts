import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { getAuthorizedActor } from '@/lib/authGuard';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = getAuthorizedActor(request);
  const po = dataStore.getPurchaseOrderById(params.id);
  if (!po) {
    return jsonError(`Purchase order not found with ID: ${params.id}`, 404);
  }

  let lines = dataStore.getMaterialLines({ poNumber: po.poNumber });
  let allTxs = dataStore.getDeliveryTransactions({ materialLineId: undefined });
  let poTxs = allTxs.filter((t) => t.poNumber === po.poNumber);

  if (auth.isVendor && auth.vendorId) {
    lines = lines.filter((l) => l.vendorId === auth.vendorId);
    if (lines.length === 0) {
      return jsonError('Forbidden: No material lines assigned to your vendor organization in this purchase order.', 403);
    }
    poTxs = poTxs.filter((t) => t.vendorId === auth.vendorId);
  }

  return jsonSuccess({
    purchaseOrder: po,
    lines,
    deliveryTransactions: poTxs,
  });
}
