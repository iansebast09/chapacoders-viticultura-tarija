import { Camera, Info, LoaderCircle, Minus, Plus, Trash2, X } from 'lucide-react'
import { formatearNumero } from '../../lib/constantes.js'
import {
  OBJETIVOS,
  PASOS_POR_DEFECTO,
  PREPARACIONES,
  REMEDIO_VACIO,
  UNIDADES,
  calcularCostos,
  cantidadEnParcela,
  dosisPor100L,
  porHectarea,
} from '../../utils/fumigacion.js'
import { comprimirFoto } from '../../utils/imagen.js'
import Chips from '../Chips.jsx'

const NUMERO = { type: 'number', min: '0', step: 'any', inputMode: 'decimal' }

function Bloque({ numero, titulo, children }) {
  return (
    <section
      aria-label={titulo}
      className="space-y-3 rounded-2xl border border-stone-200 p-3 sm:p-4"
    >
      <h3 className="flex items-center gap-2 font-semibold">
        <span
          aria-hidden="true"
          className="flex size-6 shrink-0 items-center justify-center rounded-full bg-vino-700 text-xs text-white"
        >
          {numero}
        </span>
        {titulo}
      </h3>
      {children}
    </section>
  )
}

function Entrada({ etiqueta, valor, onCambiar, ...resto }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium">{etiqueta}</span>
      <input
        className="campo"
        value={valor ?? ''}
        onChange={(e) => onCambiar(e.target.value)}
        {...resto}
      />
    </label>
  )
}

// Número con botones grandes para usar con el pulgar
function Contador({ etiqueta, valor, paso, onCambiar }) {
  const mover = (sentido) => {
    const actual = Number(valor) || 0
    const nuevo = Math.max(0, Math.round((actual + sentido * paso) * 100) / 100)
    onCambiar(String(nuevo))
  }
  const boton = (sentido, Icono, verbo) => (
    <button
      type="button"
      onClick={() => mover(sentido)}
      aria-label={`${verbo} ${paso} L: ${etiqueta}`}
      className="flex size-14 shrink-0 cursor-pointer items-center justify-center rounded-xl border-2 border-vino-700 text-vino-800 hover:bg-vino-50 active:bg-vino-100"
    >
      <Icono className="size-6" />
    </button>
  )

  return (
    <div className="space-y-1">
      <p className="text-sm font-medium">{etiqueta}</p>
      <div className="flex items-center gap-2">
        {boton(-1, Minus, 'Restar')}
        <input
          className="campo h-14 min-w-0 text-center text-2xl font-bold sm:text-2xl"
          aria-label={etiqueta}
          placeholder="0"
          value={valor ?? ''}
          onChange={(e) => onCambiar(e.target.value)}
          {...NUMERO}
        />
        {boton(1, Plus, 'Sumar')}
      </div>
    </div>
  )
}

function FotoReceta({ foto, nombre, procesando, onCambiar }) {
  // El estado vive en el modal: el resultado llega aunque se cambie de paso
  const elegir = async (evento) => {
    const archivo = evento.target.files?.[0]
    evento.target.value = '' // permite volver a elegir la misma
    if (!archivo) return
    onCambiar('procesando_foto', true)
    // Si no se puede leer o reducir, se anota solo el nombre del archivo
    const reducida = await comprimirFoto(archivo).catch(() => null)
    onCambiar('foto', reducida)
    onCambiar('foto_nombre', archivo.name)
    onCambiar('procesando_foto', false)
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Foto de la receta (opcional)</p>
      {nombre ? (
        <div className="flex items-center gap-3 rounded-xl border border-stone-200 p-2">
          {foto ? (
            <img
              src={foto}
              alt="Vista previa de la receta"
              className="size-20 shrink-0 rounded-lg object-cover"
            />
          ) : (
            <Camera className="size-8 shrink-0 text-stone-400" />
          )}
          <p className="min-w-0 flex-1 text-xs break-words text-stone-600">
            {nombre}
            {!foto && (
              <span className="block text-amber-800">
                No se pudo procesar la imagen; se guardará solo su nombre.
              </span>
            )}
          </p>
          <button
            type="button"
            onClick={() => {
              onCambiar('foto', null)
              onCambiar('foto_nombre', null)
            }}
            aria-label="Quitar la foto"
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100"
          >
            <Trash2 className="size-5" />
          </button>
        </div>
      ) : (
        <label className="boton-secundario w-full has-focus-visible:ring-2 has-focus-visible:ring-vino-500">
          {procesando ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Camera className="size-4" />
          )}
          {procesando ? 'Procesando foto…' : 'Tomar o elegir foto'}
          <input
            type="file"
            accept="image/*"
            aria-label="Foto de la receta (opcional)"
            className="sr-only"
            disabled={procesando}
            onChange={elegir}
          />
        </label>
      )}
    </div>
  )
}

