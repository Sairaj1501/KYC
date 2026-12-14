import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { getAuthorizedActor, enforceVendorScoping } from '@/lib/authGuard';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const auth = getAuthorizedActor(request);
    const { searchParams } = new URL(request.url);
    const requestedVendorId = searchParams.get('vendorId') || undefined;

    const { effectiveVendorId, errorResponse } = enforceVendorScoping(auth, requestedVendorId);
    if (errorResponse) {
      return errorResponse;
    }

    const threads = dataStore.getGeneralThreads(effectiveVendorId);
    return jsonSuccess(threads);
  } catch (error) {
    console.error('Failed to get conversation threads:', error);
    return jsonError('Could not fetch conversation threads.', 500);
  }
}

