import { NextRequest, NextResponse } from 'next/server';
import { passcodeMatches } from '@/lib/server-auth';
import { REGISTRATION } from '@/lib/constants';

export async function POST(request: NextRequest) {
  if (!REGISTRATION.open) {
    return NextResponse.json({ success: false, closed: true, error: 'Registration is closed.' }, { status: 403 });
  }
  const { passcode } = await request.json().catch(() => ({}));
  if (!passcodeMatches(passcode)) {
    return NextResponse.json({ success: false, error: 'That password isn’t right.' }, { status: 401 });
  }
  return NextResponse.json({ success: true });
}