function ChipsMultiples({ leyenda, opciones, elegidas, onCambiar }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{leyenda}</legend>
      <div className="flex flex-wrap gap-2">
        {opciones.map((opcion) => (
          <label
            key={opcion}
            className="flex min-h-11 cursor-pointer items-center rounded-full border border-stone-300 bg-white px-4 text-sm font-medium has-checked:border-vino-700 has-checked:bg-vino-700 has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-vino-500"
          >
            <input
              type="checkbox"
              className="sr-only"
              checked={elegidas.includes(opcion)}
              onChange={(e) =>
                onCambiar(
                  e.target.checked
                    ? [...elegidas, opcion]
                    : elegidas.filter((o) => o !== opcion),
                )
              }
            />
            {opcion}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Remedio({ indice, remedio, preparados, aplicados, onCambiar, onQuitar }) {
  const cantidad = Number(remedio.cantidad)
  const por100 = dosisPor100L(cantidad, preparados)
  const enParcela = cantidadEnParcela(cantidad, preparados, aplicados)

  return (
    <li
      aria-label={`Remedio ${indice + 1}`}
      className="space-y-3 rounded-xl bg-stone-50 p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold">Remedio {indice + 1}</h4>
        {onQuitar && (
          <button
            type="button"
            onClick={onQuitar}
            aria-label={`Quitar remedio ${indice + 1}`}
            className="flex size-11 cursor-pointer items-center justify-center rounded-lg text-stone-500 hover:bg-stone-200"
          >
            <X className="size-5" />
          </button>
        )}
      </div>
      <Entrada
        etiqueta="Nombre del remedio"
        placeholder="Ej. Mancozeb 80%"
        valor={remedio.nombre}
        onCambiar={(nombre) => onCambiar({ nombre })}
        maxLength={80}
      />
      <Entrada
        etiqueta="Cantidad que se echó al caldo"
        valor={remedio.cantidad}
        onCambiar={(valor) => onCambiar({ cantidad: valor })}
        {...NUMERO}
      />
      <div
        role="radiogroup"
        aria-label={`Unidad del remedio ${indice + 1}`}
        className="grid grid-cols-4 gap-2"
      >
        {UNIDADES.map((unidad) => (
          <button
            key={unidad}
            type="button"
            role="radio"
            aria-checked={remedio.unidad === unidad}
            onClick={() => onCambiar({ unidad })}
            className={`min-h-11 cursor-pointer rounded-lg border text-sm font-semibold ${
              remedio.unidad === unidad
                ? 'border-vino-700 bg-vino-700 text-white'
                : 'border-stone-300 bg-white text-stone-700'
            }`}
          >
            {unidad}
          </button>
        ))}
      </div>
      <Entrada
        etiqueta="Costo (Bs)"
        valor={remedio.costo}
        onCambiar={(costo) => onCambiar({ costo })}
        placeholder="0"
        {...NUMERO}
      />
      {por100 !== null && (
        <p
          role="status"
          className="rounded-lg bg-vino-50 px-3 py-2 text-sm text-vino-900"
        >
          <strong>
            {formatearNumero(por100)} {remedio.unidad || '(elige unidad)'}
          </strong>{' '}
          por cada 100 L
          {enParcela !== null && (
            <>
              {' '}
              · en la parcela:{' '}
              <strong>
                {formatearNumero(enParcela)} {remedio.unidad}
              </strong>
            </>
          )}
        </p>
      )}
    </li>
  )
}

// `campos` guarda lo escrito; `hectareas` es 0 si se eligió todo el viñedo.
export default function FormularioFumigacion({ campos, hectareas, onCambiar }) {
  const remedios = campos.remedios ?? [REMEDIO_VACIO]
  const preparados = Number(campos.litros_preparados) || 0
  const aplicados = Number(campos.litros_aplicados) || 0
  const pasos = PREPARACIONES[campos.preparacion] ?? PASOS_POR_DEFECTO
  const costos = calcularCostos(remedios, campos.asesoria, campos.mano_obra)
  const sobrante = Math.round((preparados - aplicados) * 100) / 100
  const litrosPorHa = porHectarea(aplicados, hectareas)
  const costoPorHa = porHectarea(costos.total, hectareas)

  const cambiarRemedios = (lista) => onCambiar('remedios', lista)

  const elegirPreparacion = (preparacion) => {
    onCambiar('preparacion', preparacion)
    const { litros } = PREPARACIONES[preparacion]
    if (litros) onCambiar('litros_preparados', String(litros))
  }

  return (
    <div className="space-y-4">
      <Bloque numero={1} titulo="Receta del agrónomo">
        <Entrada
          etiqueta="Agrónomo que recomendó la mezcla"
          placeholder="Ing. Nombre del agrónomo"
          valor={campos.agronomo}
          onCambiar={(valor) => onCambiar('agronomo', valor)}
          maxLength={80}
        />
        <FotoReceta
          foto={campos.foto}
          nombre={campos.foto_nombre}
          procesando={Boolean(campos.procesando_foto)}
          onCambiar={onCambiar}
        />
        <ChipsMultiples
          leyenda="¿Contra qué?"
          opciones={OBJETIVOS}
          elegidas={campos.contra_que ?? []}
          onCambiar={(valor) => onCambiar('contra_que', valor)}
        />
      </Bloque>

      <Bloque numero={2} titulo="Preparación del caldo">
        <Chips
          leyenda="¿Con qué se preparó?"
          nombre="preparacion"
          opciones={Object.keys(PREPARACIONES)}
          valor={campos.preparacion}
          onCambiar={elegirPreparacion}
        />
        <Contador
          etiqueta="Litros de agua preparados (caldo total)"
          valor={campos.litros_preparados}
          paso={pasos.pasoCaldo}
          onCambiar={(valor) => onCambiar('litros_preparados', valor)}
        />
      </Bloque>

      <Bloque numero={3} titulo="Remedios de la mezcla">
        <ul className="space-y-3">
          {remedios.map((remedio, indice) => (
            <Remedio
              key={indice}
              indice={indice}
              remedio={remedio}
              preparados={preparados}
              aplicados={aplicados}
              onCambiar={(cambios) =>
                cambiarRemedios(
                  remedios.map((r, i) =>
                    i === indice ? { ...r, ...cambios } : r,
                  ),
                )
              }
              onQuitar={
                remedios.length > 1
                  ? () => cambiarRemedios(remedios.filter((_, i) => i !== indice))
                  : null
              }
            />
          ))}
        </ul>
        <button
          type="button"
          className="boton-secundario w-full"
          onClick={() => cambiarRemedios([...remedios, REMEDIO_VACIO])}
        >
          <Plus className="size-4" />
          Agregar otro remedio
        </button>
      </Bloque>

      <Bloque numero={4} titulo="Aplicación en la parcela">
        <Contador
          etiqueta="Litros de caldo aplicados"
          valor={campos.litros_aplicados}
          paso={pasos.pasoAplicado}
          onCambiar={(valor) => onCambiar('litros_aplicados', valor)}
        />
        {litrosPorHa !== null && (
          <p className="text-sm font-medium text-stone-700">
            {formatearNumero(litrosPorHa)} L por hectárea
          </p>
        )}
        {aplicados > 0 && sobrante > 0 && (
          <p className="flex gap-2 rounded-xl bg-sky-50 px-3 py-2 text-sm text-sky-900">
            <Info className="size-5 shrink-0" />
            Sobraron {formatearNumero(sobrante)} L de caldo. Anótalo para no
            mezclar de más la próxima vez.
          </p>
        )}
        {preparados > 0 && sobrante < 0 && (
          <p role="alert" className="text-sm text-red-700">
            Estás aplicando más caldo del que preparaste. Revisa los litros.
          </p>
        )}
      </Bloque>

      <Bloque numero={5} titulo="Costo de la fumigación">
        <p className="flex justify-between gap-3 text-sm">
          <span>Remedios</span>
          <strong>
            {costos.remedios > 0
              ? `Bs ${formatearNumero(costos.remedios)}`
              : 'Falta completar'}
          </strong>
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Entrada
            etiqueta="Asesoría del agrónomo (Bs)"
            valor={campos.asesoria}
            onCambiar={(valor) => onCambiar('asesoria', valor)}
            placeholder="0"
            {...NUMERO}
          />
          <Entrada
            etiqueta="Mano de obra (Bs)"
            valor={campos.mano_obra}
            onCambiar={(valor) => onCambiar('mano_obra', valor)}
            placeholder="0"
            {...NUMERO}
          />
        </div>
        <div
          aria-live="polite"
          className="rounded-xl bg-vino-700 px-4 py-3 text-white"
        >
          <p className="flex items-baseline justify-between gap-3">
            <span className="font-medium">Total (Bs)</span>
            <strong className="text-2xl">
              Bs {formatearNumero(costos.total)}
            </strong>
          </p>
          {costoPorHa !== null && (
            <p className="text-right text-sm text-vino-100">
              {formatearNumero(costoPorHa)} Bs/ha
            </p>
          )}
        </div>
      </Bloque>
    </div>
  )
}
