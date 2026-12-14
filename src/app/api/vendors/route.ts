import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { getAuthorizedActor, requireRole } from '@/lib/authGuard';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = getAuthorizedActor(request);
  let vendors = dataStore.getVendors();
  const allLines = dataStore.getMaterialLines();

  // If vendor representative, only return their own vendor organization
  if (auth.isVendor && auth.vendorId) {
    vendors = vendors.filter((v) => v.id === auth.vendorId);
  }

  // Enhance each vendor with their assigned line count and PO references
  const enriched = vendors.map((v) => {
    const lines = allLines.filter((l) => l.vendorId === v.id);
    const poNumbers = Array.from(new Set(lines.map((l) => l.poNumber)));
    const openConcerns = lines.filter((l) => l.hasOpenConcern).length;
    const completedCount = lines.filter((l) => l.status === 'COMPLETED').length;
    const totalOrdered = lines.reduce((acc, l) => acc + l.orderedQuantity, 0);
    const totalDelivered = lines.reduce((acc, l) => acc + l.confirmedDeliveredQuantity, 0);

    return {
      ...v,
      assignedLinesCount: lines.length,
      assignedPoCount: poNumbers.length,
      assignedPoNumbers: poNumbers,
      openConcernsCount: openConcerns,
      completedLinesCount: completedCount,
      totalOrderedQuantity: totalOrdered,
      totalDeliveredQuantity: totalDelivered,
    };
  });

  return jsonSuccess(enriched);
}

export async function POST(request: NextRequest) {
  try {
    const auth = getAuthorizedActor(request);
    const roleError = requireRole(auth, ['ABB_OPERATIONS', 'ABB_ADMIN']);
    if (roleError) {
      return roleError;
    }

    const body = await request.json();
    if (!body.name || !body.code || !body.email) {
      return jsonError('Vendor code, name, and email are required.', 400);
    }
    const vendor = dataStore.registerVendor(body, auth.user.id);
    return jsonSuccess(vendor, undefined, 201);
  } catch {
    return jsonError('Invalid request payload.', 400);
  }
}

