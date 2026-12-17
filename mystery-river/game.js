/* =========================================================
   MYSTERY RIVER
   Lógica del acertijo, animaciones, interfaz y música
   ========================================================= */

/* ---------------------------------------------------------
   1. CANVAS, ATLAS Y REFERENCIAS DEL HTML
   --------------------------------------------------------- */

const canvas = document.getElementById('world');
const ctx = canvas.getContext('2d');
const atlas = new Image();

atlas.src = 'assets/atlas.png';
ctx.imageSmoothingEnabled = false;

const ATLAS_SCALE = 4;
const $ = (id) => document.getElementById(id);

const src = {
  shepherd: [0, 0],
  wolf: [144, 0],
  goat: [0, 48],
  cabbage: [144, 48],
  boat: [192, 48],
  dock: [240, 48],
  grass: [0, 96],
  water: [48, 96],
  tree: [96, 96],
  flower: [144, 96],
  rock: [192, 96],
  tuft: [240, 96],
  bush: [0, 144],
  water2: [48, 144],
  rock2: [96, 144]
};


/* ---------------------------------------------------------
   2. MÚSICA DE FONDO
   Empieza con la primera interacción del jugador.
   Se reproduce en bucle y no se reinicia al cruzar o resetear.
   --------------------------------------------------------- */

const bgMusic = new Audio('music.mp3');

bgMusic.loop = true;
bgMusic.volume = 0.35;

function startBackgroundMusic() {
  if (bgMusic.paused) {
    bgMusic.play().catch((error) => {
      console.warn('No se pudo iniciar la música:', error);
    });
  }
}

// Se mantiene activo por si el navegador bloquea el primer intento.
document.addEventListener('pointerdown', startBackgroundMusic);


/* ---------------------------------------------------------
   3. ESTADO DEL JUEGO
   --------------------------------------------------------- */

let side = {
  shepherd: 'A',
  wolf: 'A',
  goat: 'A',
  cabbage: 'A'
};

let who = 'none';
let moves = 0;
let busy = false;
let won = false;

let boatX = 70;
let boatTarget = 70;
let sceneTime = 0;

let attack = null;
let crossing = null;

const coords = {
  A: {
    shepherd: [10, 55],
    wolf: [10, 115],
    goat: [10, 175],
    cabbage: [43, 230]
  },
  B: {
    shepherd: [185, 55],
    wolf: [185, 115],
    goat: [185, 175],
    cabbage: [158, 230]
  }
};


/* ---------------------------------------------------------
   4. FUNCIONES GRÁFICAS BÁSICAS
   --------------------------------------------------------- */

function blit(key, x, y, w = 40, h = 42, frame = 0) {
  const [sx, sy] = src[key];
  const step = (
    key === 'shepherd' ||
    key === 'wolf' ||
    key === 'goat'
  ) ? frame * 48 : 0;

  const scale = ATLAS_SCALE;

  ctx.drawImage(
    atlas,
    (sx + step) * scale,
    sy * scale,
    48 * scale,
    48 * scale,
    x,
    y,
    w,
    h
  );
}

