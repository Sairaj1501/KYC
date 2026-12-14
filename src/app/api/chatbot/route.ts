import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { getAuthorizedActor, enforceVendorScoping } from '@/lib/authGuard';

export async function POST(request: NextRequest) {
  try {
    const auth = getAuthorizedActor(request);
    const body = await request.json();
    const { query, vendorId } = body;

    if (!query || !query.trim()) {
      return jsonError('Question query is required.', 400);
    }

    const { effectiveVendorId, errorResponse } = enforceVendorScoping(auth, vendorId);
    if (errorResponse) {
      return errorResponse;
    }

    const answer = dataStore.queryProcurementBot(query, effectiveVendorId);
    return jsonSuccess(answer);
  } catch (error) {
    console.error('Procurement chatbot failure:', error);
    return jsonError('Chatbot service error.', 500);
  }
}

