(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const speedEl = document.getElementById('speed');
  const distanceEl = document.getElementById('distance');
  const scoreEl = document.getElementById('score');
  const overlay = document.getElementById('overlay');
  const crashOverlay = document.getElementById('crash-overlay');
  const finalStats = document.getElementById('final-stats');

  let W = 800, H = 500, running = false, lastTime = 0;
  let playerX = 0, speed = 0, distance = 0, score = 0, roadPhase = 0;
  let curve = 0, curveTarget = 0, curveTimer = 0, spawnTimer = 0, traffic = [];
  let keys = { left:false, right:false };
  let roadSegments = 110;
  const MAX_SPEED = 230;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a,b,t) => a + (b-a)*t;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width*dpr));
    canvas.height = Math.max(1, Math.floor(rect.height*dpr));
    W = canvas.width; H = canvas.height;
    ctx.setTransform(1,0,0,1,0,0);
  }
  window.addEventListener('resize', resize);
  resize();

  function roadPoint(depth) {
    const horizon = H * 0.39;
    const y = horizon + Math.pow(depth, 1.65) * (H-horizon);
    const half = lerp(W*0.035, W*0.48, Math.pow(depth, 0.85));
    const bend = curve * Math.pow(depth, 1.8) * W*0.23;
    const center = W*0.5 + bend;
    return { y, half, center, left:center-half, right:center+half };
  }

  function drawBackground(dt) {
    const horizon = H*0.39;
    const sky = ctx.createLinearGradient(0,0,0,horizon);
    sky.addColorStop(0,'#3b5da5'); sky.addColorStop(0.58,'#e88b9b'); sky.addColorStop(1,'#ffd18a');
    ctx.fillStyle=sky; ctx.fillRect(0,0,W,horizon);
    // Sun
    ctx.fillStyle='#ffe9a1'; ctx.beginPath(); ctx.arc(W*.77,H*.22,H*.075,0,Math.PI*2); ctx.fill();
    // distant mountains
    ctx.fillStyle='#596c91';
    ctx.beginPath(); ctx.moveTo(0,horizon);
    for(let x=0;x<=W;x+=W/12) ctx.lineTo(x,horizon-(Math.sin(x*.013)*H*.045+H*.025));
    ctx.lineTo(W,horizon); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#354e76';
    ctx.beginPath(); ctx.moveTo(0,horizon);
    for(let x=0;x<=W;x+=W/16) ctx.lineTo(x,horizon-(Math.cos(x*.018)*H*.035+H*.012));
    ctx.lineTo(W,horizon); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#4b9b55'; ctx.fillRect(0,horizon,W,H-horizon);
  }

  function drawTree(x,y,size) {
    // Palma de silueta clásica: tronco curvado y hojas largas en abanico.
    if (size < 2) return;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(size,size);
    ctx.lineCap='round'; ctx.lineJoin='round';
    // sombra sobre el terreno
    ctx.fillStyle='#1b493b55'; ctx.beginPath(); ctx.ellipse(.02,.015,.28,.045,0,0,Math.PI*2); ctx.fill();
    // tronco ligeramente inclinado
    ctx.strokeStyle='#765039'; ctx.lineWidth=.095;
    ctx.beginPath(); ctx.moveTo(0,0); ctx.bezierCurveTo(-.06,-.32,.06,-.66,.015,-1.02); ctx.stroke();
    ctx.strokeStyle='#b17b4e'; ctx.lineWidth=.025;
    ctx.beginPath(); ctx.moveTo(-.025,-.12,-.005,-.82); ctx.stroke();
    // corona
    const crownX=.015, crownY=-1.02;
    const fronds=[[-1.02,-.88],[-.83,-1.04],[-.49,-1.12],[-.12,-1.17],[.34,-1.12],[.72,-.98],[1.0,-.78],[.88,-.48]];
    fronds.forEach((v,i)=>{
      const ex=v[0], ey=v[1];
      ctx.strokeStyle=i%2?'#176443':'#1f8050'; ctx.lineWidth=.055;
      ctx.beginPath(); ctx.moveTo(crownX,crownY); ctx.quadraticCurveTo(ex*.48,crownY-.22,ex,ey); ctx.stroke();
      // foliolos a ambos lados de la nervadura
      for(let j=1;j<=6;j++){
        const t=j/7, bx=crownX+(ex-crownX)*t, by=crownY+(ey-crownY)*t;
        const spread=(.12*(1-t)+.025);
        ctx.strokeStyle=i%2?'#278b55':'#2a9a60'; ctx.lineWidth=.035;
        ctx.beginPath(); ctx.moveTo(bx,by); ctx.quadraticCurveTo(bx-ex*.035-spread,by-.015,bx-ex*.07-spread,by-.075); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(bx,by); ctx.quadraticCurveTo(bx+ex*.035+spread,by+.012,bx+ex*.07+spread,by+.065); ctx.stroke();
      }
    });
    ctx.fillStyle='#287a4e'; ctx.beginPath(); ctx.arc(crownX,crownY,.09,0,Math.PI*2); ctx.fill();
    ctx.restore();
  }

  function drawRoad() {
    // Terreny tropical uniforme: evitamos las bandas horizontales que parecían una playa rayada.
    ctx.fillStyle='#6b9b52'; ctx.fillRect(0,H*.39,W,H*.61);
    const horizon=H*.39;
    for(let i=0;i<roadSegments;i++){
      const d1=i/roadSegments, d2=(i+1)/roadSegments;
      const a=roadPoint(d1), b=roadPoint(d2);
      const band=(Math.floor((roadPhase+i*1.6)/10)%2)===0;
      // arcenes de arena junto a la carretera
      ctx.fillStyle='#d9c49a';
      ctx.beginPath(); ctx.moveTo(a.left-a.half*.20,a.y); ctx.lineTo(a.left,a.y); ctx.lineTo(b.left,b.y); ctx.lineTo(b.left-b.half*.20,b.y); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(a.right,a.y); ctx.lineTo(a.right+a.half*.20,a.y); ctx.lineTo(b.right+b.half*.20,b.y); ctx.lineTo(b.right,b.y); ctx.closePath(); ctx.fill();
      // carretera con variación sutil de tono
      ctx.fillStyle=band?'#555963':'#505560';
      ctx.beginPath(); ctx.moveTo(a.left,a.y); ctx.lineTo(a.right,a.y); ctx.lineTo(b.right,b.y); ctx.lineTo(b.left,b.y); ctx.closePath(); ctx.fill();
      // bordillo rojo y blanco
      const ca=Math.max(1,a.half*.055), cb=Math.max(1,b.half*.055);
      ctx.fillStyle=(Math.floor((roadPhase+i*2)/7)%2===0)?'#f7f0dd':'#d94c55';
      ctx.beginPath(); ctx.moveTo(a.left-ca,a.y); ctx.lineTo(a.left,a.y); ctx.lineTo(b.left,b.y); ctx.lineTo(b.left-cb,b.y); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(a.right,a.y); ctx.lineTo(a.right+ca,a.y); ctx.lineTo(b.right+cb,b.y); ctx.lineTo(b.right,b.y); ctx.closePath(); ctx.fill();
      // líneas discontinuas
      if(Math.floor((roadPhase+i*2.5)/10)%2===0){
        ctx.fillStyle='#f6e8ae';
        for(let lane=1;lane<=2;lane++){
          const xa=a.left+(a.right-a.left)*lane/3, xb=b.left+(b.right-b.left)*lane/3;
          const wa=Math.max(.7,a.half*.009), wb=Math.max(.7,b.half*.009);
          ctx.beginPath(); ctx.moveTo(xa-wa,a.y); ctx.lineTo(xa+wa,a.y); ctx.lineTo(xb+wb,b.y); ctx.lineTo(xb-wb,b.y); ctx.closePath(); ctx.fill();
        }
      }
      // palmeras distribuidas a los lados, creciendo con la perspectiva
      if(i%17===0 && d2>.10){
        const scale=Math.pow(d2,1.35);
        const treeSize=W*.105*scale;
        drawTree(a.left-W*.045*scale,a.y,treeSize);
        drawTree(a.right+W*.045*scale,a.y,treeSize);
      }
    }
  }

  function drawCar(x,y,w,h,color,player=false) {
    ctx.save(); ctx.translate(x,y); ctx.scale(w,h);
    ctx.lineJoin='round';
    // sombra
    ctx.fillStyle='#10152266'; ctx.beginPath(); ctx.ellipse(0,.39,.53,.105,0,0,Math.PI*2); ctx.fill();
    // ruedas traseras
    ctx.fillStyle='#15171d';
    ctx.beginPath(); ctx.roundRect(-.49,-.02,.16,.39,.035); ctx.fill();
    ctx.beginPath(); ctx.roundRect(.33,-.02,.16,.39,.035); ctx.fill();
    // carrocería: aletas y parte trasera ancha
    ctx.fillStyle=color;
    ctx.beginPath(); ctx.moveTo(-.43,.34); ctx.lineTo(-.48,.13); ctx.lineTo(-.40,-.20); ctx.lineTo(-.31,-.42); ctx.lineTo(.31,-.42); ctx.lineTo(.40,-.20); ctx.lineTo(.48,.13); ctx.lineTo(.43,.34); ctx.closePath(); ctx.fill();
    // contorno y reflejos laterales
    ctx.strokeStyle='#8c172f'; ctx.lineWidth=.018; ctx.stroke();
    ctx.fillStyle=player?'#ff6670':'#ffffff55';
    ctx.beginPath(); ctx.moveTo(-.40,.08); ctx.lineTo(-.34,-.25); ctx.lineTo(-.29,-.37); ctx.lineTo(-.25,-.36); ctx.lineTo(-.30,.09); ctx.closePath(); ctx.fill();
    // habitáculo abierto, asientos y pasajeros
    ctx.fillStyle='#501d2a'; ctx.beginPath(); ctx.moveTo(-.30,-.18); ctx.lineTo(-.24,-.39); ctx.lineTo(.24,-.39); ctx.lineTo(.30,-.18); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#1a3347'; ctx.fillRect(-.22,-.30,.44,.17);
    if(player){
      // dos ocupantes, vistos desde atrás
      ctx.fillStyle='#e8b88b'; ctx.beginPath(); ctx.arc(-.105,-.335,.072,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#74523c'; ctx.beginPath(); ctx.arc(-.105,-.365,.074,Math.PI,Math.PI*2); ctx.fill();
      ctx.fillStyle='#f0c84b'; ctx.beginPath(); ctx.arc(.105,-.335,.072,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#f6dc75'; ctx.beginPath(); ctx.arc(.105,-.365,.074,Math.PI,Math.PI*2); ctx.fill();
      ctx.fillStyle='#b62b42'; ctx.fillRect(-.24,-.18,.48,.12);
    } else {
      ctx.fillStyle='#91d7e5'; ctx.fillRect(-.19,-.29,.38,.12);
    }
    // tapa del maletero y detalles cromados
    ctx.fillStyle=player?'#c92840':'#d9dce2'; ctx.fillRect(-.39,.02,.78,.12);
    ctx.fillStyle='#f7d35f'; ctx.fillRect(-.31,.10,.62,.035);
    // pilotos traseros
    ctx.fillStyle='#ff4b3e'; ctx.fillRect(-.39,.19,.15,.105); ctx.fillRect(.24,.19,.15,.105);
    ctx.fillStyle='#ffb45c'; ctx.fillRect(-.37,.205,.11,.025); ctx.fillRect(.26,.205,.11,.025);
    // matrícula y parachoques
    ctx.fillStyle='#e9e5d4'; ctx.fillRect(-.105,.22,.21,.075);
    ctx.fillStyle='#303743'; ctx.fillRect(-.07,.245,.14,.012);
    ctx.fillStyle='#aeb5bd'; ctx.fillRect(-.43,.33,.86,.035);
    ctx.restore();
  }

  function drawTraffic() {
    traffic.sort((a,b)=>a.z-b.z);
    for(const car of traffic){
      const p=roadPoint(car.z);
      const laneX=p.left+(p.right-p.left)*(car.lane/2);
      const scale=Math.pow(car.z,1.5);
      const cw=W*.07*scale, ch=H*.12*scale;
      drawCar(laneX,p.y-ch*.25,cw,ch,car.color,false);
    }
  }

  function drawPlayer() {
    const p=roadPoint(1);
    const x=p.center+playerX*p.half*.78;
    const w=W*.145, h=H*.285;
    drawCar(x,H*.835,w,h,'#e52d45',true);
  }

  function draw() {
    ctx.clearRect(0,0,W,H);
    drawBackground();
    drawRoad();
    drawTraffic();
    drawPlayer();
    // subtle scanlines
    ctx.fillStyle='#07102012';
    for(let y=0;y<H;y+=4) ctx.fillRect(0,y,W,1);
  }

  function spawnTraffic() {
    const lane=Math.floor(Math.random()*3);
    const colors=['#2878d0','#f0c33c','#42a66b','#b65bd0','#eeeeee'];
    traffic.push({z:.04,lane,color:colors[Math.floor(Math.random()*colors.length)],speed:0.45+Math.random()*.25});
  }

  function update(dt) {
    if(!running) return;
    const step=dt/16.667;
    speed=lerp(speed,MAX_SPEED,0.008*step);
    const steer=(keys.right?1:0)-(keys.left?1:0);
    playerX += steer*.035*step*(.7+speed/MAX_SPEED*.5);
    playerX=clamp(playerX,-1.15,1.15);
    if(Math.abs(playerX)>.92) speed=Math.max(75,speed-1.6*step);
    else speed=Math.min(MAX_SPEED,speed+.15*step);

    curveTimer-=dt;
    if(curveTimer<=0){ curveTarget=(Math.random()-.5)*1.25; curveTimer=2200+Math.random()*2600; }
    curve=lerp(curve,curveTarget,.0008*dt);

    const travel=speed/230*0.012*step;
    roadPhase+=travel*100;
    distance+=speed/3.6*dt/1000;
    score+=Math.round(speed/15*step);
    spawnTimer-=dt;
    if(spawnTimer<=0){spawnTraffic();spawnTimer=850+Math.random()*800;}
    for(const car of traffic){
      car.z += travel*car.speed;
      if(car.z>.84 && car.z<1.02 && Math.abs((car.lane-1)-playerX)<.28){
        endGame(); break;
      }
    }
    traffic=traffic.filter(c=>c.z<1.08);
    speedEl.textContent=String(Math.round(speed)).padStart(3,'0');
    distanceEl.textContent=String(Math.floor(distance)).padStart(4,'0');
    scoreEl.textContent=String(score).padStart(6,'0');
  }

  function loop(t) {
    const dt=Math.min(40,t-lastTime||16.67); lastTime=t;
    update(dt); draw();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  function startGame() {
    playerX=0; speed=90; distance=0; score=0; roadPhase=0; curve=0; curveTarget=0;
    curveTimer=1500; spawnTimer=1000; traffic=[]; running=true;
    overlay.classList.add('hidden'); crashOverlay.classList.add('hidden');
  }
  function endGame() {
    if(!running) return;
    running=false;
    finalStats.textContent=`DISTANCE ${String(Math.floor(distance)).padStart(4,'0')} M · SCORE ${String(score).padStart(6,'0')}`;
    crashOverlay.classList.remove('hidden');
  }
  document.getElementById('start-button').addEventListener('click',startGame);
  document.getElementById('restart-button').addEventListener('click',startGame);

  function setKey(key,down){ if(key==='ArrowLeft'||key==='a'||key==='A') keys.left=down; if(key==='ArrowRight'||key==='d'||key==='D') keys.right=down; }
  window.addEventListener('keydown',e=>{ if(['ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault(); setKey(e.key,true); });
  window.addEventListener('keyup',e=>setKey(e.key,false));
  window.addEventListener('blur',()=>{keys.left=false;keys.right=false;});

  function bindTouch(id,dir) {
    const el=document.getElementById(id);
    const down=e=>{e.preventDefault();keys[dir]=true;};
    const up=e=>{e.preventDefault();keys[dir]=false;};
    el.addEventListener('pointerdown',down);
    ['pointerup','pointercancel','pointerleave'].forEach(ev=>el.addEventListener(ev,up));
  }
  bindTouch('left-button','left'); bindTouch('right-button','right');
})();
