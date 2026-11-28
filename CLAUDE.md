# Reglas del Proyecto — Chapacoders Viticultura Tarija

## Contexto y Stack
- **Frontend:** React + Vite (JavaScript, NO TypeScript) + Tailwind CSS + Lucide React + Leaflet (`react-leaflet`).
- **Base de Datos y Auth:** Supabase (`@supabase/supabase-js`).
- **Variables de entorno en `.env.local`:**
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_PUBLISHABLE_KEY`
  - `VITE_GEMINI_API_KEY`
- **IA:** Gemini (`gemini-2.5-flash`) con salida JSON estricta (`responseMimeType: "application/json"`).

## Principio de Privacidad por Diseño (OBLIGATORIO)
- La bitácora fitosanitaria (fumigaciones, plagas, fotos, recomendaciones IA y recordatorios) es **estrictamente privada** del productor.
- La vista **Bodega** solo puede ver datos comerciales agregados en el mapa (ubicación, hectáreas, variedades, producción estimada).
- El historial de una parcela solo se desbloquea para una bodega cuando el productor se postula a una solicitud y marca el **consentimiento explícito**.

## Regla Obligatoria de Base de Datos (Supabase)
1. Mantén SIEMPRE un archivo único y actualizado en `supabase/schema.sql` con todo el esquema necesario para el proyecto.
2. Todo el SQL debe ser **idempotente** (`CREATE TABLE IF NOT EXISTS`, `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`, etc.) para poder re-ejecutarse en el SQL Editor de Supabase sin romper datos existentes.
3. Mantén `DISABLE ROW LEVEL SECURITY` en las tablas del MVP por ahora para agilizar el desarrollo (salvo que se indique lo contrario).
4. **Protocolo de entrega:** Cada vez que agregues o modifiques una tabla, columna o relación en el código frontend, actualiza `supabase/schema.sql` y termina SIEMPRE tu respuesta con una sección:

⚠️ SQL PENDIENTE PARA SUPABASE:
```sql
-- únicamente el bloque SQL nuevo para copiar y pegar en el SQL Editor