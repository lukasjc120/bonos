# Backend - Renta Fija y Acciones Argentina

Backend en Python (Flask) que consulta precios en vivo en **data912.com**
(API pública, con fines educativos) y se los sirve al frontend ya combinados
con el catálogo de instrumentos (nombre, tipo, moneda, TIR/paridad de referencia).

## Cómo correrlo

```bash
cd backend
pip install -r requirements.txt
python app.py
```

Va a quedar escuchando en `http://localhost:5000`.

## Endpoints

- `GET /api/instrumentos` → lista combinada de bonos, ONs, letras y acciones,
  con precio y variación en vivo cuando data912 responde, y valores de
  respaldo (los mismos que tenía la versión de datos de muestra) si no.
- `GET /api/health` → chequeo simple de que el backend está corriendo.

## Notas importantes

- **data912.com se documenta a sí misma como una API con fines educativos**:
  sus datos no son necesariamente en tiempo real "oficial" de mercado. Sirve
  perfecto para practicar consumo de APIs, pero no la uses para decisiones de
  inversión reales.
- La **TIR y la paridad** de bonos/ONs/letras, y la **apertura/máximo/mínimo**
  de las acciones, siguen siendo valores de referencia fijos definidos en
  `CATALOG` dentro de `app.py` — la API pública no los provee. Solo el
  **precio** y la **variación %** vienen en vivo.
- Si el backend no está corriendo, el frontend detecta el error de conexión
  automáticamente y sigue funcionando con los datos de muestra (ver el
  indicador junto a "Última actualización" en la página).
- Hay un cache en memoria de 20 segundos por categoría para no golpear la
  API de más si refrescás seguido.
