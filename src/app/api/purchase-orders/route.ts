import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess } from '@/lib/apiResponse';
import { getAuthorizedActor } from '@/lib/authGuard';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = getAuthorizedActor(request);
  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || undefined;

  let pos = dataStore.getPurchaseOrders();
  const allLines = dataStore.getMaterialLines(
    auth.isVendor ? { vendorId: auth.vendorId } : undefined
  );

  // If vendor, only include purchase orders that have lines assigned to them
  if (auth.isVendor) {
    const authorizedPoIds = new Set(allLines.map((l) => l.poId));
    const authorizedPoNums = new Set(allLines.map((l) => l.poNumber.toUpperCase()));
    pos = pos.filter((p) => authorizedPoIds.has(p.id) || authorizedPoNums.has(p.poNumber.toUpperCase()));
  }

  let enriched = pos.map((po) => {
    const lines = allLines.filter((l) => l.poId === po.id || l.poNumber.toUpperCase() === po.poNumber.toUpperCase());
    const vendors = Array.from(new Set(lines.map((l) => l.vendorName)));
    const totalOrdered = lines.reduce((acc, l) => acc + l.orderedQuantity, 0);
    const totalDelivered = lines.reduce((acc, l) => acc + l.confirmedDeliveredQuantity, 0);
    const totalRemaining = lines.reduce((acc, l) => acc + l.sourceRemainingQuantity, 0);
    const completionPct = totalOrdered > 0 ? Math.round((totalDelivered / totalOrdered) * 100) : 0;

    return {
      ...po,
      lines,
      assignedVendors: vendors,
      totalOrderedQuantity: totalOrdered,
      totalDeliveredQuantity: totalDelivered,
      totalRemainingQuantity: totalRemaining,
      completionPercentage: completionPct,
    };
  });

  if (search) {
    const q = search.toLowerCase().trim();
    enriched = enriched.filter((po) => {
      const matchPo = po.poNumber.toLowerCase().includes(q) || po.buyerName.toLowerCase().includes(q);
      const matchVendors = po.assignedVendors.some((v) => v.toLowerCase().includes(q));
      const matchLines = po.lines.some(
        (l) =>
          l.materialNumber.toLowerCase().includes(q) ||
          l.productShortName.toLowerCase().includes(q) ||
          l.itemNumber.includes(q) ||
          l.vendorName.toLowerCase().includes(q) ||
          (l.documentDate && l.documentDate.includes(q))
      );
      return matchPo || matchVendors || matchLines;
    });
  }

  return jsonSuccess(enriched);
}

