import { Plus } from 'lucide-react'
import { useState } from 'react'
import { CATEGORIAS, nombreDeParcela } from '../../lib/categorias.js'
import ListaActividades from '../ListaActividades.jsx'

const FILTROS = [
  ['todas', 'Todas'],
  ...Object.entries(CATEGORIAS).map(([clave, { corto }]) => [clave, corto]),
]

export default function VistaBitacora({
  actividades,
  parcelas,
  terrenos,
  onRegistrar,
}) {
  const [parcelaId, setParcelaId] = useState('todas')
  const [categoria, setCategoria] = useState('todas')

  const filtradas = actividades.filter(
    (a) =>
      // Las actividades generales también aplican a la parcela elegida
      (parcelaId === 'todas' ||
        a.parcela_id === null ||
        a.parcela_id === parcelaId) &&
      (categoria === 'todas' || a.categoria === categoria),
  )

  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-20 md:pb-0">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Bitácora</h2>
        {/* Flotante sobre la barra inferior en el celular; arriba en pantallas grandes */}
        <button
          type="button"
          onClick={onRegistrar}
          className="boton-primario fixed right-4 bottom-20 z-30 min-h-14 rounded-full px-5 text-base shadow-xl md:static md:min-h-11 md:rounded-lg md:text-sm md:shadow-none"
        >
          <Plus className="size-5" />
          Registrar actividad
        </button>
      </div>

      <label className="block space-y-1">
        <span className="text-sm font-medium">Parcela</span>
        <select
          className="campo"
          value={parcelaId}
          onChange={(e) => setParcelaId(e.target.value)}
        >
          <option value="todas">Todas</option>
          {parcelas.map((parcela) => (
            <option key={parcela.id} value={parcela.id}>
              {nombreDeParcela(parcela.id, parcelas, terrenos)}
            </option>
          ))}
        </select>
      </label>

      <div role="group" aria-label="Categoría" className="flex flex-wrap gap-2">
        {FILTROS.map(([clave, texto]) => (
          <button
            key={clave}
            type="button"
            aria-pressed={categoria === clave}
            onClick={() => setCategoria(clave)}
            className={`min-h-11 cursor-pointer rounded-full border px-4 text-sm font-medium ${
              categoria === clave
                ? 'border-vino-700 bg-vino-700 text-white'
                : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-100'
            }`}
          >
            {texto}
          </button>
        ))}
      </div>

      {filtradas.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500">
          {actividades.length === 0
            ? 'Aún no registraste actividades. Usa «+ Registrar actividad».'
            : 'No hay actividades con estos filtros.'}
        </p>
      ) : (
        <ListaActividades
          verRecetas
          actividades={filtradas}
          nombreDeLugar={(id) => nombreDeParcela(id, parcelas, terrenos)}
        />
      )}
    </div>
  )
}
