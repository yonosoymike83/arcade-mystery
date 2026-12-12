(() => {
  'use strict';
  // Sustituir por las coordenadas reales antes de publicar.
  const CACHE_COORDINATES = 'N XX° XX.XXX  E X° XX.XXX';
  const DISCS = 5, MIN_MOVES = 2 ** DISCS - 1;
  const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
  const movesEl = document.getElementById('moves'), progressEl = document.getElementById('progress');
  const messageEl = document.getElementById('message'), undoBtn = document.getElementById('undo');
  const restartBtn = document.getElementById('restart');
  const W = canvas.width, H = canvas.height, pegX = [175,480,785], baseY = 530, diskH = 34;
  const diskWidths = [104,148,192,236,280];
  const wood = ['#e5c27b','#c18a4b','#a66a38','#89502d','#633a26'];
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
  // El paisaje se muestra como imagen de fondo CSS para conservar todos sus detalles.
  // El canvas queda transparente y dibuja únicamente el tablero y sus elementos pixel art.
  function drawBackground(){}
  function drawPlatform(){// polished carved timber plinth
    rect(42,529,876,31,'#4d2b1d');rect(42,520,876,13,'#8a4d29');rect(46,520,868,5,'#f1bd62');rect(50,543,860,5,'#bd7940');
    for(let x=58;x<910;x+=58){rect(x,526,48,2,'#e6a45a');rect(x+7,546,36,2,'#61351f');rect(x+23,522,2,15,'#5d351f');}
    for(let x=100;x<900;x+=190){rect(x,554,15,20,'#63391f');rect(x+2,554,5,16,'#b8783b');}
  }
  function drawPeg(i){const x=pegX[i];
    // stone-and-lacquer pedestal
    rect(x-78,510,156,15,'#3b2b1d');rect(x-72,503,144,10,'#b77a3b');rect(x-66,499,132,5,'#f0c66f');
    // carved timber upright, taller and more prominent
    rect(x-10,245,20,254,'#4a2b1c');rect(x-7,248,14,246,'#a86632');rect(x-3,250,4,238,'#e4b46a');rect(x-15,240,30,10,'#55301c');rect(x-12,235,24,6,'#e8bd69');
    for(let y=270;y<485;y+=34){rect(x-10,y,20,2,'#6d3d22');rect(x-7,y+4,14,2,'#d99b4c');}
    rect(x-6,226,12,9,'#c38b46');rect(x-4,219,8,7,'#f0d18a');
    if(selected===i){rect(x-50,490,100,5,'#f6d96e');rect(x-42,484,84,3,'#fff0ae');}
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
  function drawBoard(){pegs.forEach((stack,i)=>{drawPeg(i);stack.forEach((disk,j)=>{
      // Cuando un disco está seleccionado se dibuja únicamente en su posición flotante.
      // No lo pintamos también dentro de la pila para evitar el efecto de duplicado.
      if(selected===i && j===stack.length-1) return;
      const y=baseY-(j+1)*diskH;
      drawDisk(disk,pegX[i],y,false);
    });});
    // small engraved labels
    const labels=['ORIGEN','PUENTE','DESTINO'];labels.forEach((s,i)=>{rect(pegX[i]-48,570,96,22,'#4b2c1b');rect(pegX[i]-45,573,90,16,'#e8c77d');ctx.fillStyle='#4b3822';ctx.font='bold 10px monospace';ctx.textAlign='center';ctx.fillText(s,pegX[i],585);});
  }
  function draw(){ctx.clearRect(0,0,W,H);drawBackground();drawPlatform();drawBoard();
    if(selected!==null){const disk=pegs[selected][pegs[selected].length-1];const bob=Math.sin(tick*.006)*5;drawDisk(disk,pegX[selected],185+bob,true);}
    if(won){rect(145,245,670,150,'rgba(7,20,12,.94)');rect(151,251,658,138,'#e9bd57');rect(157,257,646,126,'#173d27');ctx.textAlign='center';ctx.font='bold 28px monospace';ctx.fillStyle='#ffe28a';ctx.fillText('¡RETO COMPLETADO!',480,307);ctx.font='bold 16px monospace';ctx.fillStyle='#fff5d8';ctx.fillText('COORDENADAS DESBLOQUEADAS',480,345);ctx.font='bold 13px monospace';ctx.fillStyle='#b9e36b';ctx.fillText('GEOCACHING',480,370);}
  }
  function animate(t){if(!last)last=t;const dt=Math.min(40,t-last);last=t;tick+=dt;draw();raf=requestAnimationFrame(animate);}
  canvas.addEventListener('pointerdown',ev=>{const r=canvas.getBoundingClientRect();const x=(ev.clientX-r.left)*W/r.width;const i=pegX.reduce((best,px,j)=>Math.abs(px-x)<Math.abs(pegX[best]-x)?j:best,0);tryPeg(i);});
  restartBtn.addEventListener('click',reset);undoBtn.addEventListener('click',undo);
  window.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&selected!==null){selected=null;message='Selección cancelada.';updateUI();draw();}});
  reset();if(!raf)raf=requestAnimationFrame(animate);
})();
