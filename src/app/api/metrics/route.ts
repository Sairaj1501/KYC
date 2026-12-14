import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess } from '@/lib/apiResponse';
import { getAuthorizedActor, enforceVendorScoping } from '@/lib/authGuard';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = getAuthorizedActor(request);
  const { searchParams } = new URL(request.url);
  const requestedVendorId = searchParams.get('vendorId') || undefined;

  const { effectiveVendorId, errorResponse } = enforceVendorScoping(auth, requestedVendorId);
  if (errorResponse) {
    return errorResponse;
  }

  const metrics = dataStore.getDashboardMetrics(effectiveVendorId ? { vendorId: effectiveVendorId } : undefined);
  return jsonSuccess(metrics);
}

