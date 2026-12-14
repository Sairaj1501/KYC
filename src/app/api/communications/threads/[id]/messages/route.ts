import { NextRequest } from 'next/server';
import { dataStore } from '@/data/mockStore';
import { jsonSuccess, jsonError } from '@/lib/apiResponse';
import { getAuthorizedActor } from '@/lib/authGuard';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = getAuthorizedActor(request);
    const threadId = params.id;
    const body = await request.json();
    const { message, attachments } = body;

    if (!message || !message.trim()) {
      return jsonError('Non-empty message is required.', 400);
    }

    const thread = dataStore.getGeneralThreads().find((t) => t.id === threadId);
    if (!thread) {
      return jsonError('Conversation thread not found.', 404);
    }

    // Backend vendor isolation: Vendor representative can only post to threads of their own organization
    if (auth.isVendor && thread.vendorId !== auth.vendorId) {
      return jsonError(
        `Forbidden: You cannot transmit messages in threads of another vendor.`,
        403
      );
    }

    const res = dataStore.sendGeneralMessage({
      threadId,
      senderId: auth.user.id,
      message,
      attachments,
    });

    if (!res.success) {
      return jsonError(res.error || 'Failed to send message.', 400);
    }

    return jsonSuccess(res.message);
  } catch (error) {
    console.error('Failed to send conversation message:', error);
    return jsonError('Message transmission failed.', 500);
  }
}

