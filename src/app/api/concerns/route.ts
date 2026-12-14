import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { getAuthorizedActor, enforceVendorScoping } from '@/lib/authGuard';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = getAuthorizedActor(request);
  const { searchParams } = new URL(request.url);
  const requestedVendorId = searchParams.get('vendorId') || undefined;
  const status = searchParams.get('status') || undefined;
  const scope = searchParams.get('scope') || undefined;
  const category = searchParams.get('category') || undefined;
  const search = searchParams.get('search') || undefined;

  const { effectiveVendorId, errorResponse } = enforceVendorScoping(auth, requestedVendorId);
  if (errorResponse) {
    return errorResponse;
  }

  const concerns = dataStore.getConcerns({
    vendorId: effectiveVendorId,
    status,
    scope,
    category,
    search,
  });
  return jsonSuccess(concerns);
}

export async function POST(request: NextRequest) {
  try {
    const auth = getAuthorizedActor(request);
    const body = await request.json();
    const {
      materialLineId,
      scope,
      category,
      severity,
      title,
      description,
      expectedResolutionDate,
      requestedDateRevision,
      requestedPartialDelivery,
      requestedPartialQuantity,
      attachedEvidence,
    } = body;

    const isGeneral = scope === 'GENERAL' || (!materialLineId && scope !== 'PO_SPECIFIC');

    if (!title || !description || !expectedResolutionDate) {
      return jsonError('Title, description, and expectedResolutionDate are required.', 400);
    }

    if (!isGeneral) {
      if (!materialLineId) {
        return jsonError('materialLineId is required for PO-specific exception tickets.', 400);
      }

      const line = dataStore.getMaterialLineById(materialLineId);
      if (!line) {
        return jsonError(`Material line not found with ID: ${materialLineId}`, 404);
      }

      if (auth.isVendor && line.vendorId !== auth.vendorId) {
        return jsonError(
          `Forbidden: You cannot report concerns on material line "${line.materialNumber}". It belongs to another vendor.`,
          403
        );
      }
    }

    const result = dataStore.reportConcern({
      materialLineId: isGeneral ? undefined : materialLineId,
      scope: isGeneral ? 'GENERAL' : 'PO_SPECIFIC',
      category: category || 'OTHER',
      severity: severity || 'MEDIUM',
      title,
      description,
      expectedResolutionDate,
      requestedDateRevision,
      requestedPartialDelivery: Boolean(requestedPartialDelivery),
      requestedPartialQuantity: requestedPartialQuantity ? Number(requestedPartialQuantity) : undefined,
      attachedEvidence: Array.isArray(attachedEvidence) ? attachedEvidence : attachedEvidence ? [attachedEvidence] : [],
      actorId: auth.user.id,
    });

    if (!result.success) {
      return jsonError(result.error || 'Failed to report concern.', 400);
    }

    return jsonSuccess(result.concern, undefined, 201);
  } catch (error) {
    console.error('Error reporting concern:', error);
    return jsonError('Invalid request format.', 400);
  }
}
