# MYSTERY HANOI · Mystery Arcade

Juego web estático responsive para GitHub Pages.

## Archivos
- `index.html`: estructura del juego.
- `style.css`: interfaz arcade adaptable a móvil y escritorio.
- `game.js`: lógica de las Torres de Hanoi, animación y renderizado.
- `vietnam-valley.png`: escenario pixel art original.

## Publicación
Sube la carpeta `mystery-hanoi` al mismo nivel que los demás juegos de Mystery Arcade y publica `index.html` con GitHub Pages.

## Mecánica
- Cinco discos y tres torres.
- Solo se puede mover el disco superior de cada torre.
- Nunca se puede colocar un disco grande sobre uno pequeño.
- El objetivo es trasladar todos los discos a la torre de la derecha.
- Solución óptima: 31 movimientos.
- Incluye reinicio y deshacer.

Antes de publicar, sustituye `CACHE_COORDINATES` en `game.js` por las coordenadas definitivas del geocaché.


Ajuste visual: las tres torres se apoyan directamente sobre el puente del fondo; se ha eliminado la plataforma dibujada adicional. El pie de GEOCACHING queda separado por una línea verde.


## Audio

El juego utiliza estos tres archivos MP3, que deben estar en la misma carpeta que `index.html` y `game.js`:

- `hanoi-music.mp3`: música de fondo en bucle.
- `correct.mp3`: efecto al realizar un movimiento válido.
- `incorrect.mp3`: efecto al intentar colocar un disco grande sobre uno pequeño.

La música comienza con la primera interacción del jugador, ya que los navegadores móviles bloquean la reproducción automática antes de que el usuario toque la pantalla. Los efectos de sonido se reproducen al realizar el movimiento correspondiente.
