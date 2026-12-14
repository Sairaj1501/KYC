import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { getAuthorizedActor, enforceVendorScoping } from '@/lib/authGuard';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const auth = getAuthorizedActor(request);
    const { searchParams } = new URL(request.url);
    const requestedVendorId = searchParams.get('vendorId') || undefined;

    const { effectiveVendorId, errorResponse } = enforceVendorScoping(auth, requestedVendorId);
    if (errorResponse) {
      return errorResponse;
    }

    const leadTimes = dataStore.getComponentLeadTimesReport();
    const samples = dataStore.getLeadTimeSamples({ vendorId: effectiveVendorId });

    return jsonSuccess({
      leadTimes: effectiveVendorId
        ? leadTimes.filter((lt) => {
            const vendor = dataStore.getVendorById(effectiveVendorId);
            return vendor && lt.vendorName.toLowerCase().includes(vendor.name.toLowerCase().split(' ')[0]);
          })
        : leadTimes,
      samples,
    });
  } catch (error) {
    console.error('Failed to get component lead time reports:', error);
    return jsonError('Could not calculate component lead time history.', 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = getAuthorizedActor(request);
    const body = await request.json();
    const {
      materialNumber,
      productShortName,
      vendorId,
      vendorName,
      deliveryTransactionId,
      orderDate,
      deliveryDate,
      actualLeadTimeDays,
      plannedLeadTimeDays,
      varianceDays,
    } = body;

    if (!materialNumber || !vendorId || !orderDate || !deliveryDate) {
      return jsonError('materialNumber, vendorId, orderDate, and deliveryDate are required.', 400);
    }

    // Vendor scoping check
    if (auth.isVendor && vendorId !== auth.vendorId) {
      return jsonError('Forbidden: Cannot record lead time samples for other vendors.', 403);
    }

    const sample = dataStore.recordLeadTimeSample({
      materialNumber,
      productShortName: productShortName || 'Industrial Component',
      vendorId,
      vendorName: vendorName || 'Authorized Vendor',
      deliveryTransactionId: deliveryTransactionId || `dt-${Date.now()}`,
      orderDate,
      deliveryDate,
      actualLeadTimeDays: actualLeadTimeDays ?? 30,
      plannedLeadTimeDays: plannedLeadTimeDays ?? 30,
      varianceDays: varianceDays ?? 0,
    });

    return jsonSuccess(sample, undefined, 201);
  } catch (error) {
    console.error('Failed to record lead time sample:', error);
    return jsonError('Could not record lead time sample.', 500);
  }
}

