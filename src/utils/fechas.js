// Fechas de calendario como texto 'AAAA-MM-DD', igual que el tipo DATE de la
// base. Las cuentas se hacen en UTC para que la zona horaria no mueva el día.

const MS_POR_DIA = 86_400_000

const aUTC = (iso) => new Date(`${iso}T00:00:00Z`)

// Fecha de hoy según el reloj del dispositivo (no la fecha UTC)
export function hoyISO(ahora = new Date()) {
  const mes = String(ahora.getMonth() + 1).padStart(2, '0')
  const dia = String(ahora.getDate()).padStart(2, '0')
  return `${ahora.getFullYear()}-${mes}-${dia}`
}

export function sumarDias(iso, dias) {
  return new Date(aUTC(iso).getTime() + dias * MS_POR_DIA)
    .toISOString()
    .slice(0, 10)
}

export const diasEntre = (desde, hasta) =>
  Math.round((aUTC(hasta) - aUTC(desde)) / MS_POR_DIA)

// DD/MM
export const fechaCorta = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`

// DD/MM/AAAA
export const fechaLarga = (iso) => `${fechaCorta(iso)}/${iso.slice(0, 4)}`

const mesCorto = new Intl.DateTimeFormat('es-BO', {
  month: 'short',
  timeZone: 'UTC',
})

export const partesDeFecha = (iso) => ({
  dia: iso.slice(8, 10),
  mes: mesCorto.format(aUTC(iso)).replace('.', ''),
  anio: iso.slice(0, 4),
})
