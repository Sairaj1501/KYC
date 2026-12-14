import { jsonSuccess } from '@/lib/apiResponse';
import { dataStore } from '@/data/mockStore';

export async function POST() {
  dataStore.reset();
  return jsonSuccess({ message: 'Database reset to initial demo seeds.' });
}
