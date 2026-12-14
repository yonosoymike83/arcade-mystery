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

  const startButton =
    document.getElementById('start-button') ||
    document.getElementById('start-btn') ||
    overlay?.querySelector('button');

  const restartButton =
    document.getElementById('restart-button') ||
    document.getElementById('restart-btn') ||
    crashOverlay?.querySelector('button');

  const finalScore = document.getElementById('final-score');
  const finalDistance = document.getElementById('final-distance');

  // =====================================
  // RANKING · SUPABASE
  // =====================================

  const rankingOverlay = document.getElementById('ranking-overlay');
  const rankingButton = document.getElementById('ranking-button');
  const closeRankingButton = document.getElementById('close-ranking');
  const rankingList = document.getElementById('ranking-list');
  const nicknameInput = document.getElementById('ranking-nickname');
  const saveRankingButton = document.getElementById('save-ranking-score');
  const rankingStatus = document.getElementById('ranking-status');

  const RANKING_EVENT = 'mystery-road';
  let finalScoreValue = 0;
  let finalDistanceValue = 0;
  let rankingScoreSaved = false;

  // Cambia esta línea cuando tengas las coordenadas definitivas.
  const CACHE_COORDINATES = '41° 39.711 N, 002° 42.698 E';
  
  let cacheOverlay = null;
  let cacheCopyButton = null;
  let cacheModalOpen = false;

  // =====================================
  // SONIDO
  // =====================================

  const sounds = {
    ignition: new Audio('sounds/ignition.mp3'),
    countdown: new Audio('sounds/321.mp3'),
    radio: new Audio('sounds/radio.mp3'),
    brake: new Audio('sounds/brake.mp3'),
    crash: new Audio('sounds/crash.mp3')
  };

  sounds.radio.loop = true;
  sounds.radio.volume = 0.42;
  sounds.ignition.volume = 0.75;
  sounds.countdown.volume = 0.8;
  sounds.brake.volume = 0.8;
  sounds.crash.volume = 0.9;

  function playSound(name, restart = true) {
    const sound = sounds[name];
    if (!sound) return;

    if (restart) {
      sound.pause();
      sound.currentTime = 0;
    }

    const playback = sound.play();
    if (playback && typeof playback.catch === 'function') {
      playback.catch(() => {});
    }
  }

  function stopSound(name) {
    const sound = sounds[name];
    if (!sound) return;
    sound.pause();
    sound.currentTime = 0;
  }

  function startRadio() {
    if (sounds.radio.paused) playSound('radio', false);
  }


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
      #game-shell,
      #game-shell *,
      #cache-overlay,
      #cache-overlay *,
      #overlay,
      #overlay *,
      #crash-overlay,
      #crash-overlay *,
      #rotate-overlay,
      #rotate-overlay *,
      #start-countdown,
      #start-countdown * {
        font-family: 'Press Start 2P', monospace !important;
      }

      #cache-overlay .eyebrow {
        font-size: clamp(7px, 1.5vw, 9px) !important;
        line-height: 1.8 !important;
        letter-spacing: 1px !important;
        color: #ffe66d !important;
        margin-bottom: 8px !important;
      }
      #cache-overlay h2 {
        font-family: 'Press Start 2P', monospace !important;
        font-size: clamp(13px, 3vw, 21px) !important;
        line-height: 1.5 !important;
        color: #ffffff !important;
        text-shadow: 3px 3px #e83f88 !important;
        margin: 0 0 8px !important;
      }
      #cache-overlay .subtitle {
        font-size: clamp(7px, 1.5vw, 9px) !important;
        line-height: 1.7 !important;
        color: #d8e6f5 !important;
        margin: 0 0 10px !important;
      }
      #cache-overlay #cache-coordinate {
        font-family: 'Press Start 2P', monospace !important;
        font-size: clamp(7px, 1.55vw, 10px) !important;
        line-height: 1.7 !important;
      }
      #cache-overlay button {
        font-family: 'Press Start 2P', monospace !important;
        font-size: clamp(6px, 1.35vw, 9px) !important;
        line-height: 1.7 !important;
        width: 100% !important;
        min-height: 40px !important;
        padding: 9px 10px !important;
        white-space: normal !important;
      }
      #cache-overlay .woodcoin-mark {
        font-family: 'Press Start 2P', monospace;
        font-size: clamp(18px, 4vw, 28px);
        letter-spacing: 1px;
      }
      #cache-overlay .woodcoin-caption {
        font-family: 'Press Start 2P', monospace;
        font-size: clamp(5px, 1vw, 7px);
        letter-spacing: 1px;
      }
      @media (max-height: 620px) {
        #cache-overlay .cache-panel { padding: 10px 14px !important; }
        #cache-overlay .woodcoin-large {
          width: 82px !important; height: 82px !important; margin-bottom: 8px !important;
        }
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
    playSound('countdown');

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
    if (running) startRadio();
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
  let wasOffRoad = false;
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

    // Woodcoin de madera: canto oscuro, veta natural y grabado quemado.
    ctx.shadowColor = '#1b1008';
    ctx.shadowBlur = 10 * scale + 3;
    ctx.shadowOffsetY = Math.max(1, radius * 0.12);

    const wood = ctx.createRadialGradient(
      laneX - radius * 0.32, y - radius * 0.38, radius * 0.08,
      laneX, y, radius * 1.08
    );
    wood.addColorStop(0, '#e5bd7b');
    wood.addColorStop(0.55, '#bd8548');
    wood.addColorStop(1, '#704323');

    ctx.fillStyle = wood;
    ctx.beginPath();
    ctx.arc(laneX, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = '#4b2b18';
    ctx.lineWidth = Math.max(1, radius * 0.15);
    ctx.stroke();

    // Anillos concéntricos grabados en la madera.
    ctx.strokeStyle = 'rgba(77, 42, 20, 0.82)';
    ctx.lineWidth = Math.max(0.7, radius * 0.045);
    ctx.beginPath();
    ctx.arc(laneX, y, radius * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(244, 207, 145, 0.65)';
    ctx.beginPath();
    ctx.arc(laneX, y, radius * 0.73, 0, Math.PI * 2);
    ctx.stroke();

    // Vetas curvas, recortadas dentro del círculo.
    ctx.save();
    ctx.beginPath();
    ctx.arc(laneX, y, radius * 0.68, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(75, 39, 19, 0.32)';
    ctx.lineWidth = Math.max(0.6, radius * 0.035);
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(
        laneX + i * radius * 0.12,
        y + i * radius * 0.08,
        radius * (0.38 + Math.abs(i) * 0.08),
        radius * (0.13 + Math.abs(i) * 0.025),
        -0.35,
        0.15,
        Math.PI * 1.8
      );
      ctx.stroke();
    }
    ctx.restore();

    // Sello central estilo woodcoin de geocaching.
    ctx.fillStyle = '#4a2917';
    ctx.font = `bold ${Math.max(5, radius * 0.52)}px 'Press Start 2P', monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GC', laneX, y);

    if (radius > 15) {
      ctx.font = `bold ${Math.max(3, radius * 0.105)}px monospace`;
      ctx.fillText('GEOCACHING', laneX, y + radius * 0.48);
    }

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
    const offRoad = Math.abs(playerX) > 0.92;

    if (offRoad) {
      if (!wasOffRoad) playSound('brake');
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

    wasOffRoad = offRoad;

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
        lane: Math.floor(Math.random() * 3),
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
          playSound('crash');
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
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      boxSizing: 'border-box',
      zIndex: '999999',
      display: 'none',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '8px',
      background: '#071020b8',
      overflowY: 'auto',
      fontFamily: "'Press Start 2P', monospace"
    });

    const panel = document.createElement('div');
    panel.className = 'cache-panel';

    Object.assign(panel.style, {
      boxSizing: 'border-box',
      width: 'min(440px, 94%)',
      maxHeight: 'calc(100% - 12px)',
      overflowY: 'auto',
      padding: 'clamp(10px, 2vh, 18px)',
      background: 'linear-gradient(180deg, #172746f2, #10182df5)',
      border: '2px solid #35e7f2',
      boxShadow: '8px 8px 0 #071020',
      color: '#ffffff',
      textAlign: 'center'
    });

    const eyebrow = document.createElement('div');
    eyebrow.className = 'eyebrow';
    eyebrow.textContent = 'MYSTERY ROAD · BONUS';

    Object.assign(eyebrow.style, {
      color: '#ffe66d',
      fontSize: '9px',
      lineHeight: '1.8',
      marginBottom: '8px'
    });

    const title = document.createElement('h2');
    title.textContent = 'GEOCACHE FOUND!';

    Object.assign(title.style, {
      color: '#ffffff',
      fontFamily: "'Press Start 2P', monospace",
      fontSize: 'clamp(13px, 2.8vw, 22px)',
      lineHeight: '1.65',
      margin: '0 0 8px'
    });

    const subtitle = document.createElement('p');
    subtitle.className = 'subtitle';
    subtitle.textContent = 'HAS ENCONTRADO UNA MONEDA SECRETA';

    Object.assign(subtitle.style, {
      color: '#d8e6f5',
      fontSize: '9px',
      lineHeight: '1.8',
      margin: '0 0 20px'
    });

    const coin = document.createElement('div');
    coin.className = 'woodcoin-large';
    coin.innerHTML = '<span class="woodcoin-mark">GC</span><span class="woodcoin-caption">GEOCACHING</span>';

    Object.assign(coin.style, {
      width: 'clamp(88px, 16vw, 112px)',
      height: 'clamp(88px, 16vw, 112px)',
      flex: '0 0 auto',
      margin: '0 auto 10px',
      borderRadius: '50%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '5px',
      background: `radial-gradient(circle at 32% 25%, #e8c58e 0%, #c18b51 48%, #87532d 78%, #59351f 100%), repeating-radial-gradient(ellipse at 40% 45%, transparent 0 7px, rgba(72,39,20,.20) 8px 9px)`,
      border: '7px solid #5b351f',
      outline: '2px solid #d5a66c',
      boxShadow: 'inset 0 0 0 3px rgba(245,211,157,.55), inset 0 0 18px rgba(55,28,12,.55), 0 8px 16px rgba(0,0,0,.55)',
      color: '#4b2b19',
      textShadow: '1px 2px 1px rgba(239,207,158,.55), -1px -1px 1px rgba(50,25,12,.35)',
      position: 'relative',
      overflow: 'hidden'
    });

    const coordinateLabel = document.createElement('div');
    coordinateLabel.textContent = 'COORDENADAS';

    Object.assign(coordinateLabel.style, {
      color: '#ffe66d',
      fontSize: '9px',
      marginBottom: '7px'
    });

    const coordinates = document.createElement('div');
    coordinates.id = 'cache-coordinate';
    coordinates.textContent = CACHE_COORDINATES;

    Object.assign(coordinates.style, {
      padding: '10px 8px',
      marginBottom: '10px',
      background: 'linear-gradient(180deg, #fff0a8, #ffe66d)',
      border: '2px solid #ffffff',
      boxShadow: '4px 4px 0 #c54c75',
      color: '#10182d',
      fontFamily: "'Press Start 2P', monospace",
      fontSize: 'clamp(8px, 1.7vw, 12px)',
      lineHeight: '1.8',
      textShadow: '1px 1px 0 rgba(244,218,177,.55)',
      overflowWrap: 'anywhere'
    });

    const buttons = document.createElement('div');

    Object.assign(buttons.style, {
      display: 'flex',
      flexDirection: 'column',
      width: '100%',
      gap: '8px'
    });

    cacheCopyButton = document.createElement('button');
    cacheCopyButton.textContent = 'COPIAR COORDENADAS';

    Object.assign(cacheCopyButton.style, {
      padding: '9px 10px',
      border: '0',
      background: '#ffe66d',
      boxShadow: '4px 4px 0 #c54c75',
      color: '#071020',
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
    continueButton.textContent = 'SEGUIR CONDUCIENDO';

    Object.assign(continueButton.style, {
      padding: '9px 10px',
      border: '0',
      background: '#35e7f2',
      boxShadow: '4px 4px 0 #2456a5',
      color: '#071020',
      cursor: 'pointer',
      fontFamily: "'Press Start 2P', monospace",
      fontSize: '9px'
    });

    continueButton.addEventListener('click', () => {
      cacheOverlay.style.display = 'none';
      cacheModalOpen = false;
      cacheCopyButton.textContent = 'COPIAR COORDENADAS';

      // Reanudar la radio al cerrar la ventana de la WoodCoin.
      // El clic del usuario también permite al navegador reanudar el audio.
      if (running && !countdownActive) {
        startRadio();
      }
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

    // La moneda debe ser descendiente del elemento en pantalla completa.
    // Los navegadores ocultan cualquier overlay que quede fuera de ese elemento.
    if (gameShell) {
      gameShell.style.position = 'relative';
      gameShell.appendChild(cacheOverlay);
    } else {
      document.body.appendChild(cacheOverlay);
    }
  }

  function collectCache() {
    if (!cacheOverlay) {
      createCacheOverlay();
    }

    // Si el juego está en fullscreen, el overlay debe permanecer dentro de gameShell.
    if (gameShell && cacheOverlay.parentElement !== gameShell) {
      gameShell.appendChild(cacheOverlay);
    }

    cacheModalOpen = true;
    stopSound('radio');
    cacheOverlay.classList.remove('hidden');
    cacheOverlay.style.setProperty('display', 'flex', 'important');
    cacheOverlay.style.setProperty('visibility', 'visible', 'important');
    cacheOverlay.style.setProperty('opacity', '1', 'important');
    cacheOverlay.style.setProperty('z-index', '999999', 'important');
  }
  // ======================================================
// BUCLE PRINCIPAL
// ======================================================

function loop(timestamp) {
    const dt = Math.min(timestamp - lastTime || 0, 50);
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

    stopSound('radio');
    stopSound('crash');
    stopSound('brake');
    playSound('ignition');
    wasOffRoad = false;

    await enterArcadeMode();

    if (overlay) {
      overlay.style.display = 'none';
      overlay.classList.add('hidden');
    }

    playerX = 0;
    wasOffRoad = false;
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

    rankingScoreSaved = false;
    if (nicknameInput) { nicknameInput.disabled = false; nicknameInput.value = ''; }
    if (rankingOverlay) rankingOverlay.classList.add('hidden');
    if (rankingStatus) rankingStatus.textContent = '';
    if (saveRankingButton) {
      saveRankingButton.disabled = false;
      saveRankingButton.textContent = 'GUARDAR PUNTUACIÓN';
    }

    keys.left = false;
    keys.right = false;

    cacheModalOpen = false;

    if (cacheOverlay) {
      cacheOverlay.classList.add('hidden');
      cacheOverlay.style.setProperty('display', 'none', 'important');
    }

    if (crashOverlay) {
      crashOverlay.classList.add('hidden');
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
    stopSound('radio');

    finalScoreValue = Math.max(0, Math.floor(score));
    finalDistanceValue = Math.max(0, Math.floor(distance));

    if (finalScore) {
      finalScore.textContent = Math.floor(score);
    }

    if (finalDistance) {
      finalDistance.textContent = Math.floor(distance);
    }

    if (finalStats && !finalScore && !finalDistance) {
      finalStats.textContent =
        `SCORE: ${Math.floor(score)}   DISTANCE: ${Math.floor(distance)} M`;
    }

    if (crashOverlay) {
      // Quitar hidden aunque la hoja CSS use display:none !important.
      crashOverlay.classList.remove('hidden');
      crashOverlay.style.display = 'flex';
    }

    updateRotatePrompt();
}


// ======================================================
// RANKING · SUPABASE
// ======================================================

function getRankingSupabase() {
    const client = window.OlympiaSupabase;
    return client && typeof client.from === 'function' ? client : null;
}

function openRanking() {
    if (!rankingOverlay) return;
    rankingOverlay.classList.remove('hidden');
    rankingOverlay.style.display = 'grid';
    if (rankingStatus) rankingStatus.textContent = '';
    loadRanking();
    if (!rankingScoreSaved && nicknameInput) {
      setTimeout(() => nicknameInput.focus(), 80);
    }
}

function closeRanking() {
    if (!rankingOverlay) return;
    rankingOverlay.classList.add('hidden');
    rankingOverlay.style.display = 'none';
}

async function loadRanking() {
    if (!rankingList) return;

    const supabase = getRankingSupabase();
    if (!supabase) {
      rankingList.textContent = 'RANKING NO DISPONIBLE';
      return;
    }

    rankingList.textContent = 'CARGANDO...';

    const { data, error } = await supabase
      .from('scores')
      .select('nickname,score,time_ms,created_at')
      .eq('event', RANKING_EVENT)
      .order('score', { ascending: false })
      .order('time_ms', { ascending: false })
      .order('created_at', { ascending: true })
      .limit(10);

    if (error) {
      console.error('Error cargando ranking:', error);
      rankingList.textContent = 'RANKING NO DISPONIBLE';
      return;
    }

    rankingList.replaceChildren();
    if (!data || data.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'ranking-empty';
      empty.textContent = 'AÚN NO HAY PUNTUACIONES';
      rankingList.appendChild(empty);
      return;
    }

    data.forEach((entry, index) => {
      const row = document.createElement('div');
      row.className = 'ranking-row';

      const rank = document.createElement('span');
      rank.className = 'ranking-rank';
      rank.textContent = String(index + 1).padStart(2, '0');

      const name = document.createElement('span');
      name.className = 'ranking-name';
      name.textContent = String(entry.nickname || '---').slice(0, 12);

      const points = document.createElement('span');
      points.className = 'ranking-score';
      points.textContent = String(Number(entry.score) || 0).padStart(6, '0');

      const travelled = document.createElement('span');
      travelled.className = 'ranking-distance';
      travelled.textContent = `${Math.max(0, Number(entry.time_ms) || 0)} M`;

      row.append(rank, name, points, travelled);
      rankingList.appendChild(row);
    });
}

async function saveRankingScore() {
    if (rankingScoreSaved) return;

    const supabase = getRankingSupabase();
    if (!supabase) {
      if (rankingStatus) rankingStatus.textContent = 'SUPABASE NO DISPONIBLE';
      return;
    }

    const nickname = nicknameInput ? nicknameInput.value.trim().toUpperCase().slice(0, 12) : '';
    if (!nickname) {
      if (rankingStatus) rankingStatus.textContent = 'INTRODUCE UN NICKNAME';
      if (nicknameInput) nicknameInput.focus();
      return;
    }

    if (saveRankingButton) {
      saveRankingButton.disabled = true;
      saveRankingButton.textContent = 'GUARDANDO...';
    }
    if (rankingStatus) rankingStatus.textContent = '';

    const { error } = await supabase
      .from('scores')
      .insert({
        nickname,
        score: Math.round(finalScoreValue),
        // La tabla compartida de Olympia utiliza time_ms; en Mystery Road
        // guardamos aquí la distancia en metros para reutilizar el esquema.
        time_ms: Math.round(finalDistanceValue),
        event: RANKING_EVENT
      });

    if (error) {
      console.error('Error guardando puntuación:', error);
      if (rankingStatus) rankingStatus.textContent = 'NO SE HA PODIDO GUARDAR';
      if (saveRankingButton) {
        saveRankingButton.disabled = false;
        saveRankingButton.textContent = 'REINTENTAR GUARDADO';
      }
      return;
    }

    rankingScoreSaved = true;
    if (rankingStatus) rankingStatus.textContent = '¡PUNTUACIÓN GUARDADA!';
    if (saveRankingButton) saveRankingButton.textContent = '¡GUARDADO!';
    if (nicknameInput) nicknameInput.disabled = true;
    await loadRanking();
}

if (rankingButton) rankingButton.addEventListener('click', openRanking);
if (closeRankingButton) closeRankingButton.addEventListener('click', closeRanking);
if (saveRankingButton) saveRankingButton.addEventListener('click', saveRankingScore);
if (nicknameInput) {
    nicknameInput.addEventListener('input', () => {
      nicknameInput.value = nicknameInput.value.slice(0, 12).toUpperCase();
    });
    nicknameInput.addEventListener('keydown', event => {
      if (event.key === 'Enter') saveRankingScore();
    });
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
