import { estiloDeTurno } from '../../lib/constantes.js'

export default function EstadoTurno({ estado }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${estiloDeTurno(estado)}`}
    >
      {estado}
    </span>
  )
}
