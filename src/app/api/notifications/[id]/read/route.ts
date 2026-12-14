import { NextRequest, NextResponse } from 'next/server';
import { dataStore } from '@/data/mockStore';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const success = dataStore.markNotificationAsRead(params.id);
    return NextResponse.json({ success });
  } catch (error) {
    console.error('Failed to mark notification read:', error);
    return NextResponse.json(
      { success: false, error: 'Could not update notification state.' },
      { status: 500 }
    );
  }
}
