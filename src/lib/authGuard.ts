/**
 * Backend Authorization & Actor Resolution Guard
 * Enforces role scoping, vendor isolation, and permission verification.
 * 
 * DISCLAIMER:
 * DEMO EVALUATION PROTOTYPE: Session authentication is simulated for operational
 * workflow assessment. This prototype evaluates multi-vendor isolation and RBAC.
 * It is not claimed to be production SSO or production OAuth/Kerberos.
 * All data is anonymized synthetic demonstration data.
 */

import { NextRequest, NextResponse } from 'next/server';
import { User, UserRole, DEMO_AUTH_DISCLAIMER, DATA_SYNTHESIS_DISCLAIMER } from '@/domain/types';
import { dataStore } from '@/data/mockStore';
import { jsonError, DISCLAIMER_HEADERS } from './apiResponse';

export interface AuthContext {
  user: User;
  role: UserRole;
  isVendor: boolean;
  isAbbStaff: boolean;
  vendorId?: string;
}

export { DISCLAIMER_HEADERS };


/**
 * Extracts the authorized actor from the incoming request.
 * Prioritizes:
 * 1. Bearer Token Session lookup
 * 2. Header `x-actor-id` or `x-user-id`
 * 3. Header `x-role` (with fallback user match)
 * 4. Query param `actorId` or `userId`
 * 5. Fallback to default operations user (for initial unauthenticated demo UI queries)
 */
export function getAuthorizedActor(request: NextRequest): AuthContext {
  // 1. Bearer token lookup
  const authHeader = request.headers.get('authorization');
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7).trim() : undefined;
  const cookieToken = request.cookies.get('kyc_demo_session')?.value;
  for (const token of new Set([bearerToken, cookieToken].filter((value): value is string => Boolean(value)))) {
    const session = dataStore.getSessionByToken(token);
    if (session) {
      return {
        user: session.user,
        role: session.user.role,
        isVendor: session.user.role === 'VENDOR_REPRESENTATIVE',
        isAbbStaff: session.user.role !== 'VENDOR_REPRESENTATIVE',
        vendorId: session.user.vendorId,
      };
    }
  }

  // 2. Explicit actor ID headers or params
  const actorId =
    request.headers.get('x-actor-id') ||
    request.headers.get('x-user-id') ||
    request.headers.get('x-demo-user-id') ||
    request.nextUrl.searchParams.get('actorId') ||
    request.nextUrl.searchParams.get('userId');

  if (actorId) {
    const matchedUser = dataStore.getUserById(actorId);
    if (matchedUser) {
      return {
        user: matchedUser,
        role: matchedUser.role,
        isVendor: matchedUser.role === 'VENDOR_REPRESENTATIVE',
        isAbbStaff: matchedUser.role !== 'VENDOR_REPRESENTATIVE',
        vendorId: matchedUser.vendorId,
      };
    }
  }

  // 3. Explicit role header override (for testing/persona switching)
  const roleHeader = (request.headers.get('x-role') || request.headers.get('x-demo-user-role')) as UserRole | null;
  if (roleHeader) {
    const matchedUser = dataStore.getUsers().find((u) => u.role === roleHeader);
    if (matchedUser) {
      return {
        user: matchedUser,
        role: matchedUser.role,
        isVendor: matchedUser.role === 'VENDOR_REPRESENTATIVE',
        isAbbStaff: matchedUser.role !== 'VENDOR_REPRESENTATIVE',
        vendorId: matchedUser.vendorId,
      };
    }
  }

  // 4. Default persona: ABB Operations (Elena Rostova)
  const defaultUser = dataStore.getUserById('user-abb-ops') || dataStore.getUsers()[0];
  return {
    user: defaultUser,
    role: defaultUser.role,
    isVendor: defaultUser.role === 'VENDOR_REPRESENTATIVE',
    isAbbStaff: defaultUser.role !== 'VENDOR_REPRESENTATIVE',
    vendorId: defaultUser.vendorId,
  };
}

/**
 * Enforces role-based access control.
 * Returns null if authorized, or a 403 Forbidden NextResponse if denied.
 */
export function requireRole(auth: AuthContext, allowedRoles: UserRole[]): NextResponse | null {
  if (!allowedRoles.includes(auth.role)) {
    return jsonError(
      `Forbidden: Your role (${auth.role}) does not have permission to execute this operation. Required: [${allowedRoles.join(', ')}].`,
      403
    );
  }
  return null;
}

/**
 * Enforces vendor isolation on queries and mutations.
 * If actor is a vendor:
 * - They cannot view or modify data belonging to another vendor.
 * - Any requested vendorId is validated against the actor's authorized vendorId.
 * - If no vendorId is requested, the authorized vendorId is automatically applied.
 */
export function enforceVendorScoping(
  auth: AuthContext,
  requestedVendorId?: string | null
): { effectiveVendorId?: string; errorResponse?: NextResponse } {
  if (auth.isVendor) {
    const authorizedVendorId = auth.vendorId;

    if (!authorizedVendorId) {
      return {
        errorResponse: jsonError(
          'Forbidden: Vendor representative account has no assigned vendor organization.',
          403
        ),
      };
    }

    // If an explicit vendorId was provided, it must match exactly
    if (requestedVendorId && requestedVendorId !== authorizedVendorId) {
      return {
        errorResponse: jsonError(
          `Forbidden: You are not authorized to access or mutate records belonging to vendor "${requestedVendorId}". Access restricted to "${authorizedVendorId}".`,
          403
        ),
      };
    }

    // Force effective vendorId to the authenticated vendor
    return { effectiveVendorId: authorizedVendorId };
  }

  // ABB Staff can see across all vendors, or scope to requested vendor
  return { effectiveVendorId: requestedVendorId || undefined };
}
