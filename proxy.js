import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'

export async function proxy(request) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            request.cookies.set(name, value, options))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options))
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const path = request.nextUrl.pathname

  // getUser() puede haber renovado la sesión: sin copiar esas cookies a la
  // redirección, la persona quedaría desconectada.
  function redirigir(destino) {
    const res = NextResponse.redirect(new URL(destino, request.url))
    supabaseResponse.cookies.getAll().forEach(c => res.cookies.set(c))
    return res
  }

  // Sin sesión → login
  if (!user && path.startsWith('/dashboard')) {
    return redirigir('/login')
  }

  // Quien ya ingresó abre la página y cae en su panel, como una app. Con ?web=1
  // (enlace "Ver la página web") igual puede ver la página pública.
  const aSuPanel = (path === '/' && !request.nextUrl.searchParams.has('web')) || path === '/login'

  // Con sesión: verificar ROL según la ruta
  if (user && (aSuPanel || path.startsWith('/dashboard'))) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('rol')
      .eq('id', user.id)
      .single()

    const rol = profile?.rol

    if (aSuPanel) {
      // Sin rol no hay panel al que ir: se queda en la página pública.
      return rol ? redirigir(`/dashboard/${['admin', 'coach'].includes(rol) ? rol : 'alumno'}`) : supabaseResponse
    }

    // /dashboard/admin → solo admin
    if (path.startsWith('/dashboard/admin') && rol !== 'admin') {
      const destino = rol === 'coach' ? '/dashboard/coach' : '/dashboard/alumno'
      return redirigir(destino)
    }

    // /dashboard/coach → solo coaches: la administración tiene las mismas pantallas en su panel
    if (path.startsWith('/dashboard/coach') && rol !== 'coach') {
      return redirigir(rol === 'admin' ? '/dashboard/admin' : '/dashboard/alumno')
    }

    // /dashboard/alumno → solo alumnas: el equipo vuelve a su panel
    if (path.startsWith('/dashboard/alumno') && ['admin', 'coach'].includes(rol)) {
      return redirigir(`/dashboard/${rol}`)
    }
  }

  return supabaseResponse
}

export const config = {
  // Las fotos e íconos no pasan por acá: así una visita no consulta la sesión por cada imagen.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpe?g|webp|svg|ico)$).*)'],
}
