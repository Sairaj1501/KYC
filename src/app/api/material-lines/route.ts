import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess } from '@/lib/apiResponse';
import { getAuthorizedActor, enforceVendorScoping } from '@/lib/authGuard';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = getAuthorizedActor(request);
  const { searchParams } = new URL(request.url);
  const requestedVendorId = searchParams.get('vendorId') || undefined;
  const poNumber = searchParams.get('poNumber') || undefined;
  const status = searchParams.get('status') || undefined;
  const search = searchParams.get('search') || undefined;

  const { effectiveVendorId, errorResponse } = enforceVendorScoping(auth, requestedVendorId);
  if (errorResponse) {
    return errorResponse;
  }

  const lines = dataStore.getMaterialLines({
    vendorId: effectiveVendorId,
    poNumber,
    status,
    search,
  });

  return jsonSuccess(lines);
}

