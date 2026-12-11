(() => {
  'use strict';
  // Sustituir por las coordenadas reales antes de publicar.
  const CACHE_COORDINATES = 'N XX° XX.XXX  E X° XX.XXX';
  const DISCS = 5, MIN_MOVES = 2 ** DISCS - 1;
  const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
  const movesEl = document.getElementById('moves'), progressEl = document.getElementById('progress');
  const messageEl = document.getElementById('message'), undoBtn = document.getElementById('undo');
  const restartBtn = document.getElementById('restart');
  const W = canvas.width, H = canvas.height, pegX = [205,480,755], baseY = 438, diskH = 27;
  const diskWidths = [78,112,146,180,214];
  const wood = ['#e5c27b','#c18a4b','#a66a38','#89502d','#633a26'];
  const bg = new Image(); bg.src = 'vietnam-valley.png';
  let pegs = [[],[],[]], moves = 0, selected = null, history = [], won = false, message = 'Traslada los cinco discos a la torre de la derecha.';
  let tick = 0, last = 0, raf = 0;
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  function reset(){pegs=[[5,4,3,2,1],[],[]];moves=0;selected=null;history=[];won=false;message='Traslada los cinco discos a la torre de la derecha.';updateUI();draw();}
  function updateUI(){movesEl.textContent=String(moves).padStart(2,'0');progressEl.textContent=`${pegs[2].length}/5`;undoBtn.disabled=!history.length||won;messageEl.querySelector('p').textContent=won?`¡Reto completado en ${moves} movimientos! Coordenadas desbloqueadas: ${CACHE_COORDINATES}`:message;messageEl.querySelector('b').textContent=won?'¡MISIÓN COMPLETADA!':selected===null?'OBJETIVO':'DISCO SELECCIONADO';}
  function save(){history.push({pegs:pegs.map(p=>[...p]),moves});}
  function tryPeg(i){if(won)return;if(selected===null){if(!pegs[i].length){message='Esta torre está vacía. Selecciona una torre que tenga discos.';}else{selected=i;message='Ahora selecciona la torre donde quieres colocar el disco.';}}else if(selected===i){selected=null;message='Selección cancelada.';}else{const from=pegs[selected],to=pegs[i],disk=from[from.length-1];if(to.length&&to[to.length-1]<disk){message='¡Ese disco es demasiado grande para colocarlo aquí!';selected=null;}else{save();from.pop();to.push(disk);moves++;selected=null;message='¡Buen movimiento! Sigue avanzando.';if(pegs[2].length===DISCS){won=true;message=`¡Has completado el reto en ${moves} movimientos!`;}}}updateUI();draw();}
  function undo(){if(!history.length||won)return;const s=history.pop();pegs=s.pegs.map(p=>[...p]);moves=s.moves;selected=null;message='Movimiento deshecho. Puedes intentarlo de nuevo.';updateUI();draw();}
  function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
  function line(x1,y1,x2,y2,c,w=1){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
  function drawBackground(){if(bg.complete&&bg.naturalWidth){ctx.drawImage(bg,0,0,W,H);}else{rect(0,0,W,H,'#4ca6b0');rect(0,0,W,260,'#55b6df');rect(0,260,W,280,'#318d74');}
    // Pixel-water glints drift gently across the river.
    for(let i=0;i<14;i++){const x=(i*83+(tick*.018*(i%2?1:-1))+W*2)%W;const y=290+(i*31)%120;rect(x,y,18+(i%3)*8,2,'rgba(221,246,194,.62)');}
    // A few foreground leaves frame the puzzle without obscuring it.
    for(let i=0;i<7;i++){const x=18+i*19;rect(x,235+(i%3)*8,5,30,'#27613a');rect(x+3,239+(i%3)*8,17,4,'#80b64b');}
  }
  function drawPlatform(){// polished carved timber plinth
    rect(76,437,808,25,'#4d2b1d');rect(76,430,808,12,'#8a4d29');rect(80,430,800,4,'#f1bd62');rect(84,446,792,4,'#bd7940');
    for(let x=92;x<875;x+=54){rect(x,434,45,2,'#e6a45a');rect(x+7,449,34,2,'#61351f');rect(x+22,432,2,13,'#5d351f');}
    for(let x=130;x<850;x+=180){rect(x,458,13,16,'#63391f');rect(x+2,458,4,13,'#b8783b');}
  }
  function drawPeg(i){const x=pegX[i];
    // stone-and-lacquer pedestal
    rect(x-66,419,132,12,'#3b2b1d');rect(x-61,414,122,8,'#b77a3b');rect(x-56,411,112,4,'#f0c66f');
    // carved timber upright, with bamboo-gold edges
    rect(x-8,238,16,176,'#4a2b1c');rect(x-5,240,10,170,'#a86632');rect(x-2,242,3,164,'#e4b46a');rect(x-12,235,24,8,'#55301c');rect(x-10,232,20,5,'#e8bd69');
    for(let y=260;y<400;y+=28){rect(x-8,y,16,2,'#6d3d22');rect(x-6,y+3,12,2,'#d99b4c');}
    // tiny decorative finial
    rect(x-5,225,10,7,'#c38b46');rect(x-3,220,6,6,'#f0d18a');
    // selectable floor marker
    if(selected===i){rect(x-43,405,86,4,'#f6d96e');rect(x-35,400,70,2,'#fff0ae');}
  }
  function drawDisk(disk,x,y,isSelected=false){const w=diskWidths[disk-1],h=diskH,left=x-w/2;const c=wood[disk-1];
    ctx.save();if(isSelected){ctx.shadowColor='#ffe58a';ctx.shadowBlur=18;}
    // dark outline and bevel
    rect(left-3,y+3,w+6,h-2,'#382318');rect(left,y,w,h-3,'#4c2b1b');rect(left+3,y+2,w-6,h-7,c);
    rect(left+7,y+4,w-14,4,'#f0cf8a');rect(left+7,y+h-8,w-14,3,'#63391f');
    // wood grain, end caps and central inlay
    for(let k=left+13;k<left+w-12;k+=24){rect(k,y+11,13,2,disk%2?'#e4b66e':'#d99b58');rect(k+5,y+15,7,1,'#714327');}
    rect(left+5,y+7,4,h-13,'#f0c77c');rect(left+w-9,y+7,4,h-13,'#744326');
    rect(x-12,y+5,24,3,'#f2d89d');rect(x-7,y+9,14,2,'#8b542d');
    ctx.restore();
    if(isSelected){rect(left-1,y-5,w+2,2,'#fff1a8');}
  }
  function drawBoard(){pegs.forEach((stack,i)=>{drawPeg(i);stack.forEach((disk,j)=>{const y=baseY-(j+1)*diskH;drawDisk(disk,pegX[i],y,selected===i&&j===stack.length-1);});});
    // small engraved labels
    const labels=['ORIGEN','PUENTE','DESTINO'];labels.forEach((s,i)=>{rect(pegX[i]-43,469,86,19,'#4b2c1b');rect(pegX[i]-40,472,80,13,'#e8c77d');ctx.fillStyle='#4b3822';ctx.font='bold 9px monospace';ctx.textAlign='center';ctx.fillText(s,pegX[i],482);});
  }
  function draw(){ctx.clearRect(0,0,W,H);drawBackground();drawPlatform();drawBoard();
    if(selected!==null){const disk=pegs[selected][pegs[selected].length-1];const bob=Math.sin(tick*.006)*4;drawDisk(disk,pegX[selected],190+bob,true);}
    if(won){rect(175,170,610,142,'rgba(7,20,12,.94)');rect(181,176,598,130,'#e9bd57');rect(187,182,586,118,'#173d27');ctx.textAlign='center';ctx.font='bold 27px monospace';ctx.fillStyle='#ffe28a';ctx.fillText('¡RETO COMPLETADO!',480,225);ctx.font='bold 15px monospace';ctx.fillStyle='#fff5d8';ctx.fillText('COORDENADAS DESBLOQUEADAS',480,260);ctx.font='bold 12px monospace';ctx.fillStyle='#b9e36b';ctx.fillText('MYSTERY ARCADE · VIETNAM',480,285);}
  }
  function animate(t){if(!last)last=t;const dt=Math.min(40,t-last);last=t;tick+=dt;draw();raf=requestAnimationFrame(animate);}
  canvas.addEventListener('pointerdown',ev=>{const r=canvas.getBoundingClientRect();const x=(ev.clientX-r.left)*W/r.width;const i=pegX.reduce((best,px,j)=>Math.abs(px-x)<Math.abs(pegX[best]-x)?j:best,0);tryPeg(i);});
  restartBtn.addEventListener('click',reset);undoBtn.addEventListener('click',undo);
  window.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&selected!==null){selected=null;message='Selección cancelada.';updateUI();draw();}});
  bg.onload=()=>draw();reset();if(!raf)raf=requestAnimationFrame(animate);
})();
