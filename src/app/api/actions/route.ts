import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { getAuthorizedActor, enforceVendorScoping } from '@/lib/authGuard';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const auth = getAuthorizedActor(request);
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category') || undefined;
    const priority = searchParams.get('priority') || undefined;
    const status = searchParams.get('status') || undefined;
    const requestedVendorId = searchParams.get('vendorId') || undefined;

    const { effectiveVendorId, errorResponse } = enforceVendorScoping(auth, requestedVendorId);
    if (errorResponse) {
      return errorResponse;
    }

    const items = dataStore.getActionItems({
      category,
      priority,
      status,
      vendorId: effectiveVendorId,
    });
    return jsonSuccess(items);
  } catch (error) {
    console.error('Failed to retrieve action items:', error);
    return jsonError('Could not fetch procurement action items.', 500);
  }
}

