import { LoaderCircle, Scale, TriangleAlert } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useConsultas } from '../../hooks/useConsultas.js'
import {
  REQUISITOS_RECEPCION,
  TANQUES,
  formatearNumero,
} from '../../lib/constantes.js'
import { cargarBitacoraAutorizada } from '../../lib/consultas.js'
import { mensajeDeError } from '../../lib/errores.js'
import { supabase } from '../../lib/supabase.js'
import { calcularPesaje, prepararRecepcion } from '../../utils/comercio.js'
import { fechaLarga, hoyISO } from '../../utils/fechas.js'
import { carenciaEnFecha } from '../../utils/vinedo.js'
import Chips from '../Chips.jsx'

const VACIO = {
  requisitos: Object.fromEntries(
    REQUISITOS_RECEPCION.map((r) => [r.clave, false]),
  ),
  placa: '',
  bruto: '',
  tara: '',
  brix: '',
  sanitario: '',
  tanque: '',
}

function Aviso({ children }) {
  return (
    <p
      role="alert"
      className="flex gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800"
    >
      <TriangleAlert className="size-5 shrink-0" />
      <span>{children}</span>
    </p>
  )
}

export default function FormularioRecepcion({
  lote,
  brixMinimo,
  bodegaId,
  onRegistrada,
  onCancelar,
}) {
  const [campos, setCampos] = useState(VACIO)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  // Pudo fumigarse después de aceptada: se revisa la carencia al recibir
  const cargar = useCallback(() => cargarBitacoraAutorizada(lote), [lote])
  const bitacora = useConsultas(cargar)
  const carencia =
    bitacora.datos &&
    carenciaEnFecha(lote.parcela_id, bitacora.datos, hoyISO())

  const pesaje = calcularPesaje(campos.bruto, campos.tara)
  const brixBajo = campos.brix !== '' && Number(campos.brix) < brixMinimo

  const cambiar = (clave, valor) => {
    setCampos((actuales) => ({ ...actuales, [clave]: valor }))
    setError('')
  }

  const registrar = async (evento) => {
    evento.preventDefault()
    const { datos, error: problema } = prepararRecepcion(campos)
    if (problema) return setError(problema)

    setGuardando(true)
    // La base marca el lote como entregado y emite el código en la misma
    // operación (ver el disparador en supabase/schema.sql)
    const { data, error: fallo } = await supabase
      .from('recepciones')
      .insert({
        ...datos,
        postulacion_id: lote.id,
        bodega_id: bodegaId,
        productor_id: lote.productor_id,
        parcela_id: lote.parcela_id,
      })
      .select()
      .single()
    setGuardando(false)

    if (fallo) return setError(mensajeDeError(fallo))
    onRegistrada(data)
  }

  const entrada = (clave, etiqueta, props) => (
    <label className="block space-y-1">
      <span className="text-sm font-medium">{etiqueta}</span>
      <input
        className="campo"
        value={campos[clave]}
        onChange={(e) => cambiar(clave, e.target.value)}
        {...props}
      />
    </label>
  )
  const numero = { type: 'number', min: '0', step: 'any', inputMode: 'decimal' }
  const seccion =
    'space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm'

  return (
    <form onSubmit={registrar} noValidate className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold">Nueva Recepción y Pesaje</h3>
        <p className="text-sm text-stone-600">
          Ficha <strong>{lote.ficha_codigo}</strong> · {lote.vinedo} ·{' '}
          {lote.parcela} · {lote.variedad} ·{' '}
          {formatearNumero(lote.cantidad_ofrecida_qq)} qq anotados
        </p>
      </div>

      {carencia && (
        <Aviso>
          Parcela en carencia por {carencia.producto} hasta el{' '}
          {fechaLarga(carencia.hasta)}. No debería recibirse esta uva.
        </Aviso>
      )}
      {!bitacora.cargando && bitacora.error && (
        <Aviso>
          No se pudo comprobar la carencia: {bitacora.error}
        </Aviso>
      )}

      <section className={seccion}>
        <h4 className="font-semibold">1. Verificación de requisitos</h4>
        {REQUISITOS_RECEPCION.map(({ clave, texto }) => (
          <label key={clave} className="flex cursor-pointer gap-3 text-sm">
            <input
              type="checkbox"
              className="size-5 shrink-0 accent-vino-700"
              checked={campos.requisitos[clave]}
              onChange={(e) =>
                cambiar('requisitos', {
                  ...campos.requisitos,
                  [clave]: e.target.checked,
                })
              }
            />
            {texto}
          </label>
        ))}
        {entrada('placa', 'Placa del vehículo', {
          placeholder: 'Ej. 1234-ABC',
          maxLength: 12,
        })}
      </section>

      <section className={seccion}>
        <h4 className="font-semibold">2. Pesaje en báscula</h4>
        <div className="grid grid-cols-2 gap-3">
          {entrada('bruto', 'Peso bruto (kg)', numero)}
          {entrada('tara', 'Tara (kg)', numero)}
        </div>
        <output className="grid grid-cols-2 gap-3">
          <span className="rounded-lg bg-vino-50 p-3">
            <span className="block text-xs text-stone-600">Peso neto (kg)</span>
            <span className="text-2xl font-bold text-vino-800">
              {pesaje ? formatearNumero(pesaje.neto) : '—'}
            </span>
          </span>
          <span className="rounded-lg bg-vino-50 p-3">
            <span className="block text-xs text-stone-600">Quintales netos</span>
            <span className="text-2xl font-bold text-vino-800">
              {pesaje ? formatearNumero(pesaje.quintales) : '—'}
            </span>
          </span>
        </output>
      </section>

      <section className={seccion}>
        <h4 className="font-semibold">3. Calidad y Destino</h4>
        {entrada('brix', '°Brix medido', { ...numero, max: '40' })}
        {brixBajo && (
          <p className="text-sm font-medium text-amber-800">
            Por debajo del mínimo pedido ({formatearNumero(brixMinimo)} °Brix).
          </p>
        )}
        <Chips
          leyenda="Estado sanitario"
          nombre="sanitario"
          opciones={['Sano', 'Observado', 'Rechazado']}
          valor={campos.sanitario}
          onCambiar={(valor) => cambiar('sanitario', valor)}
        />
        {entrada('tanque', 'Tanque destino', {
          list: 'tanques',
          placeholder: `Ej. ${TANQUES[0]}`,
        })}
        <datalist id="tanques">
          {TANQUES.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
      </section>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          className="boton-secundario"
          onClick={onCancelar}
          disabled={guardando}
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="boton-primario flex-1 py-3"
          disabled={guardando}
        >
          {guardando ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Scale className="size-4" />
          )}
          Registrar y emitir papeleta
        </button>
      </div>
    </form>
  )
}
