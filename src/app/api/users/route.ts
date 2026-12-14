import { NextRequest } from 'next/server';
import { jsonSuccess } from '@/lib/apiResponse';
import { dataStore } from '@/data/mockStore';
import { getAuthorizedActor } from '@/lib/authGuard';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = getAuthorizedActor(request);
  let users = dataStore.getUsers();

  if (auth.isVendor) {
    // Vendor representative only sees ABB staff contacts and users belonging to their own vendor organization
    users = users.filter((u) => u.role !== 'VENDOR_REPRESENTATIVE' || u.vendorId === auth.vendorId);
  }

  return jsonSuccess(users);
}

