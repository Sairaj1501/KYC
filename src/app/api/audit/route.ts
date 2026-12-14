import { NextRequest } from 'next/server';
import { jsonSuccess } from '@/lib/apiResponse';
import { dataStore } from '@/data/mockStore';
import { getAuthorizedActor } from '@/lib/authGuard';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = getAuthorizedActor(request);
  let events = dataStore.getAuditEvents();

  if (auth.isVendor) {
    // Restrict vendor audit visibility to events involving their actor ID or their vendor ID
    events = events.filter((e) => e.actorId === auth.user.id || (auth.vendorId && e.entityId === auth.vendorId));
  }

  return jsonSuccess(events);
}

