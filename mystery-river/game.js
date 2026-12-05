const $ = id => document.getElementById(id);
const actors = ["wolf","goat","cabbage"];
let side = {shepherd:"A", wolf:"A", goat:"A", cabbage:"A"};
let moves = 0, passenger = "none", busy = false;

const labels = {wolf:"el lobo", goat:"la cabra", cabbage:"la lechuga"};
const actorEls = Object.fromEntries(["shepherd",...actors].map(k=>[k,$(k)]));
const positions = {
  A:{shepherd:[7,39],wolf:[16,55],goat:[7,68],cabbage:[21,75]},
  B:{shepherd:[83,39],wolf:[74,55],goat:[83,68],cabbage:[69,75]}
};
function placeActors(){
  for(const key of ["shepherd",...actors]){
    const [x,y]=positions[side[key]];
    actorEls[key].style.left=x+"%"; actorEls[key].style.top=y+"%";
  }
  $("boat").style.left=side.shepherd==="A"?"30%":"57%";
}
function setMessage(text,speaker="DIARIO DEL VIAJERO"){
  $("message").textContent=text; $("speaker").textContent=speaker;
}
function update(){
  $("moves").textContent=moves;
  $("status").textContent=side.shepherd==="A"?"ENCUENTRA LA SOLUCIÓN":"¡CRUZA EL RÍO!";
  document.querySelectorAll(".choice").forEach(b=>b.classList.toggle("selected",b.dataset.passenger===passenger));
}
function unsafe(){
  if(side.wolf===side.goat && side.shepherd!==side.wolf) return "wolf";
  if(side.goat===side.cabbage && side.shepherd!==side.goat) return "goat";
  return null;
}
function showResult(icon,title,text,kind){
  $("resultIcon").textContent=icon; $("resultTitle").textContent=title; $("resultText").textContent=text;
  $("continue").textContent=kind==="win"?"VER RECOMPENSA":"VOLVER A INTENTAR";
  $("overlay").classList.remove("hidden");
  $("continue").dataset.kind=kind;
}
function cross(){
  if(busy)return;
  const from=side.shepherd, to=from==="A"?"B":"A";
  if(passenger!=="none" && side[passenger]!==from){
    setMessage("Ese acompañante no está en esta orilla. Acércate primero a él.","¡NO PUEDES HACER ESO!");
    return;
  }
  busy=true;
  $("cross").disabled=true;
  setMessage(passenger==="none"?"El pastor cruza solo al otro lado...":`El pastor y ${labels[passenger]} cruzan el río...`,"¡EN MARCHA!");
  side.shepherd=to;
  if(passenger!=="none") side[passenger]=to;
  moves++;
  $("boat").classList.add("sailing");
  placeActors(); update();
  setTimeout(()=>{
    const danger=unsafe();
    busy=false; $("cross").disabled=false; $("boat").classList.remove("sailing");
    if(danger==="wolf"){
      actorEls.wolf.classList.add("eating"); actorEls.goat.classList.add("eating");
      showResult("🐺","¡Oh, no!","Has dejado al lobo a solas con la cabra. El lobo se ha comido a la cabra.","fail");
    }else if(danger==="goat"){
      actorEls.goat.classList.add("eating"); actorEls.cabbage.classList.add("eating");
      showResult("🐐","¡Vaya desastre!","Has dejado a la cabra a solas con la lechuga. ¡Se la ha comido!","fail");
    }else if(["wolf","goat","cabbage"].every(k=>side[k]==="B")){
      $("sparkle").style.display="block";
      showResult("🏆","¡MISIÓN CUMPLIDA!","¡Lo has conseguido! El pastor, el lobo, la cabra y la lechuga están a salvo en la otra orilla.","win");
    }else{
      setMessage("Bien hecho. Observa quién se queda en cada orilla antes de volver a cruzar.","CRUCE COMPLETADO");
    }
    passenger="none"; update();
  },1150);
}
function reset(){
  side={shepherd:"A",wolf:"A",goat:"A",cabbage:"A"};moves=0;passenger="none";busy=false;
  actorEls.wolf.classList.remove("eating");actorEls.goat.classList.remove("eating");$("sparkle").style.display="none";
  $("overlay").classList.add("hidden");$("cross").disabled=false;
  placeActors();update();
  setMessage("El pastor debe llevar al lobo, la cabra y la lechuga hasta la otra orilla. La barca solo puede transportar al pastor y a uno de ellos.");
}
document.querySelectorAll(".choice").forEach(b=>b.addEventListener("click",()=>{if(!busy){passenger=b.dataset.passenger;update();}}));
$("cross").addEventListener("click",cross);
$("reset").addEventListener("click",reset);
$("continue").addEventListener("click",()=>{
  const kind=$("continue").dataset.kind;
  $("overlay").classList.add("hidden");
  actorEls.wolf.classList.remove("eating");actorEls.goat.classList.remove("eating");
  if(kind==="win"){
    setMessage("Has demostrado tu ingenio. En la siguiente versión, aquí aparecerán las coordenadas del Mystery Cache.","¡ENHORABUENA!");
    $("status").textContent="ACERTIJO RESUELTO";
  }else reset();
});
placeActors();update();
