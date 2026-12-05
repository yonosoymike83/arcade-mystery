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
  // GEOCACHING: MONEDAS Y COORDENADAS
  // =====================================

  const CACHE_COORDINATES = 'COORDENADAS PENDIENTES';
  const CACHE_INTERVAL = 2500; // Una moneda cada 2,5 km
  let nextCacheDistance = CACHE_INTERVAL;
  let cacheModalOpen = false;
  let cacheOverlay = null;

  function createCacheOverlay() {
    if (cacheOverlay) return;

    const parent = gameShell || document.body;
    if (gameShell) gameShell.style.position = 'relative';

    cacheOverlay = document.createElement('div');
    cacheOverlay.id = 'cache-overlay';
    Object.assign(cacheOverlay.style, {
      // Fijo respecto a la ventana: evita que el modal se recorte
      // cuando el juego se muestra en horizontal en un móvil.
      position: 'fixed',
      inset: '0',
      zIndex: '20000',
      display: 'none',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 'max(10px, env(safe-area-inset-top)) 10px max(10px, env(safe-area-inset-bottom))',
      background: 'rgba(0,0,0,.82)',
      fontFamily: 'Arial, Helvetica, sans-serif',
      textAlign: 'center',
      boxSizing: 'border-box',
      overflowY: 'auto',
      overscrollBehavior: 'contain'
    });

    const panel = document.createElement('div');
    Object.assign(panel.style, {
      width: 'min(560px, 100%)',
      maxHeight: 'calc(100dvh - 20px)',
      overflowY: 'auto',
      boxSizing: 'border-box',
      padding: 'clamp(14px, 3.2vw, 28px) clamp(12px, 3vw, 22px)',
      border: '2px solid #ffd84a',
      borderRadius: '10px',
      background: 'linear-gradient(160deg,#17233a,#080d18)',
      color: '#fff',
      boxShadow: '0 0 30px rgba(255,216,74,.28)',
      WebkitOverflowScrolling: 'touch'
    });

    const title = document.createElement('div');
    title.textContent = '¡MONEDA GEOCACHING!';
    Object.assign(title.style, {
      color: '#ffd84a',
      fontSize: 'clamp(18px, 4.2vw, 28px)',
      lineHeight: '1.08',
      fontWeight: '900',
      marginBottom: 'clamp(8px, 2vh, 14px)'
    });

    const message = document.createElement('p');
    message.textContent = 'Has encontrado una moneda especial. Aquí tienes las coordenadas del siguiente punto:';
    Object.assign(message.style, {
      fontSize: 'clamp(12px, 2.2vw, 15px)',
      lineHeight: '1.35',
      color: '#e5eaf2',
      margin: '0 0 clamp(8px, 1.8vh, 16px)'
    });

    const coordinates = document.createElement('div');
    coordinates.id = 'cache-coordinates';
    coordinates.textContent = CACHE_COORDINATES;
    Object.assign(coordinates.style, {
      padding: 'clamp(9px, 1.8vh, 13px) 10px',
      marginBottom: 'clamp(10px, 2vh, 18px)',
      borderRadius: '6px',
      background: '#050914',
      color: '#ffe28a',
      fontSize: 'clamp(14px,3.2vw,20px)',
      fontWeight: 'bold',
      letterSpacing: '.04em',
      overflowWrap: 'anywhere'
    });

    const buttons = document.createElement('div');
    Object.assign(buttons.style, {
      display: 'flex',
      gap: '8px',
      justifyContent: 'center',
      flexWrap: 'wrap',
      width: '100%'
    });

    const copyButton = document.createElement('button');
    copyButton.textContent = 'COPIAR COORDENADAS';
    Object.assign(copyButton.style, {
      padding: 'clamp(10px, 1.8vh, 13px) 12px',
      minHeight: '42px',
      maxWidth: '100%',
      border: '0',
      borderRadius: '6px',
      background: '#ffd84a',
      color: '#17120a',
      fontSize: 'clamp(11px, 2.2vw, 15px)',
      fontWeight: '900',
      cursor: 'pointer',
      touchAction: 'manipulation'
    });
    copyButton.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(CACHE_COORDINATES);
        copyButton.textContent = '¡COPIADAS!';
      } catch (error) {
        copyButton.textContent = 'NO SE PUDO COPIAR';
      }
    });

    const continueButton = document.createElement('button');
    continueButton.textContent = 'CONTINUAR';
    Object.assign(continueButton.style, {
      padding: 'clamp(10px, 1.8vh, 13px) 16px',
      minHeight: '42px',
      maxWidth: '100%',
      border: '2px solid #91a4c5',
      borderRadius: '6px',
      background: 'transparent',
      color: '#fff',
      fontSize: 'clamp(11px, 2.2vw, 15px)',
      fontWeight: '900',
      cursor: 'pointer',
      touchAction: 'manipulation'
    });
    continueButton.addEventListener('click', () => {
      cacheOverlay.style.display = 'none';
      cacheModalOpen = false;
      copyButton.textContent = 'COPIAR COORDENADAS';
    });

    buttons.append(copyButton, continueButton);
    panel.append(title, message, coordinates, buttons);
    cacheOverlay.appendChild(panel);
    parent.appendChild(cacheOverlay);
  }

  function collectCache() {
    createCacheOverlay();
    const coordinates = document.getElementById('cache-coordinates');
    if (coordinates) coordinates.textContent = CACHE_COORDINATES;
    cacheOverlay.style.display = 'flex';
    cacheModalOpen = true;
  }

  // Cuenta atrás de salida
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
      fontFamily: 'Arial, Helvetica, sans-serif',
      textAlign: 'center'
    });

    countdownText = document.createElement('div');
    Object.assign(countdownText.style, {
      color: '#fff4c2',
      fontSize: 'clamp(76px, 22vw, 190px)',
      lineHeight: '1',
      fontWeight: '900',
      letterSpacing: '0.04em',
      fontStyle: 'italic',
      textShadow: '0 5px 0 #9d2929, 0 9px 24px rgba(0,0,0,.9)',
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
      countdownText.style.fontSize = number === 'DRIVE!'
        ? 'clamp(58px, 16vw, 140px)'
        : 'clamp(76px, 22vw, 190px)';
      countdownText.animate(
        [
          { transform: 'scale(1.35)', opacity: 0.35 },
          { transform: 'scale(1)', opacity: 1 }
        ],
        { duration: 260, easing: 'ease-out' }
      );
      await wait(number === 'DRIVE!' ? 650 : 850);
    }

    countdownLayer.style.display = 'none';
    countdownActive = false;
    speed = 0;
  }

  // Pantalla completa y orientación horizontal
  function isMobileDevice() {
    return window.matchMedia('(max-width: 900px), (pointer: coarse)').matches;
  }

  function isPortrait() {
    return window.matchMedia('(orientation: portrait)').matches;
  }

  async function enterArcadeMode() {
    if (!isMobileDevice()) return;

    try {
      // Usamos gameShell para incluir también los controles táctiles.
      if (!document.fullscreenElement && gameShell && gameShell.requestFullscreen) {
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

    // Mantener proporción del sprite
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

    // Desplazamiento hacia el jugador
    const treeScroll = (roadPhase * 0.25) % treeSpacing;

    for (
      let i = treeScroll;
      i < roadSegments;
      i += treeSpacing
    ) {
      const depth = i / roadSegments;

      if (depth < 0.04) continue;

      const p = roadPoint(depth);

      // Escala según la perspectiva
      const scale = Math.pow(depth, 1.15);

      // Tamaño de las palmeras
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
  // TRÁFICO CON SPRITES
  // =====================================

  function drawCacheCoin(cache) {
    const p = roadPoint(cache.z);
    const laneX = p.left + (p.right - p.left) * ((cache.lane + 0.5) / 3);
    const scale = Math.pow(cache.z, 1.2);
    const radius = Math.max(5, W * 0.035 * scale);
    const y = p.y - radius * 0.9;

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
    ctx.font = `900 ${Math.max(6, radius * 0.8)}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GC', laneX, y);
    ctx.restore();
  }

  function drawTraffic() {
    // Dibujar primero los coches lejanos
    traffic.sort((a, b) => a.z - b.z);

    const playerSize = getPlayerSize();

    for (const car of traffic) {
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

      // Sombra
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

    // Una moneda especial por cada hito de distancia.
    if (distance >= nextCacheDistance) {
      traffic.push({
        z: 0.08,
        lane: 1,
        speed: 0.8,
        isCache: true
      });
      nextCacheDistance += CACHE_INTERVAL;
    }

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

      // Posición normalizada de los carriles
      const trafficPosition =
        (car.lane - 1) * (2 / 3);

      const playerPosition =
        playerX * 0.78;

      // Colisión con coches o recogida de moneda.
      if (
        car.z > 0.84 &&
        car.z < 1.02 &&
        Math.abs(trafficPosition - playerPosition) < 0.43
      ) {
        if (car.isCache) {
          traffic = traffic.filter(item => item !== car);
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
    nextCacheDistance = CACHE_INTERVAL;
    cacheModalOpen = false;
    createCacheOverlay();
    if (cacheOverlay) cacheOverlay.style.display = 'none';
    keys.left = false;
    keys.right = false;

    overlay.classList.add('hidden');
    crashOverlay.classList.add('hidden');

    // El juego queda pausado mientras aparece la cuenta atrás.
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
