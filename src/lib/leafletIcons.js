// Leaflet calcula la ruta de sus íconos a partir del CSS, y al empaquetar con
// Vite esa ruta se rompe. Aquí se importan las imágenes para que Vite las
// resuelva y se asignan como ícono por defecto.
import L from 'leaflet'
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png'
import iconUrl from 'leaflet/dist/images/marker-icon.png'
import shadowUrl from 'leaflet/dist/images/marker-shadow.png'

delete L.Icon.Default.prototype._getIconUrl

L.Icon.Default.mergeOptions({ iconRetinaUrl, iconUrl, shadowUrl })
