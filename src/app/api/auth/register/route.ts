import { jsonError } from '@/lib/apiResponse';

export async function POST() {
  return jsonError('Self-service registration is disabled. Only the two provisioned demo accounts are available.', 403);
}

