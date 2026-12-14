import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { getAuthorizedActor } from '@/lib/authGuard';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const auth = getAuthorizedActor(request);
    let batches = dataStore.getImportBatches();

    // If vendor representative, only return batches that contain lines for their vendor organization
    if (auth.isVendor && auth.vendorId) {
      const vendorId = auth.vendorId;
      const vendorIdLower = vendorId.toLowerCase();
      batches = batches.filter((b) =>
        b.rows.some(
          (r) =>
            r.matchedVendorId === vendorId ||
            r.input.vendorName.toLowerCase().includes(vendorIdLower)
        )
      );
    }

    // Return list with high-level statistics and metadata
    const summary = batches.map((b) => ({
      id: b.id,
      fileName: b.fileName,
      importedBy: b.importedBy,
      importedAt: b.importedAt,
      totalRows: b.totalRows,
      newCount: b.newCount,
      changedCount: b.changedCount,
      unchangedCount: b.unchangedCount,
      conflictCount: b.conflictCount,
      invalidCount: b.invalidCount,
      appliedCount: b.appliedCount,
      status: b.status,
      rowCount: b.rows ? b.rows.length : 0,
    }));

    return jsonSuccess(summary);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch import history.';
    return jsonError(message, 500);
  }
}
