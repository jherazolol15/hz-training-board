# HZ Training Board

Centro académico de táctica y estrategia del fútbol para el cuerpo técnico de Juan Pablo Herazo (Jaguares de Córdoba, Montería). El modelo de juego que sigue el sitio es el de Jaguares de Córdoba.

- **App:** https://jherazolol15.github.io/hz-training-board/ — se instala en el celular o el computador (Android/Chrome: "Instalar app"; iPhone/Safari: Compartir → "Agregar a inicio") y funciona sin conexión.
- **Versión en Claude** (asistente IA y progreso compartido del cuerpo técnico): https://claude.ai/artifact/R14dwrQt21zk8xJbtMVZru

## Contenido
47 lecciones en 4 vueltas, 9 formaciones con 16 cruces animados, mapa de zonas del modelo Jaguares (5 carriles × Zona 1/2A/2B/3), 26 movimientos, 22 jugadas de ABP con constructor, 98 consejos, 92 recursos con 24 masterclasses en pizarra, evaluación por niveles con repaso espaciado, modo proyector, buscador global (tecla /) y pizarra con deshacer, media cancha y exportación a PNG.

## En la app
El progreso, las pizarras, tareas, rivales y ABP propias se guardan en el dispositivo (Cuerpo técnico → Exportar / Importar para pasarlos a otro). El asistente IA y el tablero compartido funcionan en la versión en Claude.

## Estructura
`index.html` · `css/app.css` · `js/` (board, app, views, views2, present, extras, estudio, buscar) · `data/` (contenidos en JSON; `data/x/` = pizarras por lotes) · `sw.js` + `manifest.webmanifest` (app instalable y sin conexión).

Sitio estático, sin dependencias ni compilación.
