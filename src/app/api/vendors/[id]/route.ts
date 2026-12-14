import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const vendor = dataStore.getVendorById(params.id);
  if (!vendor) {
    return jsonError(`Vendor not found with identifier: ${params.id}`, 404);
  }

  // Authoritative consolidated portfolio of all material lines assigned to this vendor across ALL POs
  const assignedLines = dataStore.getMaterialLines({ vendorId: vendor.id });
  const uniquePoNumbers = Array.from(new Set(assignedLines.map((l) => l.poNumber)));

  const deliveryTxs = dataStore.getDeliveryTransactions({ vendorId: vendor.id });
  const concerns = dataStore.getConcerns({ vendorId: vendor.id });

  return jsonSuccess({
    vendor,
    portfolio: assignedLines,
    assignedPoNumbers: uniquePoNumbers,
    recentDeliveries: deliveryTxs.slice(0, 5),
    concerns: concerns.slice(0, 5),
    totalAssignedLines: assignedLines.length,
    activePoCount: uniquePoNumbers.length,
  });
}
