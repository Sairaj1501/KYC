import { NextResponse } from 'next/server';
import { DEMO_AUTH_DISCLAIMER, DATA_SYNTHESIS_DISCLAIMER } from '@/domain/types';

export const DISCLAIMER_HEADERS: Record<string, string> = {
  'X-Prototype-Auth-Disclaimer': DEMO_AUTH_DISCLAIMER,
  'X-Synthetic-Data-Disclaimer': DATA_SYNTHESIS_DISCLAIMER,
  'X-Content-Type-Options': 'nosniff',
};

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  meta?: Record<string, unknown>;
}

export function jsonSuccess<T>(data: T, meta?: Record<string, unknown>, status = 200, extraHeaders?: HeadersInit) {
  return NextResponse.json({ success: true, data, meta }, {
    status,
    headers: { ...DISCLAIMER_HEADERS, ...extraHeaders },
  });
}

export function jsonError(error: string, status = 400, extraHeaders?: HeadersInit) {
  return NextResponse.json({ success: false, error }, {
    status,
    headers: { ...DISCLAIMER_HEADERS, ...extraHeaders },
  });
}

