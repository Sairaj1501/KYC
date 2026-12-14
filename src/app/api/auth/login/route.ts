import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, roleType = 'EMPLOYEE', rememberMe = false } = body;

    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      email.length > 254 ||
      !password ||
      password.length > 128 ||
      (roleType !== 'EMPLOYEE' && roleType !== 'VENDOR') ||
      typeof rememberMe !== 'boolean'
    ) {
      return jsonError('A valid email, password, workspace, and remember-me selection are required.', 400);
    }

    const result = dataStore.authenticate(email, password, roleType, rememberMe);

    if (!result.success) {
      return jsonError(result.error || 'Authentication failed.', 401);
    }

    if (!result.user || !result.token) {
      return jsonError('Authentication service could not create a session.', 500);
    }

    const previousToken = request.cookies.get('kyc_demo_session')?.value;
    if (previousToken) dataStore.revokeSession(previousToken);

    const response = jsonSuccess({ user: result.user });
    response.cookies.set('kyc_demo_session', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: rememberMe ? 30 * 24 * 60 * 60 : 24 * 60 * 60,
    });
    return response;
  } catch (error) {
    console.error('Login error:', error);
    return jsonError('Authentication service error.', 500);
  }
}

