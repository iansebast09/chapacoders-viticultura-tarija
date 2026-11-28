import { formatearNumero } from '../lib/constantes.js'
import { leerFumigacion } from '../utils/fumigacion.js'

// Fumigación en la bitácora. La foto de la receta solo se muestra a quien la
// registró (`verReceta`).
export default function DetalleFumigacion({ detalles, verReceta }) {
  const f = leerFumigacion(detalles)
  const caldo =
    f.aplicados !== null &&
    `${formatearNumero(f.aplicados)} L aplicados de ${formatearNumero(f.preparados)} L preparados`
  const datos = [
    caldo,
    f.preparacion,
    f.mochilas !== null && `${formatearNumero(f.mochilas)} mochilas`,
    f.dosis,
  ].filter(Boolean)

  return (
    <div className="space-y-2 text-sm">
      {f.contraQue.length > 0 && (
        <p className="font-medium">Contra {f.contraQue.join(', ')}</p>
      )}

      {f.remedios.length > 0 && (
        <ul aria-label="Remedios" className="space-y-1">
          {f.remedios.map((r, indice) => (
            <li key={indice} className="rounded-lg bg-stone-50 px-3 py-1.5">
              <span className="font-semibold break-words">{r.nombre}</span>
              {r.cantidad !== null && (
                <span className="block text-xs text-stone-600">
                  {formatearNumero(r.cantidad)} {r.unidad}
                  {r.por100L !== null &&
                    ` · ${formatearNumero(r.por100L)} ${r.unidad} por cada 100 L`}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      {datos.length > 0 && <p>{datos.join(' • ')}</p>}
      {f.agronomo && (
        <p className="break-words text-stone-600">Recetó: {f.agronomo}</p>
      )}
      {f.costoTotalBs !== null && (
        <p className="font-semibold text-vino-800">
          Costo total: Bs {formatearNumero(f.costoTotalBs)}
        </p>
      )}

      {verReceta && f.foto && (
        <details>
          <summary className="min-h-11 cursor-pointer content-center text-sm font-medium text-vino-700">
            Ver foto de la receta
          </summary>
          <img
            src={f.foto}
            alt="Receta del agrónomo"
            className="mt-1 max-h-96 w-full rounded-lg object-contain"
          />
        </details>
      )}
      {verReceta && !f.foto && f.nombreFoto && (
        <p className="text-xs break-words text-stone-500">
          Receta anotada: {f.nombreFoto}
        </p>
      )}
    </div>
  )
}
