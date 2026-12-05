const cv=document.getElementById('world'),ctx=cv.getContext('2d'),atlas=new Image();atlas.src='assets/atlas.png';ctx.imageSmoothingEnabled=false;const $=id=>document.getElementById(id);
const src={shepherd:[0,0],wolf:[144,0],goat:[0,48],cabbage:[144,48],boat:[192,48],dock:[240,48],grass:[0,96],water:[48,96],tree:[96,96],flower:[144,96],rock:[192,96],tuft:[240,96],bush:[0,144],water2:[48,144],rock2:[96,144]};
let side={shepherd:'A',wolf:'A',goat:'A',cabbage:'A'},who='none',moves=0,busy=false,won=false,boatX=70,boatTarget=70,ride=null,sailing=false,sceneTime=0,attack=null;
const coords={A:{shepherd:[18,64],wolf:[23,111],goat:[19,164],cabbage:[22,218]},B:{shepherd:[190,64],wolf:[174,111],goat:[177,164],cabbage:[180,218]}};
function blit(key,x,y,w=40,h=42,frame=0){
 const [sx,sy]=src[key],step=(key==='shepherd'||key==='wolf'||key==='goat')?frame*48:0;
 ctx.drawImage(atlas,sx+step,sy,48,48,x,y,w,h);
}
function tile(key,x,y,w=24,h=24){const [sx,sy]=src[key];ctx.drawImage(atlas,sx,sy,48,48,x,y,w,h)}
function render(t){
 sceneTime=t;ctx.clearRect(0,0,240,300);
 // Grass base with varied, non-repeating patches.
 for(let y=0;y<300;y+=24)for(let x=0;x<240;x+=24)tile('grass',x,y,24,24);
 const patches=[[30,85],[48,175],[9,255],[188,105],[208,248],[130,18]];
 patches.forEach(([x,y],i)=>{if(i%2===0)tile('bush',x,y,24,24)});
 // Tufts scattered along the banks
 [[42,43],[64,100],[8,145],[51,202],[30,270],[188,52],[215,151],[197,208],[226,270]].forEach(([x,y])=>tile('tuft',x,y,12,16));
 // River: two water tiles alternate to create a living current.
 for(let y=0;y<300;y+=24)for(let x=88;x<152;x+=24){
   const variant=(Math.floor(t/520)+Math.floor(y/24)+Math.floor(x/24))%2?'water':'water2';
   tile(variant,x,y,24,24);
 }
 // Moving glints travel down the current.
 ctx.save();ctx.globalAlpha=.6;
 for(let i=0;i<8;i++){
   const yy=(i*43+(t*.025)%43)%300;
   const xx=95+((i*17)%47);
   ctx.fillStyle=i%2?'#c3f4ff':'#83dfff';ctx.fillRect(xx,yy,7+(i%3)*3,1);
 }
 ctx.restore();
 // Uneven pebble banks and individual stones
 for(let y=8;y<300;y+=25){
   const offset=(Math.floor(y/25)%2)*4;
   blit('rock2',76+offset,y,13,16);
   blit('rock2',151-offset,y+7,13,16);
 }
 [[64,104],[183,129],[66,260],[193,266]].forEach(([x,y],i)=>blit(i%2?'rock':'rock2',x,y,18,12));
 // Layered trees and shrubs, with varied sizes.
 [[2,5,39,42],[48,18,42,45],[188,18,42,44],[205,5,36,39],[8,226,40,44],[197,224,40,44]].forEach(([x,y,w,h])=>blit('tree',x,y,w,h));
 [[38,265],[188,82],[10,185],[207,180]].forEach(([x,y])=>blit('bush',x,y,25,22));
 [[47,48],[18,148],[205,65],[54,245],[220,204],[163,270]].forEach(([x,y])=>blit('flower',x,y,11,11));
 // Timber piers, with a little shadow under them.
 ctx.fillStyle='rgba(20,35,45,.28)';ctx.fillRect(64,126,31,64);ctx.fillRect(145,126,31,64);
 blit('dock',65,124,30,66);blit('dock',145,124,30,66);
 // Boat rocks gently and casts a soft shadow.
 const bob=Math.sin(t/300)*1.3;
 ctx.fillStyle='rgba(13,35,51,.25)';ctx.beginPath();ctx.ellipse(boatX+25,174,25,5,0,0,Math.PI*2);ctx.fill();
 blit('boat',boatX,136+bob,52,42);
 // Characters. Idle frame stays grounded; walking frames animate only while sailing.
 for(const k of ['shepherd','wolf','goat','cabbage']){
   let x,y,frame=0;
   if(sailing&&(k==='shepherd'||k===ride)){
     x=boatX+(k==='shepherd'?7:26);y=132+bob;
     frame=Math.floor(t/180)%3;
   } else [x,y]=coords[side[k]][k];
   if(attack===k)frame=Math.floor(t/100)%3;
   blit(k,x,y,k==='cabbage'?34:40,k==='cabbage'?34:42,frame);
 }
 // Simple visual attack effects, kept inside the scene.
 if(attack){
   const target=attack==='wolf'?[coords[side.goat].goat[0]+22,coords[side.goat].goat[1]+4]:[coords[side.cabbage].cabbage[0]+18,coords[side.cabbage].cabbage[1]+8];
   ctx.font='bold 14px monospace';ctx.fillStyle='#fff4a8';ctx.fillText('✦',target[0]+Math.sin(t/70)*3,target[1]-Math.abs(Math.sin(t/90))*8);
 }
 requestAnimationFrame(render);
}
function msg(speaker,text){$('speaker').textContent=speaker;$('message').textContent=text}
function ui(){$('moves').textContent=moves;$('status').textContent=won?'ACERTIJO RESUELTO':side.shepherd==='A'?'ENCUENTRA LA SOLUCIÓN':'¡CRUZA EL RÍO!';document.querySelectorAll('.choice').forEach(b=>b.classList.toggle('selected',b.dataset.who===who))}
function peril(){if(side.wolf===side.goat&&side.shepherd!==side.wolf)return'wolf';if(side.goat===side.cabbage&&side.shepherd!==side.goat)return'goat';return null}
function modal(icon,title,text,success=false){$('icon').textContent=icon;$('title').textContent=title;$('detail').textContent=text;$('again').textContent=success?'CONTINUAR':'REINTENTAR';$('again').dataset.success=success?'1':'0';$('modal').classList.remove('hidden')}
function cross(){
 if(busy||won)return;let from=side.shepherd,to=from==='A'?'B':'A';
 if(who!=='none'&&side[who]!==from){msg('¡ATENCIÓN!','Ese acompañante está en la otra orilla.');return}
 busy=true;$('cross').disabled=true;
 msg('¡EN MARCHA!',who==='none'?'El pastor sube a la barca.':`El pastor ayuda a subir a ${who==='wolf'?'el lobo':who==='goat'?'la cabra':'la lechuga'}.`);
 ride=who==='none'?null:who;sailing=true;let start=boatX;boatTarget=to==='A'?70:128;let began=performance.now();
 function travel(now){
  let p=Math.min(1,(now-began)/1550);boatX=start+(boatTarget-start)*(p*p*(3-2*p));
  if(p<1)requestAnimationFrame(travel);
  else{
   side.shepherd=to;if(who!=='none')side[who]=to;ride=null;sailing=false;boatX=boatTarget;moves++;busy=false;$('cross').disabled=false;
   let d=peril();
   if(d==='wolf'){
    attack='wolf';msg('¡PELIGRO!','El lobo se abalanza sobre la cabra.');
    setTimeout(()=>{modal('🐺','¡EL LOBO SE COMIÓ A LA CABRA!','Has dejado al lobo y a la cabra solos.');attack=null},950);
   }else if(d==='goat'){
    attack='goat';msg('¡PELIGRO!','La cabra empieza a mordisquear la lechuga...');
    setTimeout(()=>{modal('🐐','¡LA CABRA SE COMIÓ LA LECHUGA!','Has dejado a la cabra sola con la lechuga.');attack=null},950);
   }else if(['wolf','goat','cabbage'].every(k=>side[k]==='B')){
    won=true;msg('¡MISIÓN CUMPLIDA!','Todos han llegado sanos y salvos a la otra orilla.');
    setTimeout(()=>modal('🏆','¡ACERTIJO RESUELTO!','Has conseguido cruzar el río sin perder a nadie.',true),400);
   }else msg('CRUCE COMPLETADO','La barca ha llegado. Elige el siguiente acompañante.');
   who='none';ui();
  }
 }
 requestAnimationFrame(travel);
}
function reset(){side={shepherd:'A',wolf:'A',goat:'A',cabbage:'A'};who='none';moves=0;busy=false;won=false;ride=null;sailing=false;attack=null;boatX=70;boatTarget=70;$('modal').classList.add('hidden');$('cross').disabled=false;msg('DIARIO DEL VIAJERO','El pastor debe llevar a todos a la otra orilla. La barca solo puede transportar al pastor y a un acompañante.');ui()}
document.querySelectorAll('.choice').forEach(b=>b.addEventListener('click',()=>{if(busy||won)return;who=b.dataset.who;ui();msg('SELECCIÓN',who==='none'?'El pastor cruzará solo.':`Has elegido ${who==='wolf'?'el lobo':who==='goat'?'la cabra':'la lechuga'}.`)}));
$('cross').addEventListener('click',cross);$('reset').addEventListener('click',reset);
$('again').addEventListener('click',()=>{let ok=$('again').dataset.success==='1';$('modal').classList.add('hidden');if(!ok)reset();else msg('¡ENHORABUENA!','Aquí podremos mostrar las coordenadas del Mystery Cache.')});
atlas.onload=()=>requestAnimationFrame(render);ui();
