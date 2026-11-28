import { CalendarCheck, Plus, Scale, Wheat } from 'lucide-react'
import { formatearNumero } from '../../lib/constantes.js'
import { fechaCorta, hoyISO } from '../../utils/fechas.js'
import {
  datosDeBodega,
  describirLote,
  estadoDeTurno,
  ocupacion,
  porcentaje,
  resumenDelPanel,
} from '../../utils/vendimia.js'
import { Vacio } from '../Avisos.jsx'
import Barra from '../Barra.jsx'
import EstadoTurno from './EstadoTurno.jsx'

const MAXIMO_TURNOS = 8

function Indicador({ titulo, valor, detalle, Icono, children }) {
  return (
    <section
      aria-label={titulo}
      className="space-y-2 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
    >
      <h3 className="flex items-center gap-2 text-sm font-medium text-stone-600">
        <Icono className="size-4 text-vino-700" />
        {titulo}
      </h3>
      <p className="text-3xl font-bold text-vino-900">{valor}</p>
      <p className="text-xs text-stone-500">{detalle}</p>
      {children}
    </section>
  )
}

function Bloque({ titulo, children }) {
  return (
    <section
      aria-label={titulo}
      className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
    >
      <h3 className="font-semibold">{titulo}</h3>
      {children}
    </section>
  )
}

export default function PanelVendimia({
  bodegaId,
  oferta,
  mercado,
  deposito,
  errorDeposito,
  onNuevaRecepcion,
}) {
  const hoy = hoyISO()
  const propios = datosDeBodega(bodegaId, mercado)
  const r = resumenDelPanel(propios, mercado.postulaciones, hoy)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Panel de vendimia</h2>
        <button type="button" className="boton-primario" onClick={onNuevaRecepcion}>
          <Plus className="size-4" />
          Nueva recepción
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Indicador
          titulo="Entregas de hoy"
          Icono={CalendarCheck}
          valor={`${r.entregadosHoy} / ${r.turnosDeHoy}`}
          detalle="entregados de los turnos de hoy"
        />
        <Indicador
          titulo="Recibido hoy"
          Icono={Scale}
          valor={`${formatearNumero(r.qqHoy)} qq`}
          detalle="sin contar cargas rechazadas"
        />
        <Indicador
          titulo="Recibido en la campaña"
          Icono={Wheat}
          valor={`${formatearNumero(r.qqCampania)} qq`}
          detalle={`de ${formatearNumero(r.qqRequeridos)} qq requeridos en convocatorias`}
        >
          <Barra
            etiqueta="Avance de la campaña"
            porcentaje={porcentaje(r.qqCampania, r.qqRequeridos)}
          />
        </Indicador>
      </div>

      <Bloque titulo="Próximos turnos">
        {r.proximos.length === 0 ? (
          <Vacio>No hay turnos programados desde hoy.</Vacio>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="text-stone-500">
                <tr>
                  {['Hora', 'Ficha', 'Viñedo / Productor', 'Variedad', 'qq', 'Estado'].map(
                    (titulo) => (
                      <th key={titulo} scope="col" className="py-2 pr-3 font-medium">
                        {titulo}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {r.proximos.slice(0, MAXIMO_TURNOS).map((turno) => {
                  const lote = describirLote(turno, oferta)
                  return (
                    <tr key={lote.id} className="border-t border-stone-100">
                      <td className="py-2 pr-3 whitespace-nowrap">
                        {lote.fecha_turno !== hoy &&
                          `${fechaCorta(lote.fecha_turno)} `}
                        <strong>{lote.hora_turno}</strong>
                      </td>
                      <td className="py-2 pr-3 font-mono font-semibold text-vino-800">
                        {lote.ficha_codigo}
                      </td>
                      <td className="py-2 pr-3">
                        {lote.vinedo}
                        <span className="block text-xs text-stone-500">
                          {lote.productor}
                        </span>
                      </td>
                      <td className="py-2 pr-3">{lote.variedad}</td>
                      <td className="py-2 pr-3">
                        {formatearNumero(lote.cantidad_ofrecida_qq)}
                      </td>
                      <td className="py-2">
                        <EstadoTurno estado={estadoDeTurno(lote)} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        {r.proximos.length > MAXIMO_TURNOS && (
          <p className="text-xs text-stone-500">
            Y {r.proximos.length - MAXIMO_TURNOS} más en Fichas y turnos.
          </p>
        )}
      </Bloque>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Bloque titulo="Ocupación de tanques">
          {!deposito ? (
            <p role="alert" className="text-sm text-amber-800">
              Tanques no disponibles: {errorDeposito}
            </p>
          ) : deposito.tanques.length === 0 ? (
            <Vacio>Aún no tienes tanques.</Vacio>
          ) : (
            <ul className="space-y-3">
              {deposito.tanques.map((t) => (
                <li key={t.id} className="space-y-1">
                  <p className="flex justify-between gap-2 text-sm">
                    <span>
                      <strong>{t.codigo}</strong> · {t.variedad || 'Libre'}
                    </span>
                    <span>{ocupacion(t)}%</span>
                  </p>
                  <Barra
                    etiqueta={`Ocupación del tanque ${t.codigo}`}
                    porcentaje={ocupacion(t)}
                  />
                </li>
              ))}
            </ul>
          )}
        </Bloque>

        <Bloque titulo="Recibido vs. requerido por variedad">
          {r.porVariedad.length === 0 ? (
            <Vacio>Publica una convocatoria para ver el avance.</Vacio>
          ) : (
            <ul className="space-y-3">
              {r.porVariedad.map((v) => (
                <li key={v.variedad} className="space-y-1">
                  <p className="flex flex-wrap justify-between gap-2 text-sm">
                    <strong>{v.variedad}</strong>
                    <span>
                      {formatearNumero(v.recibidos)} /{' '}
                      {formatearNumero(v.requeridos)} qq
                    </span>
                  </p>
                  <Barra
                    etiqueta={`Avance de ${v.variedad}`}
                    porcentaje={porcentaje(v.recibidos, v.requeridos)}
                  />
                </li>
              ))}
            </ul>
          )}
        </Bloque>
      </div>
    </div>
  )
}