function tile(key, x, y, w = 24, h = 24) {
  const [sx, sy] = src[key];
  const scale = ATLAS_SCALE;

  ctx.drawImage(
    atlas,
    sx * scale,
    sy * scale,
    48 * scale,
    48 * scale,
    x,
    y,
    w,
    h
  );
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function smooth(value) {
  value = clamp01(value);
  return value * value * (3 - 2 * value);
}

function lerp(start, end, progress) {
  return start + (end - start) * progress;
}


/* ---------------------------------------------------------
   5. POSICIÓN Y TAMAÑO DE LOS PERSONAJES
   --------------------------------------------------------- */

function actorSize(key) {
  if (
    crossing &&
    (key === 'shepherd' || key === crossing.passenger)
  ) {
    return [23, 27];
  }

  if (key === 'shepherd') return [29, 35];
  if (key === 'wolf') return [30, 33];
  if (key === 'cabbage') return [22, 22];

  return [25, 30];
}

function boatSeat(key) {
  // Pastor y acompañante ligeramente más juntos en la barca.
  return key === 'shepherd'
    ? [boatX + 7, 143]
    : [boatX + 26, 143];
}

function actorPosition(key, time) {
  if (!crossing) {
    return coords[side[key]][key];
  }

  const currentCrossing = crossing;
  const seat = boatSeat(key);
  const isPassenger = (
    key === 'shepherd' ||
    key === currentCrossing.passenger
  );

  if (!isPassenger) {
    return coords[side[key]][key];
  }

  if (currentCrossing.phase === 'boarding') {
    const progress = smooth(
      (time - currentCrossing.phaseStart) /
      currentCrossing.duration
    );

    const from = coords[currentCrossing.from][key];

    return [
      lerp(from[0], seat[0], progress),
      lerp(from[1], seat[1], progress)
    ];
  }

  if (currentCrossing.phase === 'sailing') {
    return seat;
  }

  if (currentCrossing.phase === 'landing') {
    const progress = smooth(
      (time - currentCrossing.phaseStart) /
      currentCrossing.duration
    );

    const to = coords[currentCrossing.to][key];

    return [
      lerp(seat[0], to[0], progress),
      lerp(seat[1], to[1], progress)
    ];
  }

  return seat;
}


/* ---------------------------------------------------------
   6. ANIMACIÓN DEL CRUCE DEL RÍO
   --------------------------------------------------------- */

function drawWake(time) {
  if (!crossing || crossing.phase !== 'sailing') {
    return;
  }

  const direction = crossing.to === 'B' ? 1 : -1;
  const strength = Math.sin(
    Math.PI * clamp01(
      (time - crossing.phaseStart) / crossing.duration
    )
  );

  ctx.save();
  ctx.globalAlpha = 0.16 + 0.18 * strength;
  ctx.strokeStyle = '#e2f8ff';
  ctx.lineWidth = 1.2;

  for (let i = 0; i < 3; i++) {
    const y = 155 + i * 8 + Math.sin(time / 130 + i) * 2;
    const tailX = boatX + (direction > 0 ? -7 : 57);

    ctx.beginPath();
    ctx.moveTo(tailX, y);
    ctx.quadraticCurveTo(
      tailX + (direction > 0 ? -5 : 5),
      y - 4,
      tailX + (direction > 0 ? -10 : 10),
      y
    );
    ctx.stroke();
  }

  ctx.restore();
}

function updateCrossing(time) {
  if (!crossing) return;

  const currentCrossing = crossing;
  const progress = clamp01(
    (time - currentCrossing.phaseStart) /
    currentCrossing.duration
  );

  if (currentCrossing.phase === 'boarding') {
    if (progress >= 1) {
      currentCrossing.phase = 'sailing';
      currentCrossing.phaseStart = time;
      currentCrossing.duration = 1850;
    }
  } else if (currentCrossing.phase === 'sailing') {
    const eased = smooth(progress);

    boatX = lerp(
      currentCrossing.startX,
      currentCrossing.endX,
      eased
    );

    if (progress >= 1) {
      boatX = currentCrossing.endX;
      currentCrossing.phase = 'landing';
      currentCrossing.phaseStart = time;
      currentCrossing.duration = 420;
    }
  } else if (
    currentCrossing.phase === 'landing' &&
    progress >= 1
  ) {
    finishCrossing();
  }
}

function drawBoat(time) {
  const isSailing = (
    crossing &&
    crossing.phase === 'sailing'
  );

  const bob = isSailing
    ? Math.sin(time / 155) * 1.1
    : Math.sin(time / 300) * 0.65;

  const tilt = isSailing
    ? Math.sin(time / 230) * 0.018
    : 0;

  drawWake(time);

  ctx.save();

  const centerX = boatX + 26;
  const centerY = 158 + bob;

  ctx.translate(centerX, centerY);
  ctx.rotate(tilt);

  ctx.fillStyle = 'rgba(13,35,51,.25)';
  ctx.beginPath();
  ctx.ellipse(0, 19, 25, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  blit('boat', -28, -23, 56, 45);

  // Brillo suave en el borde de la barca.
  ctx.globalAlpha = 0.28;
  ctx.strokeStyle = '#f7d49b';
  ctx.lineWidth = 1;

  ctx.beginPath();
  ctx.moveTo(-20, -14);
  ctx.quadraticCurveTo(0, -23, 20, -14);
  ctx.stroke();

  ctx.restore();
}


/* ---------------------------------------------------------
   7. DIBUJO DEL ESCENARIO
   --------------------------------------------------------- */

function drawScenery(time) {
  // Césped.
  for (let y = 0; y < 300; y += 24) {
    for (let x = 0; x < 240; x += 24) {
      tile('grass', x, y, 24, 24);
    }
  }

  const patches = [
    [48, 88], [4, 145], [55, 202], [8, 278],
    [190, 88], [210, 145], [186, 202], [205, 278]
  ];

  patches.forEach(([x, y], index) => {
    if (index % 2 === 0) {
      tile('bush', x, y, 22, 20);
    }
  });

  const tufts = [
    [4, 45], [57, 54], [4, 118], [66, 154],
    [4, 210], [62, 278], [192, 45], [220, 80],
    [224, 154], [194, 210], [220, 278]
  ];

  tufts.forEach(([x, y]) => {
    tile('tuft', x, y, 10, 14);
  });

  // Río animado.
  for (let y = 0; y < 300; y += 24) {
    for (let x = 88; x < 152; x += 24) {
      const variant = (
        Math.floor(time / 520) +
        Math.floor(y / 24) +
        Math.floor(x / 24)
      ) % 2 ? 'water' : 'water2';

      tile(variant, x, y, 24, 24);
    }
  }

  // Destellos que recorren la corriente.
  ctx.save();
  ctx.globalAlpha = 0.6;

  for (let i = 0; i < 8; i++) {
    const y = (i * 43 + (time * 0.025) % 43) % 300;
    const x = 95 + ((i * 17) % 47);

    ctx.fillStyle = i % 2 ? '#c3f4ff' : '#83dfff';
    ctx.fillRect(x, y, 7 + (i % 3) * 3, 1);
  }

  ctx.restore();

  // Piedras de las orillas.
  for (let y = 8; y < 300; y += 31) {
    const offset = (Math.floor(y / 31) % 2) * 3;

    blit('rock2', 78 + offset, y, 10, 13);
    blit('rock2', 152 - offset, y + 11, 10, 13);
  }

  [
    [57, 92], [8, 145], [61, 205],
    [193, 92], [221, 145]
  ].forEach(([x, y], index) => {
    blit(index % 2 ? 'rock' : 'rock2', x, y, 13, 10);
  });

  // Árboles.
  [
    [2, 5, 39, 42],
    [48, 7, 37, 40],
    [198, 5, 38, 42],
    [202, 258, 36, 37],
    [2, 258, 36, 37]
  ].forEach(([x, y, w, h]) => {
    blit('tree', x, y, w, h);
  });

  // Arbustos y flores.
  [[4, 220], [210, 220]].forEach(([x, y]) => {
    blit('bush', x, y, 22, 20);
  });

  [
    [45, 42], [6, 154], [226, 184],
    [208, 235], [60, 276], [170, 270]
  ].forEach(([x, y]) => {
    blit('flower', x, y, 10, 10);
  });
}


/* ---------------------------------------------------------
   8. MUELLES DE MADERA
   --------------------------------------------------------- */

function drawPier(x, y, width, height) {
  ctx.fillStyle = 'rgba(12,27,39,.38)';
  ctx.fillRect(x + 4, y + 5, width, height);

  ctx.fillStyle = '#42291f';
  ctx.fillRect(x, y, width, height);

  ctx.fillStyle = '#70452b';
  ctx.fillRect(x + 1, y + 1, 4, height - 2);
  ctx.fillRect(x + width - 5, y + 1, 4, height - 2);

  ctx.fillStyle = '#d6a36a';
  ctx.fillRect(x + 2, y + 2, 2, height - 4);
  ctx.fillRect(x + width - 4, y + 2, 2, height - 4);

  const plankHeight = 11;

  for (
    let plankY = y + 4;
    plankY < y + height - 3;
    plankY += plankHeight
  ) {
    ctx.fillStyle = '#a96837';
    ctx.fillRect(
      x + 5,
      plankY,
      width - 10,
      plankHeight - 1
    );

    ctx.fillStyle = '#d89a5c';
    ctx.fillRect(x + 6, plankY + 1, width - 12, 2);

    ctx.fillStyle = '#75472d';
    ctx.fillRect(
      x + 6,
      plankY + plankHeight - 2,
      width - 12,
      1
    );

    ctx.fillStyle = '#e7b778';
    ctx.fillRect(
      x + 10,
      plankY + 4,
      Math.max(4, width - 21),
      1
    );

    ctx.fillStyle = '#49372b';
    ctx.fillRect(x + 7, plankY + 3, 2, 2);
    ctx.fillRect(x + width - 9, plankY + 3, 2, 2);

    ctx.fillStyle = '#d9c29a';
    ctx.fillRect(x + 7, plankY + 3, 1, 1);
    ctx.fillRect(x + width - 9, plankY + 3, 1, 1);
  }

  ctx.fillStyle = '#4a2d20';
  ctx.fillRect(x + 1, y + 1, width - 2, 3);
  ctx.fillRect(x + 1, y + height - 4, width - 2, 3);

  ctx.fillStyle = '#d7a66c';
  ctx.fillRect(x + 3, y + 2, width - 6, 1);
}


/* ---------------------------------------------------------
   9. PERSONAJES, EFECTOS Y BUCLE DE DIBUJO
   --------------------------------------------------------- */

function drawCharacters(time) {
  for (const key of ['shepherd', 'wolf', 'goat', 'cabbage']) {
    const [x, y] = actorPosition(key, time);
    const [width, height] = actorSize(key);

    let frame = 0;

    if (
      crossing &&
      (key === 'shepherd' || key === crossing.passenger)
    ) {
      if (
        crossing.phase === 'boarding' ||
        crossing.phase === 'landing'
      ) {
        frame = 1;
      } else {
        frame = Math.floor(time / 260) % 2 === 0 ? 0 : 1;
      }
    }

    if (attack === key) {
      frame = Math.floor(time / 100) % 3;
    }

    blit(key, x, y, width, height, frame);
  }
}

function drawBoatRipples(time) {
  if (!crossing || crossing.phase !== 'sailing') {
    return;
  }

  ctx.save();
  ctx.globalAlpha = 0.35;

  for (let i = 0; i < 4; i++) {
    const sideX = boatX + (i % 2 ? 53 : -3);
    const y = 148 + i * 8 + Math.sin(time / 120 + i) * 2;

    ctx.strokeStyle = '#d5f7ff';
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.ellipse(
      sideX,
      y,
      3 + Math.sin(time / 100 + i) * 1.2,
      2,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
  }

  ctx.restore();
}

function drawAttackEffect(time) {
  if (!attack) return;

  const target = attack === 'wolf'
    ? [
        coords[side.goat].goat[0] + 22,
        coords[side.goat].goat[1] + 4
      ]
    : [
        coords[side.cabbage].cabbage[0] + 18,
        coords[side.cabbage].cabbage[1] + 8
      ];

  ctx.font = 'bold 14px monospace';
  ctx.fillStyle = '#fff4a8';

  ctx.fillText(
    '✦',
    target[0] + Math.sin(time / 70) * 3,
    target[1] - Math.abs(Math.sin(time / 90)) * 8
  );
}

function render(time) {
  sceneTime = time;
  updateCrossing(time);

  ctx.clearRect(0, 0, 240, 300);

  drawScenery(time);

  // Muelles.
  drawPier(65, 124, 31, 66);
  drawPier(144, 124, 31, 66);

  // Primero se dibuja la barca y después sus pasajeros.
  drawBoat(time);
  drawCharacters(time);
  drawBoatRipples(time);
  drawAttackEffect(time);

  requestAnimationFrame(render);
}


/* ---------------------------------------------------------
   10. INTERFAZ Y MENSAJES
   --------------------------------------------------------- */

function msg(speaker, text) {
  $('speaker').textContent = speaker;
  $('message').textContent = text;
}

function ui() {
  $('moves').textContent = moves;

  $('status').textContent = won
    ? 'ACERTIJO RESUELTO'
    : side.shepherd === 'A'
      ? 'ENCUENTRA LA SOLUCIÓN'
      : '¡CRUZA EL RÍO!';

  document.querySelectorAll('.choice').forEach((button) => {
    button.classList.toggle(
      'selected',
      button.dataset.who === who
    );
  });
}

function peril() {
  if (
    side.wolf === side.goat &&
    side.shepherd !== side.wolf
  ) {
    return 'wolf';
  }

  if (
    side.goat === side.cabbage &&
    side.shepherd !== side.goat
  ) {
    return 'goat';
  }

  return null;
}

function modal(icon, title, text, success = false) {
  $('icon').textContent = icon;
  $('title').textContent = title;
  $('detail').textContent = text;

  $('again').textContent = success
    ? 'CONTINUAR'
    : 'REINTENTAR';

  $('again').dataset.success = success ? '1' : '0';
  $('modal').classList.remove('hidden');
}


/* ---------------------------------------------------------
   10.1 COORDENADAS DEL MYSTERY CACHE
   Se muestran en el recuadro inferior izquierdo al resolverlo.
   --------------------------------------------------------- */

const MYSTERY_COORDINATES = 'N 41 53.360 E 2 48.330';

function showCoordinates() {
  const dialogue = document.querySelector('.dialogue');
  if (!dialogue) return;

  let block = $('coordinates-block');

  if (!block) {
    block = document.createElement('div');
    block.id = 'coordinates-block';
    block.style.marginTop = '12px';
    block.style.paddingTop = '10px';
    block.style.borderTop = '2px dashed #55734b';

    const label = document.createElement('b');
    label.textContent = 'COORDENADAS DEL MYSTERY CACHE';
    label.style.display = 'block';
    label.style.marginBottom = '8px';
    label.style.font = "8px 'Press Start 2P'";
    label.style.color = '#315b37';

    const value = document.createElement('p');
    value.id = 'coordinates-value';
    value.textContent = MYSTERY_COORDINATES;
    value.style.margin = '0 0 9px';
    value.style.font = "8px/1.9 'Press Start 2P'";
    value.style.fontWeight = 'bold';
    value.style.letterSpacing = '0.04em';
    value.style.overflowWrap = 'anywhere';

    const copy = document.createElement('button');
    copy.id = 'copy-coordinates';
    copy.type = 'button';
    copy.textContent = 'COPIAR COORDENADAS';
    copy.style.display = 'block';
    copy.style.margin = '0 auto';
    copy.style.padding = '9px 12px';
    copy.style.background = '#fff2d2';
    copy.style.color = '#263d2b';
    copy.style.border = '3px solid #315b37';
    copy.style.borderRadius = '4px';
    copy.style.boxShadow = 'inset 0 0 0 2px #d5bd83';
    copy.style.font = "8px 'Press Start 2P'";
    copy.style.cursor = 'pointer';
    copy.style.touchAction = 'manipulation';

    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(MYSTERY_COORDINATES);
        copy.textContent = '¡COORDENADAS COPIADAS!';
      } catch (error) {
        // Alternativa para navegadores que no permiten Clipboard API.
        const field = document.createElement('textarea');
        field.value = MYSTERY_COORDINATES;
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        const copied = document.execCommand('copy');
        field.remove();
        copy.textContent = copied
          ? '¡COORDENADAS COPIADAS!'
          : 'SELECCIONA Y COPIA';
      }
    });

    block.append(label, value, copy);
    dialogue.appendChild(block);
  }

  block.classList.remove('hidden');
}

