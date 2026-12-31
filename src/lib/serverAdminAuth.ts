import 'server-only';
import { NextRequest } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebaseAdmin';

interface AdminAuthResult {
  ok: boolean;
  status: number;
  error?: string;
  uid?: string;
  email?: string;
}

function getBearerToken(request: NextRequest): string | null {
  const authHeader = request.headers.get('authorization') ?? request.headers.get('Authorization');
  if (!authHeader) return null;

  const [scheme, token] = authHeader.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) return null;
  return token;
}

/** Checks a Firebase ID token and confirms the user is an admin (custom claim or admins/{uid} doc). */
export async function verifyAdminToken(token: string | null | undefined): Promise<AdminAuthResult> {
  if (!token) {
    return { ok: false, status: 401, error: 'Missing bearer token' };
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const hasAdminClaim = decoded.admin === true;

    let hasAdminDoc = false;
    if (!hasAdminClaim) {
      const adminDoc = await adminDb.collection('admins').doc(decoded.uid).get();
      hasAdminDoc = adminDoc.exists;
    }

    if (!hasAdminClaim && !hasAdminDoc) {
      return { ok: false, status: 403, error: 'Admin access required' };
    }

    return {
      ok: true,
      status: 200,
      uid: decoded.uid,
      email: decoded.email,
    };
  } catch {
    return { ok: false, status: 401, error: 'Invalid or expired token' };
  }
}

export async function verifyAdminRequest(request: NextRequest): Promise<AdminAuthResult> {
  return verifyAdminToken(getBearerToken(request));
}
