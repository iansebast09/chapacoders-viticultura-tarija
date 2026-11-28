import { Map, NotebookPen, Truck } from 'lucide-react'

const PESTANAS = [
  { clave: 'parcelas', texto: 'Parcelas', Icono: Map },
  { clave: 'bitacora', texto: 'Bitácora', Icono: NotebookPen },
  { clave: 'convocatorias', texto: 'Convocatorias', Icono: Truck },
]

// Barra fija abajo en el celular; pestañas arriba desde pantallas medianas.
export default function NavegacionProductor({ activa, onCambiar }) {
  const boton = ({ clave, texto, Icono }, estilo, icono) => (
    <button
      key={clave}
      type="button"
      aria-current={activa === clave ? 'page' : undefined}
      onClick={() => onCambiar(clave)}
      className={`cursor-pointer items-center justify-center font-medium ${estilo} ${
        activa === clave
          ? 'border-vino-700 text-vino-800'
          : 'border-transparent text-stone-500 hover:text-stone-900'
      }`}
    >
      <Icono className={icono} />
      {texto}
    </button>
  )

  return (
    <>
      <div className="sticky top-0 z-30 hidden border-b border-stone-200 bg-white md:block">
        <nav aria-label="Secciones" className="mx-auto flex max-w-7xl gap-2 px-6">
          {PESTANAS.map((p) =>
            boton(p, 'flex gap-2 border-b-2 px-4 py-4 text-sm', 'size-5'),
          )}
        </nav>
      </div>

      <nav
        aria-label="Secciones"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {PESTANAS.map((p) =>
          boton(p, 'flex min-h-16 flex-col gap-1 border-t-2 text-xs', 'size-6'),
        )}
      </nav>
    </>
  )
}
