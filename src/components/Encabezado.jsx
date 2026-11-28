import { Grape, LogOut } from 'lucide-react'
import { useAuth } from '../context/useAuth.js'

// En el celular ocupa dos filas: identidad y salida arriba; indicadores abajo.
export default function Encabezado({ titulo, subtitulo, children }) {
  const { cerrarSesion } = useAuth()

  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 sm:px-6 sm:py-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-vino-700 text-white sm:size-10">
          <Grape className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-sm font-semibold sm:text-base">
            {titulo}
          </h1>
          {subtitulo && (
            <p className="truncate text-xs text-stone-500 sm:text-sm">
              {subtitulo}
            </p>
          )}
        </div>
        {children && (
          <div className="order-last flex w-full min-w-0 flex-wrap items-center gap-x-3 gap-y-1 md:order-none md:w-auto">
            {children}
          </div>
        )}
        <button
          type="button"
          className="boton-secundario min-w-11 shrink-0"
          onClick={cerrarSesion}
          title="Cerrar Sesión"
        >
          <LogOut className="size-4" />
          <span className="sr-only sm:not-sr-only">Cerrar Sesión</span>
        </button>
      </div>
    </header>
  )
}
