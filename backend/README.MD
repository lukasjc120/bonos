# Backend - Renta Fija y Acciones Argentina

Backend en Python (Flask) que trae **todos** los bonos, obligaciones
negociables, letras y acciones que expone data912.com en vivo, y sirve el
histórico de precios para el gráfico de cada instrumento.

## Cómo correrlo

```bash
cd backend
pip install -r requirements.txt
python app.py
```

Va a quedar escuchando en `http://localhost:5000`. **Dejalo corriendo**: cada
vez que se consulta `/api/instrumentos`, el backend guarda una foto del
precio de cada bono/ON/letra en `historial.db` (SQLite, se crea solo). Con
el tiempo esas fotos arman el histórico propio de renta fija.

## Endpoints

- `GET /api/instrumentos` → todos los instrumentos en vivo (no una lista fija).
- `GET /api/historial/<ticker>?rango=dia|semana|mes|6meses|1anio|5anios` →
  evolución del precio para el gráfico:
  - **Acciones**: histórico real vía Yahoo Finance (ticker + `.BA`).
  - **Bonos/ONs/Letras**: histórico propio acumulado en `historial.db`. Si
    todavía no pasó suficiente tiempo para el rango pedido, la respuesta
    incluye `"limitado": true` en vez de inventar datos.
- `GET /api/health` → chequeo simple, indica si `yfinance` está disponible.

## Decisiones importantes (y sus límites)

- **"Todos los activos"**: se muestran todos los tickers que data912
  devuelve para cada categoría, no una lista curada. La API pública no da
  el nombre completo de la empresa/instrumento para todos — completamos los
  más comunes en `NOMBRES_CONOCIDOS`; el resto se muestra con su propio
  ticker.
- **Panel líder vs. panel general**: el S&P Merval rebalancea el panel
  líder cada 6 meses (marzo/septiembre) según liquidez y volumen. La lista
  en `PANEL_LIDER` es una aproximación al momento de escribir esto — puede
  haber quedado desactualizada. Si te importa que sea exacto, conviene
  verificar contra BYMA o S&P Dow Jones Indices.
- **TIR y paridad**: ya no se muestran para todos los instrumentos (la API
  pública no las provee). En su lugar, todas las tarjetas muestran **Bid /
  Ask** y **Volumen**, que sí son datos reales y están disponibles para las
  4 categorías. La TIR se conserva solo como referencia manual para la
  calculadora de interés compuesto (`TIR_REFERENCIA`), y solo para los
  tickers más comunes.
- **Histórico de 5 años en bonos/ONs/letras**: no es posible mostrarlo real
  desde el primer día — no encontré una fuente gratuita con histórico para
  estos instrumentos. Se arma solo con el tiempo mientras el backend está
  corriendo.
