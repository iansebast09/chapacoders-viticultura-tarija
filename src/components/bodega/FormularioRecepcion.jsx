import { LoaderCircle, Scale, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import {
  REQUISITOS_RECEPCION,
  formatearNumero,
} from '../../lib/constantes.js'
import { mensajeDeError } from '../../lib/errores.js'
import { supabase } from '../../lib/supabase.js'
import {
  calcularPesaje,
  litrosEstimados,
  prepararRecepcion,
} from '../../utils/comercio.js'
import { litrosLibres, ocupacion } from '../../utils/vendimia.js'
import Chips from '../Chips.jsx'
import CrearTanques from './CrearTanques.jsx'

const VACIO = {
  requisitos: Object.fromEntries(
    REQUISITOS_RECEPCION.map((r) => [r.clave, false]),
  ),
  placa: '',
  bruto: '',
  tara: '',
  brix: '',
  sanitario: '',
  tanqueId: '',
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
  tanques,
  errorTanques,
  onTanquesCreados,
  onRegistrada,
  onCancelar,
}) {
  const [campos, setCampos] = useState(VACIO)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const pesaje = calcularPesaje(campos.bruto, campos.tara)
  const brixBajo = campos.brix !== '' && Number(campos.brix) < brixMinimo
  const rechazada = campos.sanitario === 'Rechazado'
  const tanque = tanques?.find((t) => t.id === campos.tanqueId)
  const litros = pesaje ? litrosEstimados(pesaje.quintales) : 0
  const sinEspacio = !rechazada && tanque && litros > litrosLibres(tanque)
  const otraVariedad =
    tanque?.variedad &&
    tanque.variedad !== 'Libre' &&
    tanque.variedad !== lote.variedad

  const cambiar = (clave, valor) => {
    setCampos((actuales) => ({ ...actuales, [clave]: valor }))
    setError('')
  }

  const registrar = async (evento) => {
    evento.preventDefault()
    const { datos, error: problema } = prepararRecepcion(campos)
    if (problema) return setError(problema)
    if (sinEspacio)
      return setError(
        `El tanque ${tanque.codigo} no tiene espacio: quedan ${formatearNumero(litrosLibres(tanque))} L libres.`,
      )

    setGuardando(true)
    // La base, en una sola operación, marca el lote como entregado, emite el
    // código, llena el tanque y registra la entrada (ver supabase/schema.sql)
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
        {rechazada ? (
          <p className="text-sm text-stone-600">
            La carga rechazada no entra a ningún tanque.
          </p>
        ) : !tanques ? (
          <p role="alert" className="text-sm text-red-700">
            No se pudieron cargar los tanques: {errorTanques}
          </p>
        ) : tanques.length === 0 ? (
          <CrearTanques
            bodegaId={bodegaId}
            texto="Crear 4 tanques iniciales"
            onCreados={onTanquesCreados}
          />
        ) : (
          <>
            <label className="block space-y-1">
              <span className="text-sm font-medium">
                Destino en bodega (tanque)
              </span>
              <select
                className="campo"
                value={campos.tanqueId}
                onChange={(e) => cambiar('tanqueId', e.target.value)}
              >
                <option value="">Elige un tanque…</option>
                {tanques.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.codigo} · {t.variedad || 'Libre'} · {ocupacion(t)}%
                    ocupado
                  </option>
                ))}
              </select>
            </label>
            {pesaje && (
              <p className="text-sm text-stone-600">
                Litros estimados:{' '}
                <strong>{formatearNumero(litros)} L</strong> (32 L por quintal)
                {tanque &&
                  ` · libres en ${tanque.codigo}: ${formatearNumero(litrosLibres(tanque))} L`}
              </p>
            )}
            {sinEspacio && (
              <Aviso>
                No hay espacio suficiente en {tanque.codigo}. Elige otro tanque.
              </Aviso>
            )}
            {otraVariedad && (
              <p className="text-sm font-medium text-amber-800">
                Ojo: {tanque.codigo} es de {tanque.variedad} y esta uva es{' '}
                {lote.variedad}.
              </p>
            )}
            {tanque?.estado === 'Fermentando' && (
              <p className="text-sm font-medium text-amber-800">
                {tanque.codigo} está fermentando; al registrar pasará a
                «Recibiendo».
              </p>
            )}
          </>
        )}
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
