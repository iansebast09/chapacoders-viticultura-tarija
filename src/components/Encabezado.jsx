import { Grape, LogOut } from 'lucide-react'
import { useAuth } from '../context/useAuth.js'

export default function Encabezado({ titulo, subtitulo, children }) {
  const { cerrarSesion } = useAuth()

  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-vino-700 text-white">
            <Grape className="size-5" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold">{titulo}</h1>
            {subtitulo && (
              <p className="truncate text-sm text-stone-500">{subtitulo}</p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {children}
          <button type="button" className="boton-secundario" onClick={cerrarSesion}>
            <LogOut className="size-4" />
            Cerrar Sesión
          </button>
        </div>
      </div>
    </header>
  )
}
