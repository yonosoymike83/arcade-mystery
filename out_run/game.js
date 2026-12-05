
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  // =====================================
  // SPRITES
  // =====================================

  const playerSprite = new Image();
  playerSprite.src = 'car-player.png';

  const palmSprite = new Image();
  palmSprite.src = 'palm.png';

  const trafficFiles = [
    'traffic-01-red-sports.png',
    'traffic-02-yellow-coupe.png',
    'traffic-03-blue-sports.png',
    'traffic-04-white-supercar.png',
    'traffic-05-green-compact.png',
    'traffic-06-purple-muscle.png'
  ];

  const trafficSprites = trafficFiles.map(file => {
    const img = new Image();
    img.src = file;
    return img;
  });

  // =====================================
  // INTERFAZ
  // =====================================

  const speedEl = document.getElementById('speed');
  const distanceEl = document.getElementById('distance');
  const scoreEl = document.getElementById('score');
  const overlay = document.getElementById('overlay');
  const crashOverlay = document.getElementById('crash-overlay');
  const finalStats = document.getElementById('final-stats');

  const rotateOverlay = document.getElementById('rotate-overlay');
  const gameShell = document.getElementById('game-shell');

  // =====================================
  // CUENTA ATRÁS ARCADE RETRO
  // =====================================

  let countdownActive = false;
  let countdownLayer = null;
  let countdownText = null;

  function createCountdownLayer() {
    if (countdownLayer || !gameShell) return;

    gameShell.style.position = 'relative';

    countdownLayer = document.createElement('div');
    countdownLayer.id = 'start-countdown';

    Object.assign(countdownLayer.style, {
      position: 'absolute',
      inset: '0',
      zIndex: '10000',
      display: 'none',
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'column',
      background: 'rgba(4, 8, 20, 0.28)',
      pointerEvents: 'none',
      fontFamily: 'monospace',
      textAlign: 'center'
    });

    const panel = document.createElement('div');

    Object.assign(panel.style, {
      minWidth: 'min(72vw, 430px)',
      padding: 'clamp(12px, 2.5vw, 24px) clamp(24px, 5vw, 54px)',
      boxSizing: 'border-box',
      background: 'linear-gradient(180deg, rgba(10,15,28,.96), rgba(20,12,24,.96))',
      border: '3px solid #f6c85f',
      outline: '2px solid rgba(255,235,170,.45)',
      outlineOffset: '5px',
      boxShadow: '0 0 0 8px rgba(0,0,0,.25), 0 0 28px rgba(255,170,65,.35), inset 0 0 22px rgba(255,170,65,.10)',
      position: 'relative',
      overflow: 'hidden'
    });

    // Cabecera
    const label = document.createElement('div');
    label.textContent = 'MYSTERY ROAD  •  ARCADE RACE';

    Object.assign(label.style, {
      color: '#f6c85f',
      fontSize: 'clamp(10px, 2vw, 16px)',
      fontWeight: '900',
      letterSpacing: '0.22em',
      marginBottom: 'clamp(8px, 1.8vw, 16px)',
      textShadow: '0 0 8px rgba(255,190,75,.7)'
    });

    // Número principal
    countdownText = document.createElement('div');

    Object.assign(countdownText.style, {
      color: '#fff0b0',
      fontSize: 'clamp(82px, 23vw, 190px)',
      lineHeight: '0.95',
      fontWeight: '900',
      letterSpacing: '0.04em',
      fontFamily: 'Impact, "Arial Black", monospace',
      fontStyle: 'italic',
      WebkitTextStroke: '1px #ffb84d',
      textShadow: '0 0 5px #fff0b0, 0 0 16px rgba(255,177,65,.9), 4px 5px 0 #9d2929, 7px 9px 0 #401d2b',
      transform: 'scale(1)'
    });

    // Pie del panel
    const footer = document.createElement('div');
    footer.textContent = 'READY  •  SET  •  GO!';

    Object.assign(footer.style, {
      color: '#f28b62',
      fontSize: 'clamp(9px, 1.7vw, 13px)',
      fontWeight: '900',
      letterSpacing: '0.3em',
      marginTop: 'clamp(8px, 1.8vw, 16px)',
      textShadow: '0 0 8px rgba(242,139,98,.65)'
    });

    panel.appendChild(label);
    panel.appendChild(countdownText);
    panel.appendChild(footer);

    countdownLayer.appendChild(panel);
    gameShell.appendChild(countdownLayer);
  }

  function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async function playStartCountdown() {
    createCountdownLayer();

    if (!countdownLayer || !countdownText) {
      countdownActive = false;
      speed = 0;
      return;
    }

    countdownLayer.style.display = 'flex';

    for (const number of ['3', '2', '1', 'DRIVE!']) {
      countdownText.textContent = number;

      countdownText.style.fontSize = number === 'DRIVE!'
        ? 'clamp(52px, 15vw, 125px)'
        : 'clamp(82px, 23vw, 190px)';

      countdownText.animate(
        [
          {
            transform: 'scale(1.35)',
            opacity: 0.25,
            filter: 'brightness(2)'
          },
          {
            transform: 'scale(1)',
            opacity: 1,
            filter: 'brightness(1)'
          }
        ],
        {
          duration: 300,
          easing: 'steps(5, end)'
        }
      );

      await wait(number === 'DRIVE!' ? 650 : 850);
    }

    countdownLayer.style.display = 'none';
    countdownActive = false;
    speed = 0;
  }

  // =====================================
  // PANTALLA COMPLETA Y ORIENTACIÓN
  // =====================================

  function isMobileDevice() {
    return window.matchMedia('(max-width: 900px), (pointer: coarse)').matches;
  }

  function isPortrait() {
    return window.matchMedia('(orientation: portrait)').matches;
  }

  async function enterArcadeMode() {
    if (!isMobileDevice()) return;

    try {
      if (
        !document.fullscreenElement &&
        gameShell &&
        gameShell.requestFullscreen
      ) {
        await gameShell.requestFullscreen();
      }
    } catch (error) {
      // El navegador puede no permitir pantalla completa.
    }

    try {
      if (screen.orientation && screen.orientation.lock) {
        await screen.orientation.lock('landscape');
      }
    } catch (error) {
      // Si no se puede bloquear, se muestra el aviso de giro.
    }

    resize();
    updateRotatePrompt();
  }

  function updateRotatePrompt() {
    if (!rotateOverlay) return;

    const show = isMobileDevice() && isPortrait() && running;
    rotateOverlay.classList.toggle('hidden', !show);
  }

  document.addEventListener('fullscreenchange', () => {
    setTimeout(() => {
      resize();
      updateRotatePrompt();
    }, 120);
  });

  window.addEventListener('orientationchange', () => {
    setTimeout(() => {
      resize();
      updateRotatePrompt();
    }, 250);
  });

  // =====================================
  // ESTADO DEL JUEGO
  // =====================================

  let W = 800, H = 500;
  let running = false;
  let lastTime = 0;

  let playerX = 0;
  let speed = 0;
  let distance = 0;
  let score = 0;
  let roadPhase = 0;

  let curve = 0;
  let curveTarget = 0;
  let curveTimer = 0;

  let spawnTimer = 0;
  let traffic = [];

  let keys = {
    left: false,
    right: false
  };

  const roadSegments = 110;
  const MAX_SPEED = 230;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  // =====================================
  // ADAPTACIÓN DE PANTALLA
  // =====================================

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));

    W = canvas.width;
    H = canvas.height;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  window.addEventListener('resize', resize);
  resize();

  // =====================================
  // PERSPECTIVA DE CARRETERA
  // =====================================

  function roadPoint(depth) {
    const horizon = H * 0.39;

    const y = horizon +
      Math.pow(depth, 1.65) * (H - horizon);

    const half = lerp(
      W * 0.035,
      W * 0.48,
      Math.pow(depth, 0.85)
    );

    const bend =
      curve * Math.pow(depth, 1.8) * W * 0.23;

    const center = W * 0.5 + bend;

    return {
      y,
      half,
      center,
      left: center - half,
      right: center + half
    };
  }

  // =====================================
  // TAMAÑO DEL FERRARI
  // =====================================

  function getPlayerSize() {
    const p = roadPoint(1);
    const ratio = 1.425;

    const laneWidth = (p.half * 2) / 3;

    const w = Math.min(
      laneWidth * 0.68,
      W * 0.24,
      H * 0.22 * ratio
    );

    const h = w / ratio;

    return { w, h };
  }

  // =====================================
  // FONDO
  // =====================================

  function drawBackground() {
    const horizon = H * 0.39;

    const sky = ctx.createLinearGradient(
      0, 0, 0, horizon
    );

    sky.addColorStop(0, '#3b5da5');
    sky.addColorStop(0.58, '#e88b9b');
    sky.addColorStop(1, '#ffd18a');

    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, horizon);

    // SOL
    ctx.fillStyle = '#ffe9a1';

    ctx.beginPath();
    ctx.arc(
      W * 0.77,
      H * 0.22,
      H * 0.075,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // MONTAÑAS
    ctx.fillStyle = '#596c91';

    ctx.beginPath();
    ctx.moveTo(0, horizon);

    for (let x = 0; x <= W; x += W / 12) {
      ctx.lineTo(
        x,
        horizon -
          (Math.sin(x * 0.013) * H * 0.045 + H * 0.025)
      );
    }

    ctx.lineTo(W, horizon);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#354e76';

    ctx.beginPath();
    ctx.moveTo(0, horizon);

    for (let x = 0; x <= W; x += W / 16) {
      ctx.lineTo(
        x,
        horizon -
          (Math.cos(x * 0.018) * H * 0.035 + H * 0.012)
      );
    }

    ctx.lineTo(W, horizon);
    ctx.closePath();
    ctx.fill();

    // TERRENO
    ctx.fillStyle = '#4b9b55';
    ctx.fillRect(0, horizon, W, H - horizon);
  }

  // =====================================
  // PALMERAS
  // =====================================

  function drawTree(x, y, size, flip = false) {
    if (
      size < 3 ||
      !palmSprite.complete ||
      !palmSprite.naturalWidth
    ) return;

    ctx.save();
    ctx.translate(x, y);

    if (flip) {
      ctx.scale(-1, 1);
    }

    const height = size * 1.5;

    ctx.drawImage(
      palmSprite,
      -size / 2,
      -height,
      size,
      height
    );

    ctx.restore();
  }

  // =====================================
  // CARRETERA
  // =====================================

  function drawRoad() {
    ctx.fillStyle = '#6b9b52';
    ctx.fillRect(0, H * 0.39, W, H * 0.61);

    for (let i = 0; i < roadSegments; i++) {
      const d1 = i / roadSegments;
      const d2 = (i + 1) / roadSegments;

      const a = roadPoint(d1);
      const b = roadPoint(d2);

      // BANDAS DEL ASFALTO
      const band =
        Math.floor((i * 1.6 - roadPhase) / 10) % 2 === 0;

      // ARCÉN IZQUIERDO
      ctx.fillStyle = '#d9c49a';

      ctx.beginPath();
      ctx.moveTo(a.left - a.half * 0.20, a.y);
      ctx.lineTo(a.left, a.y);
      ctx.lineTo(b.left, b.y);
      ctx.lineTo(b.left - b.half * 0.20, b.y);
      ctx.closePath();
      ctx.fill();

      // ARCÉN DERECHO
      ctx.beginPath();
      ctx.moveTo(a.right, a.y);
      ctx.lineTo(a.right + a.half * 0.20, a.y);
      ctx.lineTo(b.right + b.half * 0.20, b.y);
      ctx.lineTo(b.right, b.y);
      ctx.closePath();
      ctx.fill();

      // ASFALTO
      ctx.fillStyle = band ? '#555963' : '#505560';

      ctx.beginPath();
      ctx.moveTo(a.left, a.y);
      ctx.lineTo(a.right, a.y);
      ctx.lineTo(b.right, b.y);
      ctx.lineTo(b.left, b.y);
      ctx.closePath();
      ctx.fill();

      // BORDILLOS
      const ca = Math.max(1, a.half * 0.055);
      const cb = Math.max(1, b.half * 0.055);

      ctx.fillStyle =
        Math.floor((i * 2 - roadPhase) / 7) % 2 === 0
          ? '#f7f0dd'
          : '#d94c55';

      ctx.beginPath();
      ctx.moveTo(a.left - ca, a.y);
      ctx.lineTo(a.left, a.y);
      ctx.lineTo(b.left, b.y);
      ctx.lineTo(b.left - cb, b.y);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(a.right, a.y);
      ctx.lineTo(a.right + ca, a.y);
      ctx.lineTo(b.right + cb, b.y);
      ctx.lineTo(b.right, b.y);
      ctx.closePath();
      ctx.fill();

      // LÍNEAS DE CARRIL
      if (
        Math.floor((i * 2.5 - roadPhase) / 10) % 2 === 0
      ) {
        ctx.fillStyle = '#f6e8ae';

        for (let lane = 1; lane <= 2; lane++) {
          const xa =
            a.left + (a.right - a.left) * lane / 3;

          const xb =
            b.left + (b.right - b.left) * lane / 3;

          const wa = Math.max(0.7, a.half * 0.009);
          const wb = Math.max(0.7, b.half * 0.009);

          ctx.beginPath();
          ctx.moveTo(xa - wa, a.y);
          ctx.lineTo(xa + wa, a.y);
          ctx.lineTo(xb + wb, b.y);
          ctx.lineTo(xb - wb, b.y);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // =====================================
    // PALMERAS EN MOVIMIENTO
    // =====================================

    const treeSpacing = 25;
    const treeScroll = (roadPhase * 0.25) % treeSpacing;

    for (
      let i = treeScroll;
      i < roadSegments;
      i += treeSpacing
    ) {
      const depth = i / roadSegments;

      if (depth < 0.04) continue;

      const p = roadPoint(depth);
      const scale = Math.pow(depth, 1.15);
      const treeSize = W * 0.30 * scale;

      drawTree(
        p.left - treeSize * 0.38,
        p.y,
        treeSize
      );

      drawTree(
        p.right + treeSize * 0.38,
        p.y,
        treeSize,
        true
      );
    }
  }

  // =====================================
  // COCHE GENÉRICO DE EMERGENCIA
  // =====================================

  function drawFallbackCar(x, y, w, h, color) {
    ctx.save();

    ctx.translate(x, y);
    ctx.scale(w, h);

    // SOMBRA
    ctx.fillStyle = '#10152266';
    ctx.beginPath();
    ctx.ellipse(0, 0.39, 0.53, 0.105, 0, 0, Math.PI * 2);
    ctx.fill();

    // RUEDAS
    ctx.fillStyle = '#15171d';
    ctx.fillRect(-0.49, -0.02, 0.16, 0.39);
    ctx.fillRect(0.33, -0.02, 0.16, 0.39);

    // CARROCERÍA
    ctx.fillStyle = color;
    ctx.beginPath();

    ctx.moveTo(-0.43, 0.34);
    ctx.lineTo(-0.48, 0.13);
    ctx.lineTo(-0.40, -0.20);
    ctx.lineTo(-0.31, -0.42);
    ctx.lineTo(0.31, -0.42);
    ctx.lineTo(0.40, -0.20);
    ctx.lineTo(0.48, 0.13);
    ctx.lineTo(0.43, 0.34);

    ctx.closePath();
    ctx.fill();

    // PARABRISAS
    ctx.fillStyle = '#1a3347';
    ctx.fillRect(-0.30, -0.35, 0.60, 0.17);

    // FAROS
    ctx.fillStyle = '#fff2b0';
    ctx.fillRect(-0.39, 0.05, 0.15, 0.10);
    ctx.fillRect(0.24, 0.05, 0.15, 0.10);

    // PARACHOQUES
    ctx.fillStyle = '#aeb5bd';
    ctx.fillRect(-0.43, 0.33, 0.86, 0.035);

    ctx.restore();
  }

  // =====================================
  // TRÁFICO CON SPRITES
  // =====================================

  function drawTraffic() {
    traffic.sort((a, b) => a.z - b.z);

    const playerSize = getPlayerSize();

    for (const car of traffic) {
      const p = roadPoint(car.z);

      const laneX =
        p.left +
        (p.right - p.left) * ((car.lane + 0.5) / 3);

      const scale = Math.pow(car.z, 1.30);
      const w = playerSize.w * 1.05 * scale;

      const sprite = trafficSprites[car.spriteIndex];

      let h;

      if (sprite && sprite.naturalWidth) {
        const ratio =
          sprite.naturalWidth / sprite.naturalHeight;

        h = w / ratio;
      } else {
        h = w * 0.72;
      }

      const y = p.y;

      ctx.save();

      // SOMBRA
      ctx.fillStyle = '#10152266';

      ctx.beginPath();
      ctx.ellipse(
        laneX,
        y - h * 0.035,
        w * 0.48,
        h * 0.09,
        0,
        0,
        Math.PI * 2
      );

      ctx.fill();

      if (sprite && sprite.complete && sprite.naturalWidth) {
        ctx.imageSmoothingEnabled = false;

        ctx.drawImage(
          sprite,
          laneX - w / 2,
          y - h,
          w,
          h
        );
      } else {
        drawFallbackCar(
          laneX,
          y - h / 2,
          w,
          h,
          '#2878d0'
        );
      }

      ctx.restore();
    }

    ctx.imageSmoothingEnabled = true;
  }

  // =====================================
  // FERRARI DEL JUGADOR
  // =====================================

  function drawPlayer() {
    const p = roadPoint(1);

    const x =
      p.center + playerX * p.half * 0.78;

    const { w, h } = getPlayerSize();
    const y = H * 0.835;

    if (
      playerSprite.complete &&
      playerSprite.naturalWidth
    ) {
      ctx.save();

      // SOMBRA
      ctx.fillStyle = '#10152266';

      ctx.beginPath();
      ctx.ellipse(
        x,
        y + h * 0.43,
        w * 0.43,
        h * 0.10,
        0,
        0,
        Math.PI * 2
      );

      ctx.fill();

      // FERRARI
      ctx.drawImage(
        playerSprite,
        x - w / 2,
        y - h / 2,
        w,
        h
      );

      ctx.restore();
    } else {
      drawFallbackCar(
        x,
        y,
        w,
        h,
        '#e52d45'
      );
    }
  }

  // =====================================
  // DIBUJADO GENERAL
  // =====================================

  function draw() {
    ctx.clearRect(0, 0, W, H);

    drawBackground();
    drawRoad();
    drawTraffic();
    drawPlayer();

    // SCANLINES RETRO
    ctx.fillStyle = '#07102012';

    for (let y = 0; y < H; y += 4) {
      ctx.fillRect(0, y, W, 1);
    }
  }

  // =====================================
  // GENERACIÓN DE TRÁFICO
  // =====================================

  function spawnTraffic() {
    const lane = Math.floor(Math.random() * 3);

    const spriteIndex = Math.floor(
      Math.random() * trafficSprites.length
    );

    traffic.push({
      z: 0.04,
      lane,
      spriteIndex,
      speed: 0.45 + Math.random() * 0.25
    });
  }

  // =====================================
  // ACTUALIZACIÓN DEL JUEGO
  // =====================================

  function update(dt) {
    if (!running || countdownActive) return;

    const step = dt / 16.667;

    speed = lerp(
      speed,
      MAX_SPEED,
      0.008 * step
    );

    // DIRECCIÓN
    const steer =
      (keys.right ? 1 : 0) -
      (keys.left ? 1 : 0);

    playerX +=
      steer * 0.035 * step *
      (0.7 + speed / MAX_SPEED * 0.5);

    playerX = clamp(playerX, -1.15, 1.15);

    // PENALIZACIÓN POR SALIR DE LA CARRETERA
    if (Math.abs(playerX) > 0.92) {
      speed = Math.max(
        75,
        speed - 1.6 * step
      );
    } else {
      speed = Math.min(
        MAX_SPEED,
        speed + 0.15 * step
      );
    }

    // CURVAS
    curveTimer -= dt;

    if (curveTimer <= 0) {
      curveTarget =
        (Math.random() - 0.5) * 1.25;

      curveTimer =
        2200 + Math.random() * 2600;
    }

    curve = lerp(
      curve,
      curveTarget,
      0.0008 * dt
    );

    // DISTANCIA Y VELOCIDAD
    const travel =
      speed / 230 * 0.012 * step;

    roadPhase += travel * 100;

    distance +=
      speed / 3.6 * dt / 1000;

    score += Math.round(
      speed / 15 * step
    );

    // GENERACIÓN DE COCHES
    spawnTimer -= dt;

    if (spawnTimer <= 0) {
      spawnTraffic();

      spawnTimer =
        850 + Math.random() * 800;
    }

    // MOVIMIENTO Y COLISIONES
    for (const car of traffic) {
      car.z += travel * car.speed;

      const trafficPosition =
        (car.lane - 1) * (2 / 3);

      const playerPosition =
        playerX * 0.78;

      if (
        car.z > 0.84 &&
        car.z < 1.02 &&
        Math.abs(trafficPosition - playerPosition) < 0.43
      ) {
        endGame();
        break;
      }
    }

    traffic = traffic.filter(
      c => c.z < 1.08
    );

    // MARCADORES
    speedEl.textContent =
      String(Math.round(speed)).padStart(3, '0');

    distanceEl.textContent =
      String(Math.floor(distance)).padStart(4, '0');

    scoreEl.textContent =
      String(score).padStart(6, '0');
  }

  // =====================================
  // BUCLE PRINCIPAL
  // =====================================

  function loop(t) {
    const dt = Math.min(
      40,
      t - lastTime || 16.67
    );

    lastTime = t;

    update(dt);
    draw();

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);

  // =====================================
  // INICIAR PARTIDA
  // =====================================

  async function startGame() {
    if (running) return;

    // Primero se activa pantalla completa y orientación.
    await enterArcadeMode();

    playerX = 0;
    speed = 0;
    distance = 0;
    score = 0;

    roadPhase = 0;

    curve = 0;
    curveTarget = 0;
    curveTimer = 1500;

    spawnTimer = 1000;
    traffic = [];

    keys.left = false;
    keys.right = false;

    overlay.classList.add('hidden');
    crashOverlay.classList.add('hidden');

    // Pausar el juego durante la cuenta atrás.
    running = true;
    countdownActive = true;

    updateRotatePrompt();

    await playStartCountdown();
  }

  // =====================================
  // FIN DE PARTIDA
  // =====================================

  function endGame() {
    if (!running) return;

    running = false;

    finalStats.textContent =
      `DISTANCE ${String(Math.floor(distance)).padStart(4, '0')} M · SCORE ${String(score).padStart(6, '0')}`;

    crashOverlay.classList.remove('hidden');
    updateRotatePrompt();
  }

  // =====================================
  // BOTONES DE INTERFAZ
  // =====================================

  document.getElementById('start-button')
    .addEventListener('click', startGame);

  document.getElementById('restart-button')
    .addEventListener('click', startGame);

  // =====================================
  // TECLADO
  // =====================================

  function setKey(key, down) {
    if (
      key === 'ArrowLeft' ||
      key === 'a' ||
      key === 'A'
    ) {
      keys.left = down;
    }

    if (
      key === 'ArrowRight' ||
      key === 'd' ||
      key === 'D'
    ) {
      keys.right = down;
    }
  }

  window.addEventListener('keydown', e => {
    if (
      ['ArrowLeft', 'ArrowRight', ' '].includes(e.key)
    ) {
      e.preventDefault();
    }

    setKey(e.key, true);
  });

  window.addEventListener('keyup', e => {
    setKey(e.key, false);
  });

  window.addEventListener('blur', () => {
    keys.left = false;
    keys.right = false;
  });

  // =====================================
  // CONTROLES TÁCTILES
  // =====================================

  function bindTouch(id, dir) {
    const el = document.getElementById(id);

    const down = e => {
      e.preventDefault();
      keys[dir] = true;
    };

    const up = e => {
      e.preventDefault();
      keys[dir] = false;
    };

    el.addEventListener('pointerdown', down);

    [
      'pointerup',
      'pointercancel',
      'pointerleave'
    ].forEach(ev => {
      el.addEventListener(ev, up);
    });
  }

  bindTouch('left-button', 'left');
  bindTouch('right-button', 'right');

})();
