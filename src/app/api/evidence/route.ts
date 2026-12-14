import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { getAuthorizedActor, enforceVendorScoping } from '@/lib/authGuard';
import { EvidenceEntityType, EvidenceVerificationStatus } from '@/domain/types';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = getAuthorizedActor(request);
  const { searchParams } = new URL(request.url);
  const requestedVendorId = searchParams.get('vendorId') || undefined;
  const entityType = (searchParams.get('entityType') as EvidenceEntityType) || undefined;
  const entityId = searchParams.get('entityId') || undefined;
  const materialLineId = searchParams.get('materialLineId') || undefined;
  const poNumber = searchParams.get('poNumber') || undefined;
  const verificationStatus = (searchParams.get('verificationStatus') as EvidenceVerificationStatus) || undefined;

  const { effectiveVendorId, errorResponse } = enforceVendorScoping(auth, requestedVendorId);
  if (errorResponse) {
    return errorResponse;
  }

  const evidence = dataStore.getEvidenceMetadata({
    entityType,
    entityId,
    materialLineId,
    poNumber,
    verificationStatus,
    vendorId: effectiveVendorId,
  });

  return jsonSuccess(evidence);
}

export async function POST(request: NextRequest) {
  try {
    const auth = getAuthorizedActor(request);
    const body = await request.json();
    const {
      entityType,
      entityId,
      materialLineId,
      poNumber,
      fileName,
      fileSizeBytes,
      mimeType,
      sha256Hash,
      notes,
      storageUri,
    } = body;

    if (!entityType || !entityId || !fileName || !fileSizeBytes || !mimeType || !sha256Hash) {
      return jsonError('entityType, entityId, fileName, fileSizeBytes, mimeType, and sha256Hash are mandatory.', 400);
    }

    // Backend vendor isolation: verify materialLineId belongs to authorized vendor
    if (auth.isVendor && materialLineId) {
      const line = dataStore.getMaterialLineById(materialLineId);
      if (line && line.vendorId !== auth.vendorId) {
        return jsonError(
          `Forbidden: Cannot record evidence for material line "${line.materialNumber}" belonging to another vendor.`,
          403
        );
      }
    }

    const result = dataStore.recordEvidenceMetadata({
      entityType,
      entityId,
      materialLineId,
      poNumber,
      fileName,
      fileSizeBytes,
      mimeType,
      sha256Hash,
      notes,
      storageUri,
      actorId: auth.user.id,
    });

    if (!result.success) {
      return jsonError(result.error || 'Failed to record evidence metadata.', 400);
    }

    return jsonSuccess(result.evidence, undefined, 201);
  } catch {
    return jsonError('Invalid request format.', 400);
  }
}
