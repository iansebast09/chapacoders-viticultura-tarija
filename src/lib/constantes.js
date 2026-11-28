// Debe coincidir con el CHECK de `parcelas.variedad` en supabase/schema.sql
export const VARIEDADES = [
  'Moscatel de Alejandría',
  'Tannat',
  'Cabernet Sauvignon',
  'Syrah',
  'Otra',
]

export const CENTRO_TARIJA = [-21.6939, -64.6514]

export const CAPA_MAPA = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  maxZoom: 19,
}

const formato = new Intl.NumberFormat('es-BO', { maximumFractionDigits: 2 })

export const formatearNumero = (valor) => formato.format(Number(valor) || 0)
