import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebaseAdmin';

export const runtime = 'nodejs';

function getBearerToken(request: NextRequest): string | null {
  const authHeader = request.headers.get('authorization') ?? request.headers.get('Authorization');
  if (!authHeader) return null;

  const [scheme, token] = authHeader.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) return null;
  return token;
}

export async function GET(request: NextRequest) {
  const token = getBearerToken(request);
  if (!token) {
    return NextResponse.json({ error: 'Missing bearer token' }, { status: 401 });
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const hasAdminClaim = decoded.admin === true;
    const adminDoc = await adminDb.collection('admins').doc(decoded.uid).get();
    const hasAdminDoc = adminDoc.exists;

    return NextResponse.json({
      uid: decoded.uid,
      email: decoded.email ?? null,
      hasAdminClaim,
      hasAdminDoc,
      isAdmin: hasAdminClaim || hasAdminDoc,
      tokenProjectId: decoded.aud ?? null,
      clientProjectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? null,
      adminProjectId: process.env.FIREBASE_PROJECT_ID ?? null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid or expired token';
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
