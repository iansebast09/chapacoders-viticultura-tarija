import { X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'

// Ventana modal sobre <dialog>: queda por encima del mapa, retiene el foco y
// se cierra con Esc. En el celular aparece como hoja inferior.
export default function Modal({
  titulo,
  subtitulo,
  onCerrar,
  bloqueado = false,
  ancho = 'sm:max-w-lg',
  children,
}) {
  const dialogo = useRef(null)
  const idTitulo = useId()

  useEffect(() => {
    const elemento = dialogo.current
    if (!elemento.open) elemento.showModal()
    return () => elemento.close()
  }, [])

  const cerrar = () => {
    if (!bloqueado) onCerrar()
  }

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={idTitulo}
      onCancel={(evento) => {
        evento.preventDefault()
        cerrar()
      }}
      onClose={() => {
        if (!dialogo.current?.open) onCerrar()
      }}
      className={`mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-full overflow-y-auto rounded-t-2xl bg-white p-0 text-stone-900 shadow-2xl backdrop:bg-black/50 sm:m-auto sm:rounded-2xl ${ancho}`}
    >
      <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-stone-200 bg-white px-4 py-3">
        <div className="min-w-0 flex-1">
          <h2 id={idTitulo} className="font-semibold">
            {titulo}
          </h2>
          {subtitulo && <p className="text-sm text-stone-500">{subtitulo}</p>}
        </div>
        <button
          type="button"
          onClick={cerrar}
          disabled={bloqueado}
          aria-label="Cerrar"
          className="flex size-11 cursor-pointer items-center justify-center rounded-lg hover:bg-stone-100"
        >
          <X className="size-5" />
        </button>
      </div>
      <div className="p-4">{children}</div>
    </dialog>
  )
}
