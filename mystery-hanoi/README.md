# Mystery Hanoi

Juego independiente para Mystery Arcade.

## Instalación
1. Copia la carpeta `mystery-hanoi` a la raíz del repositorio Mystery Arcade.
2. Enlaza `mystery-hanoi/` desde el menú principal igual que `out-run/` y `mystery-river/`.
3. Abre `mystery-hanoi/index.html` para probarlo.

## Antes de publicar
En `game.js`, sustituye `CACHE_COORDINATES` por las coordenadas reales del geocaché.

## Mecánica
- 5 discos, 3 torres.
- 31 movimientos mínimos.
- Selecciona la torre de origen y después la de destino.
- Reiniciar y deshacer movimiento.
- Al completar el reto se muestra el panel de coordenadas.

La escena está dibujada por código en un canvas para que el prototipo funcione sin imágenes externas.
