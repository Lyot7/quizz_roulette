import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  // Skip middleware for Socket.IO paths
  if (request.nextUrl.pathname.startsWith('/api/socket')) {
    return NextResponse.next();
  }

  return NextResponse.next();
}

// Specify which paths should trigger this middleware
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api/socket (Socket.IO endpoints)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api/socket|_next/static|_next/image|favicon.ico).*)',
  ],
}; 