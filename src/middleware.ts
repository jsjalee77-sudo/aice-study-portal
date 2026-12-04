import { NextRequest, NextResponse } from 'next/server';
import { COOKIE_NAME, verifyToken } from '@/lib/auth';

const PROTECTED_PREFIXES = ['/board', '/exam', '/admin'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  const token = request.cookies.get(COOKIE_NAME)?.value;
  const user = token ? await verifyToken(token) : null;

  if (!user) {
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    if (user.role !== 'ADMIN') {
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  if (
    pathname === '/board' ||
    pathname.startsWith('/board/') ||
    pathname === '/exam' ||
    pathname.startsWith('/exam/')
  ) {
    if (user.role === 'PENDING') {
      return NextResponse.redirect(new URL('/pending', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/board/:path*', '/exam/:path*', '/admin/:path*'],
};
