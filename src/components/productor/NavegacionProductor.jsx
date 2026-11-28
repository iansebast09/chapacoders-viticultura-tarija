import { ListTodo, Map, NotebookPen, Plus, Truck } from 'lucide-react'
import BarraPestanas from '../BarraPestanas.jsx'

// Pestañas del productor, con el botón principal siempre a la vista.
export default function NavegacionProductor({
  activa,
  onCambiar,
  pendientes,
  onRegistrar,
  deshabilitado,
}) {
  const pestanas = [
    { clave: 'terrenos', texto: 'Terrenos y Parcelas', Icono: Map },
    { clave: 'bitacora', texto: 'Bitácora', Icono: NotebookPen },
    {
      clave: 'tareas',
      texto: 'Tareas y Alertas',
      Icono: ListTodo,
      contador: pendientes,
    },
    { clave: 'convocatorias', texto: 'Convocatorias', Icono: Truck },
  ]

  return (
    <BarraPestanas pestanas={pestanas} activa={activa} onCambiar={onCambiar}>
      <button
        type="button"
        onClick={onRegistrar}
        disabled={deshabilitado}
        className="boton-primario fixed right-4 bottom-20 z-30 rounded-full py-3 shadow-xl sm:static sm:shrink-0 sm:rounded-lg sm:py-2.5 sm:shadow-none"
      >
        <Plus className="size-5" />
        Registrar actividad
      </button>
    </BarraPestanas>
  )
}
