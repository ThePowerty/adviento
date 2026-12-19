# Rumbo a la luna

Una aventura de Adviento hecha con React y Vite. Tras introducir la contraseña puedes elegir cualquiera de los once mundos del menú. Cada mundo incluye instrucciones y una celebración desde la que puedes repetir la partida o volver al menú. Al completar los once mundos en la misma sesión, el menú da acceso al regalo final.

## Biblioteca de preguntas

Las preguntas están en archivos JSON dentro de `src/questions/`. Cada partida selecciona preguntas al azar sin repetirlas y mezcla las opciones de respuesta. Durante la misma sesión, jugar otra vez o abrir el mismo mundo desde el menú prioriza las preguntas ausentes de la partida anterior, manteniendo la distribución de tipos de Murdle. Solo se recuperan preguntas de la ronda anterior cuando hacen falta para completar la nueva. Los datos se incluyen en la compilación de Vite para funcionar también en GitHub Pages.

| Archivo | Biblioteca | Por partida |
| --- | ---: | ---: |
| `marvel.json` | 62 películas | 12 |
| `anime.json` | 450 preguntas de 30 series | 20 al azar de toda la biblioteca |
| `openings.json` | 37 audios locales | 6 |
| `maomao.json` | 80 enigmas | 5 |
| `murdles.json` | 60 Murdles y 50 Murdokus | 3 Murdles y 2 Murdokus |

Para ampliar una biblioteca, abre el archivo y añade un objeto con un `id` único, siguiendo el formato de los registros existentes. En Marvel, la pregunta usa `visual` y `clue`. En anime, usa `series`, `badge` y `question`. Tanto Marvel como anime usan `answer` y `options` (la respuesta correcta debe estar entre las opciones). En los openings, la respuesta correcta es `series`.

El juego de openings utiliza exclusivamente los 37 archivos MP3 locales de 30 series disponibles. Para añadir otro tema, incorpora su registro a `src/questions/openings.json` y guarda el MP3 recortado a 13 segundos y 128 kbps en `src/openings/<youtubeId>.mp3`, usando los tiempos `start` y `end` del registro.

Los Murdles incluyen casos de tres y cuatro sospechosos, con pistas negativas y disyunciones exclusivas. Los Murdokus mantienen el tablero de 4×4 con cuadrículas de distinta dificultad. Las pruebas verifican la deducción y la solución única de cada expediente.

Los límites por partida se configuran en `src/questions/index.js`. Puedes comprobar la biblioteca con `npm run test:questions`. Después de editar las preguntas, vuelve a compilar o publicar la web para que los cambios sean visibles.

## Personalizar

Edita `src/content.js`. Ahí puedes cambiar el nombre, la dedicatoria, el mensaje final, el regalo y la frase secreta.

## Ejecutar

```bash
npm install
npm run dev
```

## Publicar en GitHub Pages

1. Sube el proyecto a un repositorio de GitHub.
2. En **Settings → Pages**, selecciona **GitHub Actions** como fuente.
3. El workflow incluido construirá y publicará la web automáticamente con cada `push` a `main`.

Vite usa rutas relativas (`base: './'`), así que funciona tanto en un dominio propio como en `usuario.github.io/repositorio`.
