import { formatearNumero } from '../../lib/constantes.js'
import {
  calcularHectareasPoligono,
  problemaDePoligono,
} from '../../utils/geoUtils.js'

// Hectáreas calculadas en tiempo real a partir del área dibujada.
export default function CampoHectareas({ puntos }) {
  const completo = puntos.length >= 3
  const problema = completo ? problemaDePoligono(puntos) : ''

  return (
    <div className="space-y-1">
      <label className="block space-y-1">
        <span className="text-sm font-medium">
          Hectáreas (calculadas automáticamente)
        </span>
        <input
          className="campo bg-stone-100 font-semibold text-stone-700"
          value={
            completo
              ? `${formatearNumero(calcularHectareasPoligono(puntos))} ha`
              : ''
          }
          placeholder="Marca al menos 3 puntos"
          readOnly
        />
      </label>
      <p className={`text-xs ${problema ? 'text-red-700' : 'text-stone-500'}`}>
        {problema ||
          `${puntos.length} ${puntos.length === 1 ? 'punto marcado' : 'puntos marcados'}`}
      </p>
    </div>
  )
}
