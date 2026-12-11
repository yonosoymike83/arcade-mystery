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
  const scene = new Image();
  scene.src = "vietnam-scene.png";
  scene.onload = () => draw();
  const pegs = [[], [], []];
  const pegX = [235, 480, 725];
  const baseY = 548;
  const diskH = 25;
  const diskWidths = [92, 122, 152, 182, 212];
  const wood = ["#e2c18a", "#bd8950", "#9a6338", "#75452c", "#c18a4d"];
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
    if (scene.complete && scene.naturalWidth) {
      ctx.drawImage(scene, 0, 0, W, H);
      // Suave sombra detrás de la zona de juego para separar las piezas del paisaje.
      const shade = ctx.createLinearGradient(0, 350, 0, 570);
      shade.addColorStop(0, "rgba(8,20,13,0)");
      shade.addColorStop(1, "rgba(8,16,10,.35)");
      ctx.fillStyle = shade; ctx.fillRect(0, 350, W, 220);
    } else {
      rect(0,0,W,H,"#4d9eae"); rect(0,0,W,350,"#65b9df");
      rect(0,350,W,290,"#286f65");
    }
  }

  function drawPlatform() {
    // La tarima de madera forma parte del escenario ilustrado.
  }

  function drawPeg(i) {
    const x=pegX[i], top=390, bottom=baseY+2;
    // Poste de madera tallada, con bisel y reflejo cálido.
    rect(x-12,top+5,24,bottom-top,"#4b2d1d");
    rect(x-8,top,16,bottom-top,"#9a6135");
    rect(x-5,top+3,4,bottom-top-8,"#d9a565");
    rect(x+5,top+4,3,bottom-top-8,"#613a25");
    rect(x-18,top-5,36,9,"#6b4329");
    rect(x-15,top-7,30,4,"#e0b56d");
    // Base metálica y pequeños remaches.
    rect(x-20,bottom-5,40,9,"#553522");
    rect(x-17,bottom-7,34,4,"#d29a51");
    rect(x-13,bottom-4,3,3,"#f1d28d"); rect(x+10,bottom-4,3,3,"#f1d28d");
  }

  function drawDisk(disk, x, y, selectedDisk=false) {
    const w=diskWidths[disk-1], h=diskH, left=x-w/2;
    const tones=["#e6c58e","#c8955c","#a87345","#805033","#c18a50"];
    if(selectedDisk){
      ctx.shadowColor="#d8ef79"; ctx.shadowBlur=18;
    }
    // Sombra y cuerpo con perfil biselado.
    rect(left+5,y+h-1,w-10,6,"rgba(18,16,10,.45)");
    rect(left+2,y+4,w-4,h-2,"#4d3020");
    rect(left,y+2,w,h-5,tones[disk-1]);
    rect(left+7,y+4,w-14,4,"#f0d5a1");
    rect(left+8,y+h-5,w-16,3,"#6b4129");
    rect(left+5,y+7,4,h-12,"#f3d9a7");
    rect(left+w-9,y+7,4,h-12,"#75472b");
    for(let k=left+17;k<left+w-14;k+=27){
      rect(k,y+12,13,2,"rgba(83,48,25,.55)");
      rect(k+5,y+15,7,1,"rgba(246,211,151,.55)");
    }
    // Pequeño medallón central, como pieza de puzzle artesanal.
    rect(x-5,y+8,10,7,"#e6c17d"); rect(x-2,y+10,4,3,"#7d4a2b");
    ctx.shadowBlur=0;
    if(selectedDisk){rect(left-4,y-8,w+8,3,"#d8ef79");}
  }

  function drawBoard() {
    pegs.forEach((stack,i)=>{
      drawPeg(i);
      stack.forEach((disk,j)=>{
        const y=baseY-(j+1)*diskH;
        drawDisk(disk,pegX[i],y,selected===i && j===stack.length-1);
      });
      // Labels under each tower.
      text(["ORIGEN","APOYO","DESTINO"][i],pegX[i],612,12,"#fff0c8","center");
    });
    if(selected!==null){
      rect(pegX[selected]-48,378,96,5,"#d6ef70");
    }
  }

  function draw() {
    ctx.clearRect(0,0,W,H);
    drawBackground();
    drawPlatform();
    drawBoard();
    if(won){
      rect(155,245,650,112,"#101a12");
      rect(161,251,638,100,"#d2a84e");
      rect(166,256,628,90,"#122016");
      text("¡RETO COMPLETADO!",480,292,24,"#ffda67","center");
      text("COORDENADAS DESBLOQUEADAS",480,325,15,"#f4efd9","center");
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
