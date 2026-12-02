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
    ctx.fillStyle='#70432e'; ctx.fillRect(x-size*.08,y-size*.25,size*.16,size*.48);
    ctx.fillStyle='#176348';
    for(let i=0;i<5;i++){
      ctx.beginPath(); ctx.ellipse(x+(i-2)*size*.12,y-size*.38+Math.abs(i-2)*size*.035,size*.22,size*.11,(i-2)*.12,0,Math.PI*2); ctx.fill();
    }
    ctx.fillStyle='#278354'; ctx.beginPath(); ctx.ellipse(x,y-size*.55,size*.35,size*.13,0,0,Math.PI*2); ctx.fill();
  }

  function drawRoad() {
    const stripe = Math.floor(roadPhase/3)%2;
    for(let i=0;i<roadSegments;i++){
      const d1=i/roadSegments, d2=(i+1)/roadSegments;
      const a=roadPoint(d1), b=roadPoint(d2);
      const band=(Math.floor((roadPhase+i*1.6)/8)%2)===0;
      ctx.fillStyle=band?'#f7f0d7':'#d9d3c3';
      ctx.fillRect(0,a.y,W,b.y-a.y+1);
      // roadside red/white curb
      const curbA=a.half*.09, curbB=b.half*.09;
      ctx.fillStyle=((Math.floor((roadPhase+i*2)/7)%2)===0)?'#f5f2e7':'#d64c55';
      ctx.beginPath(); ctx.moveTo(a.left-curbA,a.y); ctx.lineTo(a.left,a.y); ctx.lineTo(b.left,b.y); ctx.lineTo(b.left-curbB,b.y); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(a.right,a.y); ctx.lineTo(a.right+curbA,a.y); ctx.lineTo(b.right+curbB,b.y); ctx.lineTo(b.right,b.y); ctx.closePath(); ctx.fill();
      ctx.fillStyle='#555b68';
      ctx.beginPath(); ctx.moveTo(a.left,a.y); ctx.lineTo(a.right,a.y); ctx.lineTo(b.right,b.y); ctx.lineTo(b.left,b.y); ctx.closePath(); ctx.fill();
      // road lane markers
      if ((Math.floor((roadPhase+i*2.5)/9)%2)===0) {
        ctx.fillStyle='#f7f0c8';
        for(let lane=1;lane<=2;lane++){
          const xa=a.left+(a.right-a.left)*lane/3;
          const xb=b.left+(b.right-b.left)*lane/3;
          const wa=Math.max(1,a.half*.012), wb=Math.max(1,b.half*.012);
          ctx.beginPath(); ctx.moveTo(xa-wa,a.y); ctx.lineTo(xa+wa,a.y); ctx.lineTo(xb+wb,b.y); ctx.lineTo(xb-wb,b.y); ctx.closePath(); ctx.fill();
        }
      }
      // roadside trees in distance, staggered
      if(i%13===0 && d2>.12){
        const scale=Math.pow(d2,1.3);
        drawTree(a.left-W*.035*scale,a.y, W*.08*scale);
        drawTree(a.right+W*.035*scale,a.y, W*.08*scale);
      }
    }
  }

  function drawCar(x,y,w,h,color,player=false) {
    ctx.save(); ctx.translate(x,y);
    // shadow
    ctx.fillStyle='#10152288'; ctx.beginPath(); ctx.ellipse(0,h*.43,w*.58,h*.13,0,0,Math.PI*2); ctx.fill();
    // wheels
    ctx.fillStyle='#141820';
    ctx.fillRect(-w*.48,-h*.05,w*.18,h*.42); ctx.fillRect(w*.30,-h*.05,w*.18,h*.42);
    // body
    ctx.fillStyle=color;
    ctx.beginPath(); ctx.moveTo(-w*.42,h*.34); ctx.lineTo(-w*.34,-h*.16); ctx.lineTo(-w*.2,-h*.48); ctx.lineTo(w*.2,-h*.48); ctx.lineTo(w*.34,-h*.16); ctx.lineTo(w*.42,h*.34); ctx.closePath(); ctx.fill();
    // windshield
    ctx.fillStyle=player?'#83d9e8':'#a9d8e5';
    ctx.beginPath(); ctx.moveTo(-w*.25,-h*.17); ctx.lineTo(-w*.15,-h*.4); ctx.lineTo(w*.15,-h*.4); ctx.lineTo(w*.25,-h*.17); ctx.closePath(); ctx.fill();
    // bonnet stripe / lights
    ctx.fillStyle=player?'#f5d35e':'#f6e8ad'; ctx.fillRect(-w*.28,h*.12,w*.56,h*.06);
    ctx.fillStyle='#fff4bf'; ctx.fillRect(-w*.32,h*.27,w*.15,h*.07); ctx.fillRect(w*.17,h*.27,w*.15,h*.07);
    if(player){ ctx.fillStyle='#8c142d'; ctx.fillRect(-w*.08,-h*.02,w*.16,h*.28); }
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
    const w=W*.105, h=H*.22;
    drawCar(x,H*.84,w,h,'#e52d45',true);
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
