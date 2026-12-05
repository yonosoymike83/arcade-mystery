const cv=document.getElementById('world'),ctx=cv.getContext('2d'),atlas=new Image();atlas.src='assets/atlas.png';ctx.imageSmoothingEnabled=false;const $=id=>document.getElementById(id);
const src={shepherd:[0,0],wolf:[96,0],goat:[0,32],cabbage:[96,32],boat:[128,32],grass:[0,64],water:[32,64],tree:[64,64],flower:[96,64],rock:[128,64],dock:[160,64]};
let side={shepherd:'A',wolf:'A',goat:'A',cabbage:'A'},who='none',moves=0,busy=false,won=false,anim=0,boatX=70,boatTarget=70,ride=null,sailing=false;
const coords={A:{shepherd:[20,65],wolf:[27,112],goat:[24,163],cabbage:[24,215]},B:{shepherd:[194,65],wolf:[177,112],goat:[181,163],cabbage:[184,215]}};
function blit(key,x,y,w=32,h=32,frame=0){let [sx,sy]=src[key];if(key==='shepherd'||key==='wolf'||key==='goat')sx+=frame*32;ctx.drawImage(atlas,sx,sy,32,32,x,y,w,h)}
function tile(key,x,y,w=16,h=16){let [sx,sy]=src[key];ctx.drawImage(atlas,sx,sy,32,32,x,y,w,h)}
function render(t){anim=t;ctx.clearRect(0,0,240,300);
 // grass base and speckle tiles
 for(let y=0;y<300;y+=16)for(let x=0;x<240;x+=16)tile('grass',x,y,16,16);
 // river with animated shimmering tile strip
 for(let y=0;y<300;y+=16)for(let x=88;x<152;x+=16){tile('water',x,y,16,16);ctx.globalAlpha=.22;ctx.fillStyle='#b8f1ff';ctx.fillRect(x+((Math.floor(t/240)*3)%16),y+5,7,1);ctx.globalAlpha=1}
 // rocky river banks
 for(let y=0;y<300;y+=16){tile('rock',79,y,9,16);tile('rock',152,y,9,16)}
 // decorations
 [[4,4],[207,5],[2,230],[210,235],[57,8],[182,17],[203,175],[9,180]].forEach(([x,y])=>blit('tree',x,y,30,30));
 [[48,42],[190,82],[14,148],[205,205],[55,245]].forEach(([x,y])=>blit('flower',x,y,13,13));
 [[62,86],[194,140],[68,255]].forEach(([x,y])=>blit('rock',x,y,18,14));
 // docks
 blit('dock',67,125,24,62);blit('dock',149,125,24,62);
 // boat
 blit('boat',boatX,139,42,30);
 // characters with idle/walk frames
 const frame=Math.floor(t/150)%3;
 for(let k of ['shepherd','wolf','goat','cabbage']){
  let x,y;
  if(sailing && (k==='shepherd'||k===ride)){x=boatX+(k==='shepherd'?8:20);y=137}
  else [x,y]=coords[side[k]][k];
  blit(k,x,y,k==='cabbage'?30:32,k==='cabbage'?30:32,k==='cabbage'?0:frame);
 }
 requestAnimationFrame(render)}
function msg(speaker,text){$('speaker').textContent=speaker;$('message').textContent=text}
function ui(){$('moves').textContent=moves;$('status').textContent=won?'ACERTIJO RESUELTO':side.shepherd==='A'?'ENCUENTRA LA SOLUCIÓN':'¡CRUZA EL RÍO!';document.querySelectorAll('.choice').forEach(b=>b.classList.toggle('selected',b.dataset.who===who))}
function peril(){if(side.wolf===side.goat&&side.shepherd!==side.wolf)return'wolf';if(side.goat===side.cabbage&&side.shepherd!==side.goat)return'goat';return null}
function modal(icon,title,text,success=false){$('icon').textContent=icon;$('title').textContent=title;$('detail').textContent=text;$('again').textContent=success?'CONTINUAR':'REINTENTAR';$('again').dataset.success=success?'1':'0';$('modal').classList.remove('hidden')}
function cross(){if(busy||won)return;let from=side.shepherd,to=from==='A'?'B':'A';if(who!=='none'&&side[who]!==from){msg('¡ATENCIÓN!','Ese acompañante está en la otra orilla.');return}
 busy=true;$('cross').disabled=true;msg('¡EN MARCHA!',who==='none'?'El pastor sube a la barca.':`El pastor ayuda a subir a ${who==='wolf'?'el lobo':who==='goat'?'la cabra':'la lechuga'}.`);
 ride=who==='none'?null:who;sailing=true;let start=boatX;boatTarget=to==='A'?70:128;let began=performance.now();function travel(now){let p=Math.min(1,(now-began)/1500);boatX=start+(boatTarget-start)*(p*p*(3-2*p));if(p<1)requestAnimationFrame(travel);else{side.shepherd=to;if(who!=='none')side[who]=to;ride=null;sailing=false;boatX=boatTarget;moves++;busy=false;$('cross').disabled=false;let d=peril();if(d==='wolf'){msg('¡PELIGRO!','El lobo se ha lanzado sobre la cabra.');setTimeout(()=>modal('🐺','¡EL LOBO SE COMIÓ A LA CABRA!','Has dejado al lobo y a la cabra solos.'),350)}else if(d==='goat'){msg('¡PELIGRO!','La cabra ha encontrado la lechuga...');setTimeout(()=>modal('🐐','¡LA CABRA SE COMIÓ LA LECHUGA!','Has dejado a la cabra sola con la lechuga.'),350)}else if(['wolf','goat','cabbage'].every(k=>side[k]==='B')){won=true;msg('¡MISIÓN CUMPLIDA!','Todos han llegado sanos y salvos a la otra orilla.');setTimeout(()=>modal('🏆','¡ACERTIJO RESUELTO!','Has conseguido cruzar el río sin perder a nadie.',true),350)}else msg('CRUCE COMPLETADO','La barca ha llegado. Elige el siguiente acompañante.');who='none';ui()}}requestAnimationFrame(travel)}
function reset(){side={shepherd:'A',wolf:'A',goat:'A',cabbage:'A'};who='none';moves=0;busy=false;won=false;ride=null;sailing=false;boatX=70;boatTarget=70;$('modal').classList.add('hidden');$('cross').disabled=false;msg('DIARIO DEL VIAJERO','El pastor debe llevar a todos a la otra orilla. La barca solo puede transportar al pastor y a un acompañante.');ui()}
document.querySelectorAll('.choice').forEach(b=>b.addEventListener('click',()=>{if(busy||won)return;who=b.dataset.who;ui();msg('SELECCIÓN',who==='none'?'El pastor cruzará solo.':`Has elegido ${who==='wolf'?'el lobo':who==='goat'?'la cabra':'la lechuga'}.`)}));$('cross').addEventListener('click',cross);$('reset').addEventListener('click',reset);$('again').addEventListener('click',()=>{let ok=$('again').dataset.success==='1';$('modal').classList.add('hidden');if(!ok)reset();else msg('¡ENHORABUENA!','Aquí podremos mostrar las coordenadas del Mystery Cache.')});
atlas.onload=()=>requestAnimationFrame(render);ui();