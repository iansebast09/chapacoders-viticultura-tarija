import {
  CalendarClock,
  Container,
  LayoutDashboard,
  Map,
  Menu,
  Route,
  Scale,
  ScrollText,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

const SECCIONES = [
  { clave: 'panel', texto: 'Panel de vendimia', Icono: LayoutDashboard },
  { clave: 'mapa', texto: 'Mapa y viñedos', Icono: Map },
  { clave: 'convocatorias', texto: 'Convocatorias', Icono: ScrollText },
  { clave: 'fichas', texto: 'Fichas y turnos', Icono: CalendarClock },
  { clave: 'recepcion', texto: 'Recepción y pesaje', Icono: Scale },
  { clave: 'tanques', texto: 'Tanques', Icono: Container },
  { clave: 'trazabilidad', texto: 'Trazabilidad', Icono: Route },
]

function Opciones({ activa, onElegir }) {
  return (
    <nav aria-label="Secciones">
      <ul className="space-y-1 p-3">
        {SECCIONES.map(({ clave, texto, Icono }) => (
          <li key={clave}>
            <button
              type="button"
              aria-current={activa === clave ? 'page' : undefined}
              onClick={() => onElegir(clave)}
              className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                activa === clave
                  ? 'bg-vino-700 text-white'
                  : 'text-stone-700 hover:bg-vino-50'
              }`}
            >
              <Icono className="size-5 shrink-0" />
              {texto}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

// Menú del celular como panel deslizante sobre un <dialog>
function Cajon({ activa, onElegir, onCerrar }) {
  const dialogo = useRef(null)

  useEffect(() => {
    const elemento = dialogo.current
    if (!elemento.open) elemento.showModal()
    return () => elemento.close()
  }, [])

  return (
    <dialog
      ref={dialogo}
      aria-label="Menú"
      onCancel={(evento) => {
        evento.preventDefault()
        onCerrar()
      }}
      // Un clic en el fondo oscuro cierra el menú
      onClick={(evento) => {
        if (evento.target === dialogo.current) onCerrar()
      }}
      className="m-0 h-dvh max-h-dvh w-72 max-w-[85vw] bg-white p-0 shadow-2xl backdrop:bg-black/50"
    >
      <div className="h-full overflow-y-auto">
        <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
          <p className="font-semibold">Menú</p>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar menú"
            className="cursor-pointer rounded-lg p-2 hover:bg-stone-100"
          >
            <X className="size-5" />
          </button>
        </div>
        <Opciones activa={activa} onElegir={onElegir} />
      </div>
    </dialog>
  )
}

// Lateral fijo en escritorio; en pantallas chicas se abre con un botón.
export default function MenuLateral({ activa, onElegir }) {
  const [abierto, setAbierto] = useState(false)
  const actual = SECCIONES.find((s) => s.clave === activa)

  return (
    <>
      <div className="flex items-center gap-3 border-b border-stone-200 bg-white px-4 py-2 lg:hidden">
        <button
          type="button"
          className="boton-secundario"
          aria-expanded={abierto}
          onClick={() => setAbierto(true)}
        >
          <Menu className="size-4" />
          Menú
        </button>
        <span className="truncate text-sm font-semibold">{actual.texto}</span>
      </div>

      <aside className="hidden w-60 shrink-0 border-r border-stone-200 bg-white lg:block lg:overflow-y-auto">
        <Opciones activa={activa} onElegir={onElegir} />
      </aside>

      {abierto && (
        <Cajon
          activa={activa}
          onElegir={(clave) => {
            setAbierto(false)
            onElegir(clave)
          }}
          onCerrar={() => setAbierto(false)}
        />
      )}
    </>
  )
}
