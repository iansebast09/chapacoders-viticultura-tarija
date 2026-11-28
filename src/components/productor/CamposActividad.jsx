import Chips from '../Chips.jsx'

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

const NUMERO = { type: 'number', min: '0', step: 'any', inputMode: 'decimal' }

function Sugerencias({ opciones, onElegir }) {
  return (
    <div className="flex flex-wrap gap-2">
      {opciones.map((opcion) => (
        <button
          key={opcion}
          type="button"
          onClick={() => onElegir(opcion)}
          className="min-h-11 cursor-pointer rounded-full bg-stone-100 px-4 text-xs font-medium text-stone-700 hover:bg-stone-200"
        >
          {opcion}
        </button>
      ))}
    </div>
  )
}

// Campos propios de cada categoría. `campos` guarda lo escrito como texto.
export default function CamposActividad({ categoria, campos, onCambiar }) {
  const entrada = (clave, etiqueta, props) => (
    <Entrada
      etiqueta={etiqueta}
      valor={campos[clave]}
      onCambiar={(valor) => onCambiar(clave, valor)}
      {...props}
    />
  )
  const chips = (clave, leyenda, opciones) => (
    <Chips
      leyenda={leyenda}
      nombre={clave}
      opciones={opciones}
      valor={campos[clave]}
      onCambiar={(valor) => onCambiar(clave, valor)}
    />
  )
  const producto = (etiqueta, sugerencias) => (
    <div className="space-y-2">
      {entrada('producto', etiqueta, { placeholder: `Ej. ${sugerencias[0]}` })}
      <Sugerencias
        opciones={sugerencias}
        onElegir={(valor) => onCambiar('producto', valor)}
      />
    </div>
  )

  switch (categoria) {
    case 'riego':
      return (
        <>
          {chips('metodo', 'Método', ['Gravedad', 'Goteo', 'Aspersión'])}
          {chips('fuente', 'Fuente', ['Canal/acequia', 'Pozo', 'Represa'])}
          {entrada('horas', 'Tiempo (horas)', NUMERO)}
        </>
      )
    case 'fertilizacion':
      return (
        <>
          {producto('Producto / Abono', ['Urea 46%', 'Abono orgánico', 'NPK'])}
          {entrada('cantidad_kg', 'Cantidad (kg)', NUMERO)}
        </>
      )
    case 'poda':
      return chips('labor', 'Tipo de labor', [
        'Poda seca',
        'Desbrote',
        'Deshoje',
        'Atado',
      ])
    case 'clima':
      return (
        <>
          {chips('evento', 'Tipo de evento', [
            'Granizo',
            'Helada',
            'Lluvia fuerte',
            'Sequía',
            'Viento',
          ])}
          {chips('intensidad', 'Intensidad', ['Leve', 'Media', 'Fuerte'])}
          {chips('dano', 'Daño estimado', ['0%', '10%', '25%', '50%+'])}
        </>
      )
    case 'cosecha':
      return (
        <>
          <div className="grid grid-cols-2 gap-3">
            {entrada('quintales', 'Quintales (qq)', NUMERO)}
            {entrada('cajas', 'Cajas', NUMERO)}
          </div>
          {entrada('brix', 'Grado de azúcar (°Brix)', NUMERO)}
          {chips('estado', 'Estado de maduración', [
            'Envero',
            'Madurez óptima',
            'Sobremadura',
          ])}
        </>
      )
    default:
      return null
  }
}
