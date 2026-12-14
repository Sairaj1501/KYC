import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, token, newPassword } = body;

    // Reset flow: step 2 (set new password with token)
    if (token && newPassword) {
      if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
        return jsonError('Password must be between 8 and 128 characters long.', 400);
      }
      const res = dataStore.resetPassword(token, newPassword);
      if (!res.success) {
        return jsonError(res.error || 'Password reset failed.', 400);
      }
      return jsonSuccess({ message: 'Password updated successfully. You may now log in.' });
    }

    // Reset flow: step 1 (request reset token by email)
    if (typeof email !== 'string' || !email.trim() || email.length > 254) {
      return jsonError('Email address is required.', 400);
    }

    const res = dataStore.requestPasswordReset(email);
    return jsonSuccess(res);
  } catch (error) {
    console.error('Password reset error:', error);
    return jsonError('Password reset service error.', 500);
  }
}

