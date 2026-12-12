(() => {
  'use strict';
  // Sustituir por las coordenadas reales antes de publicar.
  const CACHE_COORDINATES = 'N XX° XX.XXX  E X° XX.XXX';
  const DISCS = 5, MIN_MOVES = 2 ** DISCS - 1;
  const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
  const movesEl = document.getElementById('moves'), progressEl = document.getElementById('progress');
  const messageEl = document.getElementById('message'), undoBtn = document.getElementById('undo');
  const restartBtn = document.getElementById('restart');
  const copyBtn = document.getElementById('copy-coords');

  // Audio: los tres MP3 deben estar en la misma carpeta que index.html.
  const backgroundMusic = new Audio('hanoi-music.mp3');
  backgroundMusic.loop = true;
  backgroundMusic.volume = 0.28;
  const correctSound = new Audio('correct.mp3');
  correctSound.volume = 0.65;
  const incorrectSound = new Audio('incorrect.mp3');
  incorrectSound.volume = 0.65;
  let musicStarted = false;

  function startBackgroundMusic(){
    if(musicStarted) return;
    backgroundMusic.play().then(()=>{musicStarted=true;}).catch(()=>{});
  }
  function playEffect(audio){
    try{
      audio.pause();
      audio.currentTime = 0;
      const playback = audio.play();
      if(playback && playback.catch) playback.catch(()=>{});
    }catch(e){}
  }
  const W = canvas.width, H = canvas.height, pegX = [175,480,785], baseY = 425, diskH = 34;
  const diskWidths = [104,148,192,236,280];
  const wood = ['#e5c27b','#c18a4b','#a66a38','#89502d','#633a26'];
  let pegs = [[],[],[]], moves = 0, selected = null, history = [], won = false, message = 'Traslada los cinco discos a la torre de la derecha.';
  
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  function reset(){pegs=[[5,4,3,2,1],[],[]];moves=0;selected=null;history=[];won=false;message='Traslada los cinco discos a la torre de la derecha.';updateUI();draw();}
  function updateUI(){movesEl.textContent=String(moves).padStart(2,'0');progressEl.textContent=`${pegs[2].length}/5`;undoBtn.disabled=!history.length||won;copyBtn.hidden=!won;messageEl.querySelector('p').textContent=won?`¡Reto completado en ${moves} movimientos! Coordenadas: ${CACHE_COORDINATES}`:message;messageEl.querySelector('b').textContent=won?'¡MISIÓN COMPLETADA!':selected===null?'OBJETIVO':'DISCO SELECCIONADO';}
  function save(){history.push({pegs:pegs.map(p=>[...p]),moves});}
  function tryPeg(i){startBackgroundMusic();if(won)return;if(selected===null){if(!pegs[i].length){message='Esta torre está vacía. Selecciona una torre que tenga discos.';}else{selected=i;message='Ahora selecciona la torre donde quieres colocar el disco.';}}else if(selected===i){selected=null;message='Selección cancelada.';}else{const from=pegs[selected],to=pegs[i],disk=from[from.length-1];if(to.length&&to[to.length-1]<disk){playEffect(incorrectSound);message='¡Ese disco es demasiado grande para colocarlo aquí!';selected=null;}else{save();from.pop();to.push(disk);moves++;selected=null;playEffect(correctSound);message='¡Buen movimiento! Sigue avanzando.';if(pegs[2].length===DISCS){won=true;message=`¡Has completado el reto en ${moves} movimientos!`;}}}updateUI();draw();}
  function undo(){if(!history.length||won)return;const s=history.pop();pegs=s.pegs.map(p=>[...p]);moves=s.moves;selected=null;message='Movimiento deshecho. Puedes intentarlo de nuevo.';updateUI();draw();}
  function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
  function line(x1,y1,x2,y2,c,w=1){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
  // El paisaje se muestra como imagen de fondo CSS para conservar todos sus detalles.
  // El canvas queda transparente y dibuja únicamente el tablero y sus elementos pixel art.
  function drawBackground(){}
  // Las torres descansan directamente sobre el puente del fondo.
  // No se dibuja una segunda plataforma: el puente de la ilustración hace de base.
  function drawPeg(i){const x=pegX[i];
    // Pequeña zapata de madera apoyada en el tablero del puente
    rect(x-48,baseY-7,96,8,'#4a2a1b');
    rect(x-44,baseY-7,88,3,'#e1ad5d');
    // Poste vertical tallado
    rect(x-10,baseY-258,20,251,'#4a2b1c');
    rect(x-7,baseY-255,14,244,'#a86632');
    rect(x-3,baseY-252,4,236,'#e4b46a');
    rect(x-15,baseY-265,30,8,'#55301c');
    rect(x-12,baseY-270,24,6,'#e8bd69');
    for(let y=baseY-235;y<baseY-25;y+=34){
      rect(x-10,y,20,2,'#6d3d22');
      rect(x-7,y+4,14,2,'#d99b4c');
    }
    rect(x-6,baseY-280,12,9,'#c38b46');
    rect(x-4,baseY-287,8,7,'#f0d18a');
    if(selected===i){rect(x-50,baseY-13,100,4,'#f6d96e');rect(x-42,baseY-18,84,3,'#fff0ae');}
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
      // El disco seleccionado solo se representa en su posición flotante.
      if(selected===i && j===stack.length-1) return;
      const y=baseY-(j+1)*diskH;
      drawDisk(disk,pegX[i],y,false);
    });});
  }
  function draw(){ctx.clearRect(0,0,W,H);drawBackground();drawBoard();
    if(selected!==null){const disk=pegs[selected][pegs[selected].length-1];drawDisk(disk,pegX[selected],baseY-315,true);}
    if(won){
      rect(105,225,750,190,'rgba(7,20,12,.96)');
      rect(111,231,738,178,'#e9bd57');
      rect(117,237,726,166,'#173d27');
      ctx.textAlign='center';
      ctx.font='22px "Press Start 2P", monospace';
      ctx.fillStyle='#ffe28a';
      ctx.fillText('¡RETO COMPLETADO!',480,295);
      ctx.font='13px "Press Start 2P", monospace';
      ctx.fillStyle='#fff5d8';
      ctx.fillText('COORDENADAS DESBLOQUEADAS',480,345);
      ctx.font='10px "Press Start 2P", monospace';
      ctx.fillStyle='#b9e36b';
      ctx.fillText('GEOCACHING',480,378);
    }
  }
    canvas.addEventListener('pointerdown',ev=>{const r=canvas.getBoundingClientRect();const x=(ev.clientX-r.left)*W/r.width;const i=pegX.reduce((best,px,j)=>Math.abs(px-x)<Math.abs(pegX[best]-x)?j:best,0);tryPeg(i);});
  restartBtn.addEventListener('click',reset);undoBtn.addEventListener('click',undo);
  copyBtn.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(CACHE_COORDINATES);messageEl.querySelector('p').textContent='Coordenadas copiadas: '+CACHE_COORDINATES;}catch(e){messageEl.querySelector('p').textContent='Coordenadas: '+CACHE_COORDINATES;}});

  window.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&selected!==null){selected=null;message='Selección cancelada.';updateUI();draw();}});
  reset();if(document.fonts&&document.fonts.ready){document.fonts.ready.then(draw);}
})();
