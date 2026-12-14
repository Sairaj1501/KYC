import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { getAuthorizedActor } from '@/lib/authGuard';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const auth = getAuthorizedActor(request);
    const { searchParams } = new URL(request.url);
    const requestedUserId = searchParams.get('userId') || undefined;

    // Vendors can only query their own notifications
    const targetUserId = auth.isVendor ? auth.user.id : (requestedUserId || auth.user.id);
    const notifs = dataStore.getNotifications(targetUserId);

    return jsonSuccess(notifs);
  } catch (error) {
    console.error('Failed to get notifications:', error);
    return jsonError('Could not fetch notifications.', 500);
  }
}

