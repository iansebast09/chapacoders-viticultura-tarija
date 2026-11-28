// Pestañas arriba en escritorio y abajo en el celular. `children` es la acción
// principal opcional, que acompaña a las pestañas.
export default function BarraPestanas({ pestanas, activa, onCambiar, children }) {
  return (
    <div className="sm:sticky sm:top-0 sm:z-30 sm:border-b sm:border-stone-200 sm:bg-white">
      <div className="mx-auto max-w-7xl sm:flex sm:items-center sm:justify-between sm:gap-3 sm:px-6">
        <nav
          aria-label="Secciones"
          className="fixed inset-x-0 bottom-0 z-30 flex border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)] sm:static sm:border-0 sm:pb-0"
        >
          {pestanas.map(({ clave, texto, Icono, contador = 0 }) => (
            <button
              key={clave}
              type="button"
              aria-current={activa === clave ? 'page' : undefined}
              onClick={() => onCambiar(clave)}
              className={`flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1 border-t-2 px-1 py-2 text-center text-[0.7rem] leading-tight font-medium sm:flex-none sm:flex-row sm:border-t-0 sm:border-b-2 sm:px-3 sm:py-4 sm:text-sm lg:px-4 ${
                activa === clave
                  ? 'border-vino-700 text-vino-800'
                  : 'border-transparent text-stone-500 hover:text-stone-900'
              }`}
            >
              <span className="relative">
                <Icono className="size-5" />
                {contador > 0 && (
                  <span className="absolute -top-2 -right-3 min-w-5 rounded-full bg-red-600 px-1 text-center text-[0.7rem] leading-5 font-bold text-white">
                    {contador > 99 ? '99+' : contador}
                    <span className="sr-only"> pendientes</span>
                  </span>
                )}
              </span>
              <span
                className={`break-words ${contador > 0 ? 'sm:ml-3' : 'sm:ml-1'}`}
              >
                {texto}
              </span>
            </button>
          ))}
        </nav>
        {children}
      </div>
    </div>
  )
}
