(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const startScreen = document.getElementById("start-screen");
  const portraitScreen = document.getElementById("portrait-screen");
  const endScreen = document.getElementById("end-screen");
  const touchControls = document.getElementById("touch-controls");
  const endTitle = document.getElementById("end-title");
  const endMessage = document.getElementById("end-message");
  const coordinatesBox = document.getElementById("coordinates");
  const coordinateValue = document.getElementById("coordinate-value");

  // Sustituye este texto por las coordenadas reales cuando prepares el Mystery.
  const MYSTERY_COORDINATES = "PENDIENTES DE CONFIGURAR";

  const W = 960, H = 540, FLOOR = 482;
  let scale = 1, offsetX = 0, offsetY = 0;
  let running = false, ended = false, lastTime = 0;
  let player, balls, harpoons, particles, keys = {};
  let score = 0, remaining = 0;
  let audioCtx = null;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ww = window.innerWidth, wh = window.innerHeight;
    canvas.width = Math.round(ww * dpr);
    canvas.height = Math.round(wh * dpr);
    const aspect = W / H, viewAspect = ww / wh;
    if (viewAspect > aspect) {
      scale = wh / H; offsetX = (ww - W * scale) / 2; offsetY = 0;
    } else {
      scale = ww / W; offsetX = 0; offsetY = (wh - H * scale) / 2;
    }
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * offsetY);
  }
  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", () => setTimeout(resize, 180));
  resize();

  function sound(freq = 440, duration = .07, type = "square", volume = .035) {
    try {
      audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.type = type; osc.frequency.value = freq;
      gain.gain.setValueAtTime(volume, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audioCtx.currentTime + duration);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(); osc.stop(audioCtx.currentTime + duration);
    } catch (_) {}
  }

  function makePlayer() {
    return { x: W / 2, y: FLOOR - 27, w: 28, h: 42, speed: 390, cooldown: 0 };
  }
  function makeBall(x, y, radius, vx, vy) {
    return { x, y, r: radius, vx, vy, alive: true };
  }
  function resetGame() {
    player = makePlayer();
    balls = [makeBall(W / 2, 150, 43, 125, 0)];
    harpoons = []; particles = []; score = 0; remaining = 1;
    running = true; ended = false; lastTime = performance.now();
    startScreen.classList.add("hidden");
    endScreen.classList.add("hidden");
    touchControls.classList.remove("hidden");
    requestAnimationFrame(loop);
  }

  async function enterGame() {
    if (screenIsPortrait()) {
      portraitScreen.classList.remove("hidden");
      return;
    }
    portraitScreen.classList.add("hidden");
    const shell = document.getElementById("game-shell");
    try {
      if (!document.fullscreenElement && shell.requestFullscreen) await shell.requestFullscreen();
    } catch (_) {}
    try {
      if (screen.orientation && screen.orientation.lock) await screen.orientation.lock("landscape");
    } catch (_) {}
    resetGame();
  }
  function screenIsPortrait() { return window.innerHeight > window.innerWidth; }

  function finish(won) {
    if (ended) return;
    ended = true; running = false;
    touchControls.classList.add("hidden");
    if (won) {
      sound(880, .22, "triangle", .05);
      endTitle.textContent = "¡RETO COMPLETADO!";
      endMessage.textContent = "Has eliminado todas las bolas. Buen trabajo.";
      coordinatesBox.classList.remove("hidden");
      coordinateValue.textContent = MYSTERY_COORDINATES;
      document.getElementById("end-eyebrow").textContent = "MYSTERY DESBLOQUEADO";
    } else {
      sound(110, .35, "sawtooth", .05);
      endTitle.textContent = "¡TE HAN ALCANZADO!";
      endMessage.textContent = "Una sola oportunidad. Vuelve a intentarlo.";
      coordinatesBox.classList.add("hidden");
      document.getElementById("end-eyebrow").textContent = "FIN DE PARTIDA";
    }
    endScreen.classList.remove("hidden");
  }

  function shoot() {
    if (!running || player.cooldown > 0) return;
    // Un arpón activo cada vez, como en el Pang clásico.
    if (harpoons.length) return;
    harpoons.push({ x: player.x, y: player.y - 20, top: player.y - 20, speed: 760 });
    player.cooldown = .16;
    sound(620, .06, "square", .025);
  }

  function splitBall(ball) {
    score += ball.r >= 40 ? 20 : ball.r >= 25 ? 50 : 100;
    const nextR = ball.r >= 40 ? 27 : ball.r >= 25 ? 16 : 0;
    for (let i = 0; i < 7; i++) {
      const a = Math.random() * Math.PI * 2;
      particles.push({ x: ball.x, y: ball.y, vx: Math.cos(a) * (45 + Math.random()*130),
        vy: Math.sin(a) * (45 + Math.random()*130), life: .38 + Math.random()*.25, max: .63 });
    }
    sound(ball.r >= 40 ? 260 : 390, .08, "triangle", .035);
    if (nextR > 0) {
      balls.push(makeBall(ball.x - 8, ball.y - 4, nextR, -155, -210));
      balls.push(makeBall(ball.x + 8, ball.y - 4, nextR, 155, -210));
    }
    ball.alive = false;
  }

  function update(dt) {
    const left = keys.ArrowLeft || keys.KeyA || touch.left;
    const right = keys.ArrowRight || keys.KeyD || touch.right;
    if (left) player.x -= player.speed * dt;
    if (right) player.x += player.speed * dt;
    player.x = Math.max(24, Math.min(W - 24, player.x));
    player.cooldown = Math.max(0, player.cooldown - dt);

    for (const b of balls) {
      b.vy += 560 * dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x - b.r < 12) { b.x = 12 + b.r; b.vx = Math.abs(b.vx); }
      if (b.x + b.r > W - 12) { b.x = W - 12 - b.r; b.vx = -Math.abs(b.vx); }
      if (b.y + b.r > FLOOR) { b.y = FLOOR - b.r; b.vy = -Math.max(190, Math.abs(b.vy) * .83); }
      if (b.y - b.r < 48) { b.y = 48 + b.r; b.vy = Math.abs(b.vy); }

      const closestX = Math.max(player.x - player.w/2, Math.min(b.x, player.x + player.w/2));
      const closestY = Math.max(player.y - player.h/2, Math.min(b.y, player.y + player.h/2));
      const dx = b.x - closestX, dy = b.y - closestY;
      if (dx*dx + dy*dy < b.r*b.r) { finish(false); return; }
    }

    for (const h of harpoons) {
      h.y -= h.speed * dt;
      for (const b of balls) {
        if (b.alive && Math.abs(b.x - h.x) < b.r + 5 && h.y < b.y + b.r && h.y > b.y - b.r) {
          splitBall(b); h.hit = true; break;
        }
      }
      if (h.y < 48) h.hit = true;
    }
    harpoons = harpoons.filter(h => !h.hit);
    balls = balls.filter(b => b.alive);
    if (balls.length === 0) { finish(true); return; }

    for (const p of particles) { p.x += p.vx*dt; p.y += p.vy*dt; p.life -= dt; }
    particles = particles.filter(p => p.life > 0);
    remaining = balls.length;
  }

  function pixelRect(x,y,w,h,c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x),Math.round(y),w,h); }

  function drawBackground() {
    const sky = ctx.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,"#10251b"); sky.addColorStop(.58,"#1b3c29"); sky.addColorStop(1,"#0a1710");
    ctx.fillStyle = sky; ctx.fillRect(0,0,W,H);
    // Luna / luz entre las copas.
    ctx.fillStyle = "#b5b879"; ctx.globalAlpha = .12; ctx.beginPath(); ctx.arc(760,125,72,0,Math.PI*2); ctx.fill(); ctx.globalAlpha=1;
    // Siluetas de montañas y copas.
    for (let i=0;i<18;i++) {
      const x=i*58-15, h=90+(i*37%85);
      pixelRect(x, 185-h, 78, h+185, i%2 ? "#183624" : "#142f21");
      pixelRect(x+12, 180-h, 22, 30, "#24462c");
      pixelRect(x+40, 205-h, 25, 28, "#24462c");
    }
    // Templo antiguo al fondo.
    pixelRect(350,190,260,175,"#253d2b");
    pixelRect(325,174,310,25,"#78633b");
    pixelRect(365,145,230,31,"#987a42");
    pixelRect(390,118,180,28,"#b08a49");
    pixelRect(420,88,120,30,"#78633b");
    pixelRect(450,215,62,150,"#101d14");
    for(let i=0;i<5;i++){ pixelRect(370+i*48,205,15,120,"#49613a"); pixelRect(372+i*48,205,4,120,"#8b7847"); }
    // Vegetación en primer plano.
    for(let i=0;i<26;i++){
      const x=(i*83)%W, y=345+(i*29%75);
      pixelRect(x,y,18,8,"#315d35"); pixelRect(x+5,y-10,7,13,"#477b3d");
      pixelRect(x+12,y+5,16,7,"#1b4228");
    }
    // Suelo y plataforma.
    pixelRect(0,FLOOR,W,H-FLOOR,"#111c13");
    pixelRect(0,FLOOR,W,8,"#b08a49");
    pixelRect(0,FLOOR+8,W,5,"#385a31");
    for(let x=0;x<W;x+=48){ pixelRect(x,FLOOR+18,24,3,"#263d25"); pixelRect(x+25,FLOOR+34,16,3,"#263d25"); }
    // Enmarcado arcade.
    ctx.strokeStyle="#71904c"; ctx.lineWidth=4; ctx.strokeRect(5,5,W-10,H-10);
    ctx.strokeStyle="#263f2b"; ctx.lineWidth=2; ctx.strokeRect(12,12,W-24,H-24);
  }

  function drawPlayer() {
    const x = Math.round(player.x), y = FLOOR-43;
    // Personaje aventurero pixel art.
    pixelRect(x-9,y,18,8,"#d6a45a");
    pixelRect(x-11,y+8,22,14,"#d6a45a");
    pixelRect(x-8,y+10,5,4,"#182016"); pixelRect(x+3,y+10,5,4,"#182016");
    pixelRect(x-10,y+22,8,12,"#315d83"); pixelRect(x+2,y+22,8,12,"#315d83");
    pixelRect(x-12,y+34,10,7,"#5a3b26"); pixelRect(x+2,y+34,10,7,"#5a3b26");
    pixelRect(x-13,y-4,26,6,"#a8d85c"); pixelRect(x-7,y-10,14,7,"#a8d85c");
  }

  function drawBall(b) {
    const palette = b.r > 35 ? ["#f3c64e","#d98a32","#fff0a0"] : b.r > 20 ? ["#f18b37","#bd4e2c","#ffd078"] : ["#f2df62","#c58a2d","#fff4a8"];
    ctx.fillStyle=palette[1]; ctx.beginPath(); ctx.arc(b.x+3,b.y+4,b.r,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=palette[0]; ctx.beginPath(); ctx.arc(b.x,b.y,b.r-2,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=palette[2]; ctx.beginPath(); ctx.arc(b.x-b.r*.28,b.y-b.r*.32,b.r*.22,0,Math.PI*2); ctx.fill();
  }

  function draw() {
    drawBackground();
    // HUD.
    pixelRect(20,20,920,34,"rgba(5,12,8,.78)");
    ctx.fillStyle="#eab84d"; ctx.font="bold 18px Courier New"; ctx.fillText("PANG MYSTERY",34,43);
    ctx.fillStyle="#f7edcf"; ctx.textAlign="right"; ctx.fillText("BOLAS: "+remaining,920,43); ctx.textAlign="left";
    for (const b of balls) drawBall(b);
    // Arpones.
    for(const h of harpoons){
      ctx.fillStyle="#e8e2c8"; ctx.fillRect(h.x-2,h.y,4,player.y-h.y);
      ctx.fillStyle="#eab84d"; ctx.fillRect(h.x-5,h.y-5,10,5);
    }
    drawPlayer();
    for(const p of particles){
      ctx.globalAlpha=Math.max(0,p.life/p.max); pixelRect(p.x,p.y,5,5,"#f5d76e"); ctx.globalAlpha=1;
    }
    // Scanlines discretas.
    ctx.fillStyle="rgba(0,0,0,.07)";
    for(let y=0;y<H;y+=4) ctx.fillRect(0,y,W,1);
  }

  function loop(now) {
    if (!running) return;
    const dt = Math.min((now-lastTime)/1000, .033); lastTime=now;
    update(dt); draw();
    if (running) requestAnimationFrame(loop);
  }

  const touch = { left:false, right:false };
  function bindHold(id, key) {
    const el=document.getElementById(id);
    const on=e=>{e.preventDefault();touch[key]=true;};
    const off=e=>{e.preventDefault();touch[key]=false;};
    el.addEventListener("pointerdown",on);
    ["pointerup","pointercancel","pointerleave"].forEach(ev=>el.addEventListener(ev,off));
  }
  bindHold("left-btn","left"); bindHold("right-btn","right");
  document.getElementById("fire-btn").addEventListener("pointerdown",e=>{e.preventDefault();shoot();});
  document.addEventListener("keydown",e=>{
    keys[e.code]=true;
    if(["ArrowLeft","ArrowRight","Space"].includes(e.code)) e.preventDefault();
    if(e.code==="Space" && !e.repeat) shoot();
  });
  document.addEventListener("keyup",e=>keys[e.code]=false);
  window.addEventListener("blur",()=>{keys={};touch.left=touch.right=false;});

  document.getElementById("start-btn").addEventListener("click",enterGame);
  document.getElementById("retry-btn").addEventListener("click",enterGame);
  document.getElementById("fullscreen-btn").addEventListener("click",async()=>{
    try {
      const shell=document.getElementById("game-shell");
      if(!document.fullscreenElement && shell.requestFullscreen) await shell.requestFullscreen();
      else if(document.exitFullscreen) await document.exitFullscreen();
      if(screen.orientation?.lock) await screen.orientation.lock("landscape");
    } catch (_) {}
  });
  window.addEventListener("resize",()=>{
    if(screenIsPortrait() && running) { running=false; touchControls.classList.add("hidden"); portraitScreen.classList.remove("hidden"); }
    else if(!screenIsPortrait()) portraitScreen.classList.add("hidden");
  });

  // Dibujo de portada detrás del menú.
  player=makePlayer(); balls=[makeBall(650,260,43,100,0)]; harpoons=[]; particles=[]; remaining=1;
  draw();
})();
