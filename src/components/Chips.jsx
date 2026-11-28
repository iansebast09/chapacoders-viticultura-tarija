// Grupo de opciones en botones grandes, cómodos para tocar en el campo.
export default function Chips({ leyenda, nombre, opciones, valor, onCambiar }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{leyenda}</legend>
      <div className="flex flex-wrap gap-2">
        {opciones.map((opcion) => (
          <label
            key={opcion}
            className="flex min-h-11 cursor-pointer items-center rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-medium has-checked:border-vino-700 has-checked:bg-vino-700 has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-vino-500"
          >
            <input
              type="radio"
              name={nombre}
              value={opcion}
              checked={valor === opcion}
              onChange={() => onCambiar(opcion)}
              className="sr-only"
            />
            {opcion}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