function hideCoordinates() {
  const block = $('coordinates-block');
  if (block) block.classList.add('hidden');
}


/* ---------------------------------------------------------
   11. FINALIZACIÓN DE LOS CRUCES Y REGLAS DEL ACERTIJO
   --------------------------------------------------------- */

function finishCrossing() {
  const currentCrossing = crossing;

  side.shepherd = currentCrossing.to;

  if (currentCrossing.passenger !== 'none') {
    side[currentCrossing.passenger] = currentCrossing.to;
  }

  boatX = currentCrossing.endX;
  crossing = null;
  busy = false;
  moves++;

  $('cross').disabled = false;

  const danger = peril();

  if (danger === 'wolf') {
    attack = 'wolf';
    msg('¡PELIGRO!', 'El lobo se abalanza sobre la cabra.');

    setTimeout(() => {
      modal(
        '🐺',
        '¡EL LOBO SE COMIÓ A LA CABRA!',
        'Has dejado al lobo y a la cabra solos.'
      );
      attack = null;
    }, 950);

  } else if (danger === 'goat') {
    attack = 'goat';
    msg(
      '¡PELIGRO!',
      'La cabra empieza a mordisquear la lechuga...'
    );

    setTimeout(() => {
      modal(
        '🐐',
        '¡LA CABRA SE COMIÓ LA LECHUGA!',
        'Has dejado a la cabra sola con la lechuga.'
      );
      attack = null;
    }, 950);

  } else if (
    ['wolf', 'goat', 'cabbage'].every(
      (key) => side[key] === 'B'
    )
  ) {
    won = true;

    msg(
      '¡MISIÓN CUMPLIDA!',
      'Todos han llegado sanos y salvos a la otra orilla.'
    );

    setTimeout(() => {
      modal(
        '🏆',
        '¡ACERTIJO RESUELTO!',
        'Has conseguido cruzar el río sin perder a nadie.',
        true
      );
    }, 400);

  } else {
    msg(
      'CRUCE COMPLETADO',
      'La barca ha llegado. Elige el siguiente acompañante.'
    );
  }

  who = 'none';
  ui();
}

