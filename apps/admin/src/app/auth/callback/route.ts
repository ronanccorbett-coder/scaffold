/** Google sends people back here with a one-time code, which we swap for a session. */
import { NextResponse, type NextRequest } from 'next/server';

import { supabaseServer } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const home = new URL('/', request.url);
  if (!code) return NextResponse.redirect(new URL('/login', request.url));

  const supabase = await supabaseServer();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(new URL('/login?error=1', request.url));
  // The home page sends them on to /mfa or /no-access as needed.
  return NextResponse.redirect(home);
}
