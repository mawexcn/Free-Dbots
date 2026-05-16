import { createServerClient, parseRequestUrl } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database } from './lib/database.types'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Refresh session if needed
  await supabase.auth.getSession()

  // Protected routes
  const protectedRoutes = ['/dashboard', '/trading', '/bots', '/account', '/markets', '/analysis', '/futures-analysis', '/copy-trading', '/digit-predictions']
  
  const { pathname } = request.nextUrl
  
  if (protectedRoutes.some(route => pathname.startsWith(route))) {
    const { data } = await supabase.auth.getUser()
    
    if (!data.user) {
      return NextResponse.redirect(new URL('/auth/login', request.url))
    }
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icon.*).*)',
  ],
}
