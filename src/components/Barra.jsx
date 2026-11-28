// Barra de avance o de llenado, con su valor accesible.
export default function Barra({ etiqueta, porcentaje, color = 'bg-vino-700' }) {
  const ancho = Math.min(100, Math.max(0, porcentaje))
  return (
    <div
      role="progressbar"
      aria-label={etiqueta}
      aria-valuenow={ancho}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-3 overflow-hidden rounded-full bg-stone-200"
    >
      <div
        className={`h-full rounded-full transition-all ${color}`}
        style={{ width: `${ancho}%` }}
      />
    </div>
  )
}
