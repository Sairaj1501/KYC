import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { getAuthorizedActor } from '@/lib/authGuard';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = getAuthorizedActor(request);
    const batch = dataStore.getImportBatchById(params.id);

    if (!batch) {
      return jsonError(`Import batch not found with ID: ${params.id}`, 404);
    }

    // If vendor representative, filter the batch rows to only those relevant to their vendor
    if (auth.isVendor && auth.vendorId) {
      const vendorId = auth.vendorId;
      const vendorIdLower = vendorId.toLowerCase();
      const vendorRows = batch.rows.filter(
        (r) =>
          r.matchedVendorId === vendorId ||
          r.input.vendorName.toLowerCase().includes(vendorIdLower)
      );
      return jsonSuccess({
        ...batch,
        rows: vendorRows,
      });
    }

    return jsonSuccess(batch);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to retrieve import batch details.';
    return jsonError(message, 500);
  }
}