function cross() {
  if (busy || won) return;

  const from = side.shepherd;
  const to = from === 'A' ? 'B' : 'A';

  if (who !== 'none' && side[who] !== from) {
    msg(
      '¡ATENCIÓN!',
      'Ese acompañante está en la otra orilla.'
    );
    return;
  }

  busy = true;
  $('cross').disabled = true;

  const passenger = who;

  msg(
    '¡EN MARCHA!',
    passenger === 'none'
      ? 'El pastor sube a la barca.'
      : `El pastor ayuda a subir a ${
          passenger === 'wolf'
            ? 'el lobo'
            : passenger === 'goat'
              ? 'la cabra'
              : 'la lechuga'
        }.`
  );

  // Posiciones de salida y llegada alineadas con los muelles.
  const startX = from === 'A' ? 70 : 118;
  const endX = to === 'A' ? 70 : 118;

  boatX = startX;

  crossing = {
    phase: 'boarding',
    phaseStart: performance.now(),
    duration: 420,
    from,
    to,
    passenger,
    startX,
    endX
  };
}


/* ---------------------------------------------------------
   12. REINICIO
   --------------------------------------------------------- */

function reset() {
  side = {
    shepherd: 'A',
    wolf: 'A',
    goat: 'A',
    cabbage: 'A'
  };

  who = 'none';
  moves = 0;
  busy = false;
  won = false;
  attack = null;
  crossing = null;

  boatX = 70;
  boatTarget = 70;

  $('modal').classList.add('hidden');
  $('cross').disabled = false;
  hideCoordinates();

  msg(
    'DIARIO DEL VIAJERO',
    'El pastor debe llevar a todos a la otra orilla. ' +
    'La barca solo puede transportar al pastor y a un acompañante.'
  );

  ui();
}


/* ---------------------------------------------------------
   13. EVENTOS DE LOS BOTONES
   --------------------------------------------------------- */

document.querySelectorAll('.choice').forEach((button) => {
  button.addEventListener('click', () => {
    if (busy || won) return;

    who = button.dataset.who;
    ui();

    msg(
      'SELECCIÓN',
      who === 'none'
        ? 'El pastor cruzará solo.'
        : `Has elegido ${
            who === 'wolf'
              ? 'el lobo'
              : who === 'goat'
                ? 'la cabra'
                : 'la lechuga'
          }.`
    );
  });
});

$('cross').addEventListener('click', cross);
$('reset').addEventListener('click', reset);

$('again').addEventListener('click', () => {
  const success = $('again').dataset.success === '1';

  $('modal').classList.add('hidden');

  if (!success) {
    reset();
  } else {
    msg(
      '¡ENHORABUENA!',
      'Has resuelto el acertijo. ¡Aquí tienes las coordenadas del Mystery Cache!'
    );
    showCoordinates();
  }
});


/* ---------------------------------------------------------
   14. INICIO DEL JUEGO
   --------------------------------------------------------- */

atlas.onload = () => {
  requestAnimationFrame(render);
};

ui();