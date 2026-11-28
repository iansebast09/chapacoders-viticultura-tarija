import { formatearNumero } from '../../lib/constantes.js'

// Perfil público de un viñedo: nombre, tamaño y variedades. Nada más.
// Lo comparten el directorio y los popups del mapa.
export default function PerfilVinedo({ vinedo }) {
  return (
    <span className="block space-y-2">
      <span className="block">
        <span className="block text-base font-semibold text-vino-900">
          {vinedo.organizacion}
        </span>
        <span className="block text-sm text-stone-500">{vinedo.productor}</span>
      </span>
      <span className="block text-sm">
        <span className="text-stone-500">Tamaño: </span>
        <strong>{formatearNumero(vinedo.hectareas)} ha</strong>
      </span>
      <span className="flex flex-wrap gap-1.5">
        {vinedo.variedades.length === 0 ? (
          <span className="text-xs text-stone-400">Sin variedades aún</span>
        ) : (
          vinedo.variedades.map((variedad) => (
            <span
              key={variedad}
              className="rounded-full bg-vino-100 px-2.5 py-0.5 text-xs font-medium text-vino-800"
            >
              {variedad}
            </span>
          ))
        )}
      </span>
    </span>
  )
}
