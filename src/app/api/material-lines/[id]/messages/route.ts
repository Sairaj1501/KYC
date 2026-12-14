import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { getAuthorizedActor } from '@/lib/authGuard';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = getAuthorizedActor(request);
  const line = dataStore.getMaterialLineById(params.id);
  if (!line) {
    return jsonError(`Material line not found with ID: ${params.id}`, 404);
  }

  if (auth.isVendor && line.vendorId !== auth.vendorId) {
    return jsonError('Forbidden: Cannot view messages on material line of another vendor.', 403);
  }

  const messages = dataStore.getChatMessages(params.id);
  return jsonSuccess(messages);
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = getAuthorizedActor(request);
    const line = dataStore.getMaterialLineById(params.id);
    if (!line) {
      return jsonError(`Material line not found with ID: ${params.id}`, 404);
    }

    if (auth.isVendor && line.vendorId !== auth.vendorId) {
      return jsonError('Forbidden: Cannot send messages on material line of another vendor.', 403);
    }

    const body = await request.json();
    const { message } = body;

    if (!message || !message.trim()) {
      return jsonError('Message content cannot be empty.', 400);
    }

    const result = dataStore.sendChatMessage({
      materialLineId: params.id,
      message,
      actorId: auth.user.id,
    });

    if (!result.success) {
      return jsonError(result.error || 'Failed to send message.', 400);
    }

    return jsonSuccess(result.message, undefined, 201);
  } catch {
    return jsonError('Invalid request format.', 400);
  }
}

