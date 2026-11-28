import {
  CloudHail,
  Droplets,
  Grape,
  Scissors,
  SprayCan,
  Sprout,
} from 'lucide-react'

// Las claves coinciden con el CHECK de `bitacora_actividades.categoria`
export const CATEGORIAS = {
  fumigacion: {
    titulo: 'Fumigación',
    corto: 'Fumigación',
    Icono: SprayCan,
    estilo: 'bg-violet-100 text-violet-800',
  },
  riego: {
    titulo: 'Riego',
    corto: 'Riego',
    Icono: Droplets,
    estilo: 'bg-sky-100 text-sky-800',
  },
  fertilizacion: {
    titulo: 'Fertilización / Abono',
    corto: 'Fertilización',
    Icono: Sprout,
    estilo: 'bg-emerald-100 text-emerald-800',
  },
  poda: {
    titulo: 'Poda / Desbrote',
    corto: 'Poda',
    Icono: Scissors,
    estilo: 'bg-amber-100 text-amber-900',
  },
  clima: {
    titulo: 'Evento de clima',
    corto: 'Clima',
    Icono: CloudHail,
    estilo: 'bg-slate-200 text-slate-800',
  },
  cosecha: {
    titulo: 'Madurez / Cosecha',
    corto: 'Cosecha',
    Icono: Grape,
    estilo: 'bg-vino-100 text-vino-800',
  },
}

export const GENERAL = 'General (todo el viñedo)'

// Nombre legible de una parcela (con su terreno) o del viñedo completo
export function nombreDeParcela(parcelaId, parcelas, terrenos) {
  if (parcelaId === null) return GENERAL
  const parcela = parcelas.find((p) => p.id === parcelaId)
  if (!parcela) return 'Parcela eliminada'
  const terreno = terrenos.find((t) => t.id === parcela.terreno_id)
  return terreno ? `${terreno.nombre} / ${parcela.nombre}` : parcela.nombre
}
