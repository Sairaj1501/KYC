import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { getAuthorizedActor, enforceVendorScoping } from '@/lib/authGuard';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const auth = getAuthorizedActor(request);
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || '';
    const requestedVendorId = searchParams.get('vendorId') || undefined;

    const { effectiveVendorId, errorResponse } = enforceVendorScoping(auth, requestedVendorId);
    if (errorResponse) {
      return errorResponse;
    }

    const results = dataStore.universalSearch(q, effectiveVendorId);
    return jsonSuccess(results);
  } catch (error) {
    console.error('Universal search error:', error);
    return jsonError('Universal search service failure.', 500);
  }
}

