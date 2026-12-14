import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { getAuthorizedActor, requireRole } from '@/lib/authGuard';

export async function GET() {
  try {
    const settings = dataStore.getOperationalSettings();
    return jsonSuccess(settings);
  } catch (error) {
    console.error('Failed to get operational settings:', error);
    return jsonError('Could not fetch operational settings.', 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = getAuthorizedActor(request);

    // Operational settings are administrative: ABB Operations or Admin only
    const roleError = requireRole(auth, ['ABB_OPERATIONS', 'ABB_ADMIN']);
    if (roleError) {
      return roleError;
    }

    const body = await request.json();
    const { settings } = body;

    if (!settings) {
      return jsonError('Settings payload is required.', 400);
    }

    const res = dataStore.updateOperationalSettings(settings, auth.user.id);
    return jsonSuccess(res.settings);
  } catch (error) {
    console.error('Failed to update operational settings:', error);
    return jsonError('Could not update operational settings.', 500);
  }
}

