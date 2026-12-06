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

  // Cambia esta línea cuando tengas las coordenadas definitivas.
  const CACHE_COORDINATES = 'COORDENADAS PENDIENTES';

  let cacheOverlay = null;
  let cacheCopyButton = null;
  let cacheModalOpen = false;

  // =====================================
  // TIPOGRAFÍA ARCADE UNIFICADA
  // =====================================

  if (!document.getElementById('mystery-road-fonts')) {
    const fontLink = document.createElement('link');
    fontLink.id = 'mystery-road-fonts';
    fontLink.rel = 'stylesheet';
    fontLink.href =
      'https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Roboto+Mono:wght@400;500;700&display=swap';

    document.head.appendChild(fontLink);
  }

  if (!document.getElementById('mystery-road-retro-type')) {
    const retroStyle = document.createElement('style');
    retroStyle.id = 'mystery-road-retro-type';

    retroStyle.textContent = `
      #cache-overlay,
      #cache-overlay button,
      #cache-overlay h1,
      #cache-overlay h2,
      #cache-overlay h3,
      #cache-overlay .eyebrow,
      #cache-overlay .subtitle,
      #overlay,
      #crash-overlay,
      #rotate-overlay,
      #start-countdown {
        font-family: 'Press Start 2P', monospace !important;
      }

      #cache-overlay .eyebrow {
        font-size: clamp(7px, 1.5vw, 10px) !important;
        line-height: 1.8 !important;
      }

      #cache-overlay h2 {
        font-family: 'Press Start 2P', monospace !important;
        font-size: clamp(13px, 2.8vw, 22px) !important;
        line-height: 1.65 !important;
      }

      #cache-overlay .subtitle {
        font-size: clamp(7px, 1.5vw, 10px) !important;
        line-height: 1.8 !important;
      }

      #cache-overlay #cache-coordinate {
        font-family: 'Press Start 2P', monospace !important;
        font-size: clamp(8px, 1.7vw, 12px) !important;
        line-height: 1.8 !important;
      }

      #cache-overlay button {
        font-family: 'Press Start 2P', monospace !important;
        font-size: clamp(7px, 1.35vw, 10px) !important;
        line-height: 1.8 !important;
      }

      #start-countdown > div {
        font-family: 'Press Start 2P', monospace !important;
        font-style: normal !important;
        font-weight: 400 !important;
        letter-spacing: 0 !important;
        line-height: 1.5 !important;
        text-shadow: 5px 5px 0 #d52d78, 9px 9px 0 #173b91 !important;
      }
    `;

    document.head.appendChild(retroStyle);
  }

  const rotateOverlay = document.getElementById('rotate-overlay');
  const gameShell = document.getElementById('game-shell');

  // =====================================
  // CUENTA ATRÁS DE SALIDA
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
      background: 'rgba(0, 0, 0, 0.16)',
      pointerEvents: 'none',
      fontFamily: "'Press Start 2P', monospace",
      textAlign: 'center'
    });

    countdownText = document.createElement('div');

    Object.assign(countdownText.style, {
      color: '#fff4c2',
      fontSize: 'clamp(42px, 12vw, 100px)',
      lineHeight: '1.4',
      fontWeight: 'normal',
      letterSpacing: '0',
      fontStyle: 'normal',
      textShadow: '5px 5px 0 #d52d78, 9px 9px 0 #173b91',
      transform: 'scale(1)'
    });

    countdownLayer.appendChild(countdownText);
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

      countdownText.style.fontSize =
        number === 'DRIVE!'
          ? 'clamp(24px, 7vw, 60px)'
          : 'clamp(42px, 12vw, 100px)';

      countdownText.animate(
        [
          { transform: 'scale(1.35)', opacity: 0.35 },
          { transform: 'scale(1)', opacity: 1 }
        ],
        {
          duration: 260,
          easing: 'ease-out'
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
    return window.matchMedia(
      '(max-width: 900px), (pointer: coarse)'
    ).matches;
  }

  function isPortrait() {
    return window.matchMedia(
      '(orientation: portrait)'
    ).matches;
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

    const show =
      isMobileDevice() &&
      isPortrait() &&
      running;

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

  let W = 800;
  let H = 500;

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

  let nextCacheDistance = 2500;

  let keys = {
    left: false,
    right: false
  };

  const roadSegments = 110;
  const MAX_SPEED = 230;

  const clamp = (v, a, b) =>
    Math.max(a, Math.min(b, v));

  const lerp = (a, b, t) =>
    a + (b - a) * t;

  // =====================================
  // ADAPTACIÓN DE PANTALLA
  // =====================================

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(
      window.devicePixelRatio || 1,
      2
    );

    canvas.width = Math.max(
      1,
      Math.floor(rect.width * dpr)
    );

    canvas.height = Math.max(
      1,
      Math.floor(rect.height * dpr)
    );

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
      curve * Math.pow(depth, 1.5) * W * 0.12;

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

      // PALMERA IZQUIERDA
      drawTree(
        p.left - treeSize * 0.38,
        p.y,
        treeSize
      );

      // PALMERA DERECHA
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
  // MONEDA GEOCACHING
  // =====================================

  function drawCacheCoin(cache) {
    const p = roadPoint(cache.z);

    const laneX =
      p.left +
      (p.right - p.left) * ((cache.lane + 0.5) / 3);

    const scale = Math.pow(cache.z, 1.2);
    const radius = Math.max(5, W * 0.035 * scale);
    const y = p.y - radius * 0.85;

    ctx.save();

    ctx.shadowColor = '#ffd700';
    ctx.shadowBlur = 18 * scale + 5;

    ctx.fillStyle = '#ffd84a';
    ctx.strokeStyle = '#fff8b5';
    ctx.lineWidth = Math.max(1, radius * 0.18);

    ctx.beginPath();
    ctx.arc(laneX, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#a96713';
    ctx.lineWidth = Math.max(1, radius * 0.09);

    ctx.beginPath();
    ctx.arc(laneX, y, radius * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#71420e';
    ctx.font = `900 ${Math.max(5, radius * 0.8)}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GC', laneX, y);

    ctx.restore();
  }

  // =====================================
  // TRÁFICO CON SPRITES
  // =====================================

  function drawTraffic() {
    // Dibujar primero los coches lejanos
    traffic.sort((a, b) => a.z - b.z);

    const playerSize = getPlayerSize();

    for (const car of traffic) {

      // MONEDA GEOCACHING
      if (car.isCache) {
        drawCacheCoin(car);
        continue;
      }

      const p = roadPoint(car.z);

      // Centro real de cada uno de los tres carriles
      const laneX =
        p.left +
        (p.right - p.left) * ((car.lane + 0.5) / 3);

      // Escalado de perspectiva
      const scale = Math.pow(car.z, 1.30);

      // Tamaño relativo al Ferrari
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

      // La base del coche coincide con la carretera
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
        // SPRITE DEL COCHE
        ctx.imageSmoothingEnabled = false;

        ctx.drawImage(
          sprite,
          laneX - w / 2,
          y - h,
          w,
          h
        );
      } else {
        // Mientras carga la imagen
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
  }  // =====================================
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
  // MONEDA GEOCACHING
  // =====================================

  function drawCacheCoin(cache) {
    const p = roadPoint(cache.z);

    const laneX =
      p.left +
      (p.right - p.left) * ((cache.lane + 0.5) / 3);

    const scale = Math.pow(cache.z, 1.2);
    const radius = Math.max(5, W * 0.035 * scale);
    const y = p.y - radius * 0.85;

    ctx.save();

    ctx.shadowColor = '#ffd700';
    ctx.shadowBlur = 18 * scale + 5;

    ctx.fillStyle = '#ffd84a';
    ctx.strokeStyle = '#fff8b5';
    ctx.lineWidth = Math.max(1, radius * 0.18);

    ctx.beginPath();
    ctx.arc(laneX, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#a96713';
    ctx.lineWidth = Math.max(1, radius * 0.09);

    ctx.beginPath();
    ctx.arc(laneX, y, radius * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#71420e';
    ctx.font = `900 ${Math.max(5, radius * 0.8)}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GC', laneX, y);

    ctx.restore();
  }

  // =====================================
  // TRÁFICO CON SPRITES
  // =====================================

  function drawTraffic() {
    // Dibujar primero los coches lejanos
    traffic.sort((a, b) => a.z - b.z);

    const playerSize = getPlayerSize();

    for (const car of traffic) {

      // MONEDA GEOCACHING
      if (car.isCache) {
        drawCacheCoin(car);
        continue;
      }

      const p = roadPoint(car.z);

      // Centro real de cada uno de los tres carriles
      const laneX =
        p.left +
        (p.right - p.left) * ((car.lane + 0.5) / 3);

      // Escalado de perspectiva
      const scale = Math.pow(car.z, 1.30);

      // Tamaño relativo al Ferrari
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

      // La base del coche coincide con la carretera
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
        // SPRITE DEL COCHE
        ctx.imageSmoothingEnabled = false;

        ctx.drawImage(
          sprite,
          laneX - w / 2,
          y - h,
          w,
          h
        );
      } else {
        // Mientras carga la imagen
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
    if (!running || countdownActive || cacheModalOpen) return;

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

    // APARICIÓN DE MONEDAS CADA 2.500 METROS
    if (distance >= nextCacheDistance) {
      traffic.push({
        z: 0.08,
        lane: 1,
        speed: 0.8,
        isCache: true
      });

      nextCacheDistance += 2500;
    }

    // MOVIMIENTO Y COLISIONES
    for (const car of traffic) {
      car.z += travel * car.speed;

      const trafficPosition =
        (car.lane - 1) * (2 / 3);

      const playerPosition =
        playerX * 0.78;

      // DETECTAR COLISIÓN
      if (
        car.z > 0.84 &&
        car.z < 1.02 &&
        Math.abs(trafficPosition - playerPosition) < 0.43
      ) {
        if (car.isCache) {
          traffic = traffic.filter(
            item => item !== car
          );

          collectCache();
        } else {
          endGame();
        }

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
  // VENTANA DE MONEDA GEOCACHING
  // =====================================

  function createCacheOverlay() {
    if (cacheOverlay) return;

    cacheOverlay = document.createElement('div');
    cacheOverlay.id = 'cache-overlay';

    Object.assign(cacheOverlay.style, {
      position: 'fixed',
      inset: '0',
      zIndex: '20000',
      display: 'none',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '8px',
      background: 'rgba(0,0,0,0.82)',
      overflowY: 'auto',
      fontFamily: "'Press Start 2P', monospace"
    });

    const panel = document.createElement('div');

    Object.assign(panel.style, {
      boxSizing: 'border-box',
      width: 'min(92vw, 560px)',
      maxHeight: 'calc(100dvh - 16px)',
      overflowY: 'auto',
      padding: '20px',
      background: '#101827',
      border: '3px solid #ffd84a',
      boxShadow: '0 0 25px rgba(255,216,74,0.35)',
      color: '#fff4c2',
      textAlign: 'center'
    });

    const eyebrow = document.createElement('div');
    eyebrow.className = 'eyebrow';
    eyebrow.textContent = 'MYSTERY ROAD · BONUS';

    Object.assign(eyebrow.style, {
      color: '#ffd84a',
      fontSize: '9px',
      lineHeight: '1.8',
      marginBottom: '18px'
    });

    const title = document.createElement('h2');
    title.textContent = 'GEOCACHE FOUND!';

    Object.assign(title.style, {
      color: '#ffd84a',
      fontFamily: "'Press Start 2P', monospace",
      fontSize: 'clamp(13px, 2.8vw, 22px)',
      lineHeight: '1.65',
      margin: '0 0 16px'
    });

    const subtitle = document.createElement('p');
    subtitle.className = 'subtitle';
    subtitle.textContent = 'HAS ENCONTRADO UNA MONEDA SECRETA';

    Object.assign(subtitle.style, {
      color: '#d9e4f5',
      fontSize: '9px',
      lineHeight: '1.8',
      margin: '0 0 20px'
    });

    const coin = document.createElement('div');
    coin.textContent = 'GC';

    Object.assign(coin.style, {
      width: '76px',
      height: '76px',
      margin: '0 auto 20px',
      borderRadius: '50%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(145deg, #fff2a1, #d99b18)',
      border: '4px solid #fff4bd',
      boxShadow: '0 0 24px #ffd84a',
      color: '#71420e',
      fontSize: '20px'
    });

    const coordinateLabel = document.createElement('div');
    coordinateLabel.textContent = 'COORDENADAS';

    Object.assign(coordinateLabel.style, {
      color: '#53e6ef',
      fontSize: '9px',
      marginBottom: '12px'
    });

    const coordinates = document.createElement('div');
    coordinates.id = 'cache-coordinate';
    coordinates.textContent = CACHE_COORDINATES;

    Object.assign(coordinates.style, {
      padding: '14px 8px',
      marginBottom: '18px',
      background: '#080f1c',
      border: '1px solid #53e6ef',
      color: '#fff',
      fontFamily: "'Press Start 2P', monospace",
      fontSize: 'clamp(8px, 1.7vw, 12px)',
      lineHeight: '1.8',
      overflowWrap: 'anywhere'
    });

    const buttons = document.createElement('div');

    Object.assign(buttons.style, {
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: '10px'
    });

    cacheCopyButton = document.createElement('button');
    cacheCopyButton.textContent = 'COPIAR';

    Object.assign(cacheCopyButton.style, {
      padding: '12px 14px',
      border: '2px solid #53e6ef',
      background: '#123746',
      color: '#fff',
      cursor: 'pointer',
      fontFamily: "'Press Start 2P', monospace",
      fontSize: '9px'
    });

    cacheCopyButton.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(CACHE_COORDINATES);
        cacheCopyButton.textContent = 'COPIADO!';
      } catch (error) {
        const temp = document.createElement('textarea');
        temp.value = CACHE_COORDINATES;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        temp.remove();
        cacheCopyButton.textContent = 'COPIADO!';
      }
    });

    const continueButton = document.createElement('button');
    continueButton.textContent = 'CONTINUAR';

    Object.assign(continueButton.style, {
      padding: '12px 14px',
      border: '2px solid #ffd84a',
      background: '#665019',
      color: '#fff4c2',
      cursor: 'pointer',
      fontFamily: "'Press Start 2P', monospace",
      fontSize: '9px'
    });

    continueButton.addEventListener('click', () => {
      cacheOverlay.style.display = 'none';
      cacheModalOpen = false;
      cacheCopyButton.textContent = 'COPIAR';
    });

    buttons.appendChild(cacheCopyButton);
    buttons.appendChild(continueButton);

    panel.appendChild(eyebrow);
    panel.appendChild(title);
    panel.appendChild(subtitle);
    panel.appendChild(coin);
    panel.appendChild(coordinateLabel);
    panel.appendChild(coordinates);
    panel.appendChild(buttons);

    cacheOverlay.appendChild(panel);
    document.body.appendChild(cacheOverlay);
  }

  function collectCache() {
    if (!cacheOverlay) {
      createCacheOverlay();
    }

    cacheModalOpen = true;
    cacheOverlay.style.display = 'flex';
  }
  // ======================================================
// BUCLE PRINCIPAL
// ======================================================

function loop(timestamp) {
    const dt = Math.min((timestamp - lastTime) / 1000 || 0, 0.05);
    lastTime = timestamp;

    update(dt);
    draw();

    requestAnimationFrame(loop);
}


// ======================================================
// INICIALIZACIÓN DEL GEOCACHE
// ======================================================

createCacheOverlay();


// ======================================================
// INICIAR PARTIDA
// ======================================================

async function startGame() {
    if (running) return;

    await enterArcadeMode();

    playerX = 0;
    speed = 0;
    distance = 0;
    score = 0;

    roadPhase = 0;
    curve = 0;
    curveTarget = 0;
    curveTimer = 0;

    spawnTimer = 0;
    traffic = [];

    nextCacheDistance = 2500;

    keys.left = false;
    keys.right = false;

    cacheModalOpen = false;

    if (cacheOverlay) {
        cacheOverlay.style.display = 'none';
    }

    if (crashOverlay) {
        crashOverlay.style.display = 'none';
    }

    running = true;
    countdownActive = true;

    updateRotatePrompt();

    await playStartCountdown();
}


// ======================================================
// FINALIZAR PARTIDA
// ======================================================

function endGame() {
    if (!running) return;

    running = false;
    speed = 0;

    if (finalScore) {
        finalScore.textContent = Math.floor(score);
    }

    if (finalDistance) {
        finalDistance.textContent = Math.floor(distance);
    }

    if (crashOverlay) {
        crashOverlay.style.display = 'flex';
    }

    updateRotatePrompt();
}


// ======================================================
// BOTONES DE INICIO Y REINICIO
// ======================================================

if (startButton) {
    startButton.addEventListener('click', startGame);
}

if (restartButton) {
    restartButton.addEventListener('click', startGame);
}


// ======================================================
// CONTROLES DE TECLADO
// ======================================================

document.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();

    if (key === 'arrowleft' || key === 'a') {
        keys.left = true;
        event.preventDefault();
    }

    if (key === 'arrowright' || key === 'd') {
        keys.right = true;
        event.preventDefault();
    }
});

document.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();

    if (key === 'arrowleft' || key === 'a') {
        keys.left = false;
    }

    if (key === 'arrowright' || key === 'd') {
        keys.right = false;
    }
});


// ======================================================
// CONTROLES TÁCTILES
// ======================================================

function bindTouch(id, direction) {
    const element = document.getElementById(id);

    if (!element) return;

    const press = (event) => {
        event.preventDefault();
        keys[direction] = true;
    };

    const release = (event) => {
        event.preventDefault();
        keys[direction] = false;
    };

    element.addEventListener('touchstart', press, { passive: false });
    element.addEventListener('touchend', release, { passive: false });
    element.addEventListener('touchcancel', release, { passive: false });

    element.addEventListener('mousedown', press);
    element.addEventListener('mouseup', release);
    element.addEventListener('mouseleave', release);
}

bindTouch('left-button', 'left');
bindTouch('right-button', 'right');


// ======================================================
// ARRANCAR EL JUEGO
// ======================================================

requestAnimationFrame(loop);

})();
