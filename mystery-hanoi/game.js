(() => {
  "use strict";

  // Sustituir por las coordenadas reales del geocaché antes de publicar.
  const CACHE_COORDINATES = "N XX° XX.XXX  E X° XX.XXX";
  const DISCS = 5;
  const MIN_MOVES = (2 ** DISCS) - 1;

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const movesEl = document.getElementById("moves");
  const messageEl = document.getElementById("message");
  const undoBtn = document.getElementById("undo");
  const restartBtn = document.getElementById("restart");

  const W = canvas.width, H = canvas.height;
  const pegs = [[], [], []];
  const pegX = [245, 480, 715];
  const baseY = 423;
  const diskH = 29;
  const diskWidths = [78, 105, 132, 159, 186];
  const wood = ["#d9b477", "#9a6034", "#c58a43", "#70402a", "#b87537"];
  let moves = 0, selected = null, history = [], won = false;
  let message = "Traslada los cinco discos a la torre de la derecha.";

  function reset() {
    pegs[0] = [5,4,3,2,1];
    pegs[1] = []; pegs[2] = [];
    moves = 0; selected = null; history = []; won = false;
    message = "Traslada los cinco discos a la torre de la derecha.";
    updateUI(); draw();
  }
  function updateUI() {
    movesEl.textContent = moves;
    undoBtn.disabled = history.length === 0 || won;
    const hint = message + (won ? `  Coordenadas: ${CACHE_COORDINATES}` : "");
    messageEl.querySelector("span:last-child").innerHTML = escapeHtml(hint).replace("  ", "<br>");
  }
  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  function saveState() {
    history.push({pegs: pegs.map(p => [...p]), moves});
  }
  function tryPeg(index) {
    if (won) return;
    if (selected === null) {
      if (!pegs[index].length) { message = "Esa torre está vacía. Elige otra."; updateUI(); return; }
      selected = index; message = "Ahora elige la torre de destino.";
    } else if (selected === index) {
      selected = null; message = "Selección cancelada.";
    } else {
      const from = pegs[selected], to = pegs[index];
      const disk = from[from.length - 1];
      if (to.length && to[to.length - 1] < disk) {
        message = "¡No puedes poner un disco grande sobre uno pequeño!";
        selected = null;
      } else {
        saveState();
        from.pop(); to.push(disk); moves++;
        selected = null;
        message = moves === MIN_MOVES ? "¡Perfecto! Has resuelto el reto con el mínimo de movimientos." : "Buen movimiento. Sigue así.";
        if (pegs[2].length === DISCS) {
          won = true;
          message = moves === MIN_MOVES
            ? "¡Reto perfecto! Has encontrado la solución óptima."
            : `¡Reto completado en ${moves} movimientos!`;
        }
      }
    }
    updateUI(); draw();
  }

  function undo() {
    if (!history.length || won) return;
    const prev = history.pop();
    prev.pegs.forEach((p,i) => pegs[i] = [...p]);
    moves = prev.moves; selected = null; message = "Último movimiento deshecho.";
    updateUI(); draw();
  }

  function rect(x,y,w,h,color) { ctx.fillStyle=color; ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); }
  function line(x1,y1,x2,y2,color,width=1) { ctx.strokeStyle=color; ctx.lineWidth=width; ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke(); }
  function text(str,x,y,size,color,align="left") {
    ctx.font = `bold ${size}px monospace`; ctx.textAlign=align; ctx.fillStyle="#10140e";
    ctx.fillText(str,x+2,y+2); ctx.fillStyle=color; ctx.fillText(str,x,y);
  }

  function drawBackground() {
    // Cielo y sol cálido del norte de Vietnam.
    rect(0,0,W,H,"#62b9df");
    rect(0,0,W,170,"#55b6e7");
    rect(0,145,W,90,"#f6b85d");
    rect(90,65,125,18,"#d9eddd"); rect(110,52,80,14,"#d9eddd");
    rect(700,75,150,15,"#e8f0df"); rect(735,60,95,16,"#e8f0df");
    rect(405,75,150,90,"#f4c65e"); rect(430,95,100,55,"#ffd77b");

    // Karst: montañas calcáreas escalonadas.
    const peaks = [
      [0,245,80,65],[70,215,95,105],[160,240,90,75],[245,195,105,120],
      [350,225,95,90],[445,185,120,130],[565,220,95,95],[660,180,120,135],
      [780,205,105,110],[875,225,85,90]
    ];
    peaks.forEach(([x,y,w,h],i) => {
      rect(x+10,y+20,w-18,h-15,"#2e7354");
      rect(x+22,y,w-42,h-20,"#4c9560");
      rect(x+32,y+12,w-62,h-35,"#75b66b");
      rect(x+40,y+8,12,8,"#a9c987");
      rect(x+8,y+h-18,w-8,20,"#27664a");
    });
    // Arrozales en terrazas al fondo y a la derecha.
    for(let i=0;i<5;i++){
      const y=230+i*23, x=690+i*13, w=270-i*18;
      rect(x,y,w,7,i%2?"#8fbf43":"#b3cf4e");
      rect(x,y+7,w,3,"#557f37");
    }
    // Agua y reflejos.
    rect(0,275,W,150,"#3d9db0");
    for(let i=0;i<18;i++){
      const x=(i*67+23)%W, y=285+(i*29)%115;
      rect(x,y,28+(i%3)*12,2,i%2?"#8bd3ca":"#d4d69a");
    }
    // Orilla de arrozal.
    rect(0,268,960,12,"#8cb84a"); rect(0,279,960,4,"#527c3b");
    // Casa rural sobre pilotes a la derecha, tejado sencillo.
    rect(805,205,112,48,"#79502f"); rect(792,198,140,12,"#b77a3c");
    rect(800,188,126,12,"#d3a35b"); rect(812,215,98,5,"#d6b17a");
    for(let x=812;x<910;x+=22) rect(x,220,5,45,"#71472d");
    rect(790,260,150,5,"#6b4c2c");
    // Bambú y hojas.
    for(let i=0;i<5;i++){
      const x=18+i*19;
      rect(x,40,5,245,"#28633e");
      for(let y=70;y<230;y+=43) rect(x-3,y,11,3,"#9cc64b");
      rect(x+3,75+i*5,45,5,"#3c8746");
      rect(x+25,68+i*5,30,4,"#78ad4c");
    }
    // Una sola bandera vietnamita.
    rect(865,130,4,55,"#5c4931"); rect(869,132,34,22,"#d92724");
    text("★",886,149,13,"#ffdf42","center");
    // Barquita con remero y sombrero cónico.
    rect(525,302,105,7,"#75462c"); rect(538,309,80,5,"#a96a34");
    rect(570,278,5,24,"#453b2b"); rect(562,277,19,4,"#d8b45d");
    rect(562,271,20,5,"#e9d39a"); rect(568,266,8,5,"#d4a36a");
    // Lotos en el agua.
    [[735,345],[785,370],[850,350]].forEach(([x,y])=>{
      rect(x-17,y+8,34,5,"#367b43"); rect(x-5,y-3,10,10,"#ed6f91");
      rect(x-10,y,20,6,"#f5a1b4");
    });
  }

  function drawPlatform() {
    // Plataforma de madera tallada.
    rect(25,425,910,38,"#9a552d"); rect(25,425,910,7,"#e0a45b");
    for(let x=35;x<935;x+=65){
      rect(x,435,58,4,"#c17b3d"); rect(x+8,448,40,3,"#653a25");
      rect(x+25,430,3,30,"#754327");
    }
    rect(35,463,890,9,"#603b27");
    for(let x=55;x<920;x+=120) rect(x,472,16,15,"#70442a");
  }

  function drawPeg(i) {
    const x=pegX[i];
    rect(x-9,267,18,158,"#59351f"); rect(x-5,267,10,158,"#b8793b");
    rect(x-2,270,3,150,"#e4b46a");
    rect(x-112,414,224,18,"#633b25"); rect(x-108,414,216,7,"#d18b43");
    rect(x-104,423,208,5,"#8a502b");
    for(let dx=-85;dx<=85;dx+=34) rect(x+dx,417,15,3,"#e5b35d");
  }

  function drawDisk(disk, x, y, selectedDisk=false) {
    const w=diskWidths[disk-1], h=diskH;
    const c=wood[disk-1];
    const left=x-w/2;
    if(selectedDisk){ rect(left-5,y-5,w+10,h+10,"#d9ef75"); }
    rect(left,y,w,h,"#3e2a1c");
    rect(left+3,y+2,w-6,h-4,c);
    rect(left+8,y+5,w-16,4,disk%2?"#f0ca88":"#d99b52");
    rect(left+7,y+h-6,w-14,3,"#5b3324");
    for(let k=left+14;k<left+w-12;k+=23) rect(k,y+12,9,2,"#e0ad68");
    rect(x-3,y+4,6,3,"#f2d39b");
  }

  function drawBoard() {
    pegs.forEach((stack,i)=>{
      drawPeg(i);
      stack.forEach((disk,j)=>{
        const y=baseY-(j+1)*diskH;
        drawDisk(disk,pegX[i],y,selected===i && j===stack.length-1);
      });
      // Labels under each tower.
      text(["ORIGEN","APOYO","DESTINO"][i],pegX[i],495,12,"#f3d28a","center");
    });
    if(selected!==null){
      rect(pegX[selected]-44,250,88,5,"#d6ef70");
    }
  }

  function draw() {
    ctx.clearRect(0,0,W,H);
    drawBackground();
    drawPlatform();
    drawBoard();
    if(won){
      rect(210,160,540,95,"#101a12");
      rect(216,166,528,83,"#d2a84e");
      rect(221,171,518,73,"#122016");
      text("¡RETO COMPLETADO!",480,199,24,"#ffda67","center");
      text("COORDENADAS DESBLOQUEADAS",480,228,15,"#f4efd9","center");
    }
  }

  canvas.addEventListener("click", ev => {
    const r=canvas.getBoundingClientRect();
    const x=(ev.clientX-r.left)*W/r.width;
    const index=pegX.reduce((best,px,i)=>Math.abs(px-x)<Math.abs(pegX[best]-x)?i:best,0);
    tryPeg(index);
  });
  restartBtn.addEventListener("click",reset);
  undoBtn.addEventListener("click",undo);
  window.addEventListener("keydown",ev=>{
    if(ev.key==="Escape" && selected!==null){ selected=null; message="Selección cancelada."; updateUI(); draw(); }
  });

  reset();
})(); 
