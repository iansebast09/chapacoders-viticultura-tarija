import { LoaderCircle, TriangleAlert } from 'lucide-react'
import { useAuth } from './context/useAuth.js'
import { supabaseConfigurado } from './lib/supabase.js'
import AuthPage from './pages/AuthPage.jsx'
import BodegaDashboard from './pages/BodegaDashboard.jsx'
import ProductorDashboard from './pages/ProductorDashboard.jsx'

function PantallaCentrada({ children }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      {children}
    </main>
  )
}

function App() {
  const {
    session,
    perfil,
    errorPerfil,
    cargando,
    cerrarSesion,
    reintentarPerfil,
  } = useAuth()

  if (!supabaseConfigurado) {
    return (
      <PantallaCentrada>
        <TriangleAlert className="size-10 text-amber-600" />
        <h1 className="text-xl font-semibold">Falta configurar Supabase</h1>
        <p className="max-w-md text-sm text-stone-600">
          Crea el archivo <code className="font-semibold">.env.local</code> en la
          raíz del proyecto con <code>VITE_SUPABASE_URL</code> y{' '}
          <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>, y reinicia{' '}
          <code>npm run dev</code>.
        </p>
      </PantallaCentrada>
    )
  }

  if (cargando) {
    return (
      <PantallaCentrada>
        <LoaderCircle className="size-8 animate-spin text-vino-700" />
        <p className="text-sm text-stone-600">Cargando…</p>
      </PantallaCentrada>
    )
  }

  if (!session) return <AuthPage />

  // Redirección según el rol guardado en public.perfiles
  if (perfil?.rol === 'productor') return <ProductorDashboard key={perfil.id} />
  if (perfil?.rol === 'bodega') return <BodegaDashboard key={perfil.id} />

  return (
    <PantallaCentrada>
      <TriangleAlert className="size-10 text-amber-600" />
      <h1 className="text-xl font-semibold">No pudimos cargar tu perfil</h1>
      <p className="max-w-md text-sm text-stone-600">
        {errorPerfil || 'Tu cuenta no tiene un rol válido.'}
      </p>
      <div className="flex gap-3">
        <button type="button" className="boton-primario" onClick={reintentarPerfil}>
          Reintentar
        </button>
        <button type="button" className="boton-secundario" onClick={cerrarSesion}>
          Cerrar Sesión
        </button>
      </div>
    </PantallaCentrada>
  )
}

export default App
