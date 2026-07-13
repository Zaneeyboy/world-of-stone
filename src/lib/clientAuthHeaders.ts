import { auth } from '@/lib/firebase';

export async function getFirebaseAuthHeaders(forceRefresh = false): Promise<HeadersInit> {
  if (!auth?.currentUser) {
    throw new Error('You must be signed in to perform this action.');
  }

  const token = await auth.currentUser.getIdToken(forceRefresh);
  return {
    Authorization: `Bearer ${token}`,
  };
}
