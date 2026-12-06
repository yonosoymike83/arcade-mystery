const cv=document.getElementById('world'),ctx=cv.getContext('2d'),atlas=new Image();atlas.src='assets/atlas.png';ctx.imageSmoothingEnabled=false;const ATLAS_SCALE=4;const $=id=>document.getElementById(id);

const src={shepherd:[0,0],wolf:[144,0],goat:[0,48],cabbage:[144,48],boat:[192,48],dock:[240,48],grass:[0,96],water:[48,96],tree:[96,96],flower:[144,96],rock:[192,96],tuft:[240,96],bush:[0,144],water2:[48,144],rock2:[96,144]};
let side={shepherd:'A',wolf:'A',goat:'A',cabbage:'A'},who='none',moves=0,busy=false,won=false;
let boatX=70,boatTarget=70,sceneTime=0,attack=null,crossing=null;

const coords={
 A:{shepherd:[10,55],wolf:[10,115],goat:[10,175],cabbage:[43,230]},
 B:{shepherd:[185,55],wolf:[185,115],goat:[185,175],cabbage:[158,230]}
};

function blit(key,x,y,w=40,h=42,frame=0){
 const [sx,sy]=src[key],step=(key==='shepherd'||key==='wolf'||key==='goat')?frame*48:0;
 const s=ATLAS_SCALE;
 ctx.drawImage(atlas,(sx+step)*s,sy*s,48*s,48*s,x,y,w,h);
}
function tile(key,x,y,w=24,h=24){
 const [sx,sy]=src[key],s=ATLAS_SCALE;
 ctx.drawImage(atlas,sx*s,sy*s,48*s,48*s,x,y,w,h);
}
function clamp01(v){return Math.max(0,Math.min(1,v))}
function smooth(v){v=clamp01(v);return v*v*(3-2*v)}
function lerp(a,b,p){return a+(b-a)*p}

function actorSize(k){
 if(crossing&&(k==='shepherd'||k===crossing.passenger))return [23,27];
 if(k==='shepherd')return [29,35];
 if(k==='wolf')return [30,33];
 if(k==='cabbage')return [22,22];
 return [25,30];
}
function boatSeat(k){
 // Two passengers sit side-by-side, with a clear gap between their sprites.
 // The shepherd sits towards the stern; the companion sits towards the bow.
 return k==='shepherd'?[boatX+7,143]:[boatX+34,143];
}
function actorPosition(k,t){
 if(!crossing)return coords[side[k]][k];
 const c=crossing;
 const [bw,bh]=actorSize(k);
 const seat=boatSeat(k);
 const inBoat=(k==='shepherd'||k===c.passenger);
 if(!inBoat)return coords[side[k]][k];

 if(c.phase==='boarding'){
   const p=smooth((t-c.phaseStart)/c.duration);
   const from=coords[c.from][k];
   return [lerp(from[0],seat[0],p),lerp(from[1],seat[1],p)];
 }
 if(c.phase==='sailing')return seat;
 if(c.phase==='landing'){
   const p=smooth((t-c.phaseStart)/c.duration);
   const to=coords[c.to][k];
   return [lerp(seat[0],to[0],p),lerp(seat[1],to[1],p)];
 }
 return seat;
}
function drawWake(t){
 if(!crossing||crossing.phase!=='sailing')return;
 const dir=crossing.to==='B'?1:-1;
 const strength=Math.sin(Math.PI*clamp01((t-crossing.phaseStart)/crossing.duration));
 ctx.save();
 ctx.globalAlpha=.16+.18*strength;
 ctx.strokeStyle='#e2f8ff';ctx.lineWidth=1.2;
 for(let i=0;i<3;i++){
   const yy=155+i*8+Math.sin(t/130+i)*2;
   const tailX=boatX+(dir>0?-7:57);
   ctx.beginPath();
   ctx.moveTo(tailX,yy);
   ctx.quadraticCurveTo(tailX+(dir>0?-5:5),yy-4,tailX+(dir>0?-10:10),yy);
   ctx.stroke();
 }
 ctx.restore();
}
function updateCrossing(t){
 if(!crossing)return;
 const c=crossing;
 const p=clamp01((t-c.phaseStart)/c.duration);
 if(c.phase==='boarding'){
   if(p>=1){
     c.phase='sailing';c.phaseStart=t;c.duration=1850;
   }
 }else if(c.phase==='sailing'){
   const eased=smooth(p);
   boatX=lerp(c.startX,c.endX,eased);
   if(p>=1){
     boatX=c.endX;c.phase='landing';c.phaseStart=t;c.duration=420;
   }
 }else if(c.phase==='landing'&&p>=1){
   finishCrossing();
 }
}
function drawBoat(t){
 const bob=crossing&&crossing.phase==='sailing'?Math.sin(t/155)*1.1:Math.sin(t/300)*.65;
 const tilt=crossing&&crossing.phase==='sailing'?Math.sin(t/230)*.018:0;
 drawWake(t);
 ctx.save();
 const cx=boatX+26,cy=158+bob;
 ctx.translate(cx,cy);ctx.rotate(tilt);
 ctx.fillStyle='rgba(13,35,51,.25)';
 ctx.beginPath();ctx.ellipse(0,19,25,4,0,0,Math.PI*2);ctx.fill();
 blit('boat',-28,-23,56,45);
 // Soft highlight on the gunwale to make the boat read as a single vessel.
 ctx.globalAlpha=.28;ctx.strokeStyle='#f7d49b';ctx.lineWidth=1;
 ctx.beginPath();ctx.moveTo(-20,-14);ctx.quadraticCurveTo(0,-23,20,-14);ctx.stroke();
 ctx.restore();
}
function render(t){
 sceneTime=t;updateCrossing(t);
 ctx.clearRect(0,0,240,300);

 // Grass base with varied, non-repeating patches.
 for(let y=0;y<300;y+=24)for(let x=0;x<240;x+=24)tile('grass',x,y,24,24);
 const patches=[[48,88],[4,145],[55,202],[8,278],[190,88],[210,145],[186,202],[205,278]];
 patches.forEach(([x,y],i)=>{if(i%2===0)tile('bush',x,y,22,20)});
 [[4,45],[57,54],[4,118],[66,154],[4,210],[62,278],[192,45],[220,80],[224,154],[194,210],[220,278]].forEach(([x,y])=>tile('tuft',x,y,10,14));

 // River animation.
 for(let y=0;y<300;y+=24)for(let x=88;x<152;x+=24){
   const variant=(Math.floor(t/520)+Math.floor(y/24)+Math.floor(x/24))%2?'water':'water2';
   tile(variant,x,y,24,24);
 }
 ctx.save();ctx.globalAlpha=.6;
 for(let i=0;i<8;i++){
   const yy=(i*43+(t*.025)%43)%300,xx=95+((i*17)%47);
   ctx.fillStyle=i%2?'#c3f4ff':'#83dfff';ctx.fillRect(xx,yy,7+(i%3)*3,1);
 }
 ctx.restore();

 // Pebble banks and scenery.
 for(let y=8;y<300;y+=31){
   const offset=(Math.floor(y/31)%2)*3;
   blit('rock2',78+offset,y,10,13);
   blit('rock2',152-offset,y+11,10,13);
 }
 [[57,92],[8,145],[61,205],[193,92],[221,145]].forEach(([x,y],i)=>blit(i%2?'rock':'rock2',x,y,13,10));
 [[2,5,39,42],[48,7,37,40],[198,5,38,42],[202,258,36,37],[2,258,36,37]].forEach(([x,y,w,h])=>blit('tree',x,y,w,h));
 [[4,220],[210,220]].forEach(([x,y])=>blit('bush',x,y,22,20));
 [[45,42],[6,154],[226,184],[208,235],[60,276],[170,270]].forEach(([x,y])=>blit('flower',x,y,10,10));

 // Wooden piers.
 function pier(x,y,w,h){
   ctx.fillStyle='rgba(12,27,39,.38)';ctx.fillRect(x+4,y+5,w,h);
   ctx.fillStyle='#42291f';ctx.fillRect(x,y,w,h);
   ctx.fillStyle='#70452b';ctx.fillRect(x+1,y+1,4,h-2);ctx.fillRect(x+w-5,y+1,4,h-2);
   ctx.fillStyle='#d6a36a';ctx.fillRect(x+2,y+2,2,h-4);ctx.fillRect(x+w-4,y+2,2,h-4);
   const plankH=11;
   for(let py=y+4;py<y+h-3;py+=plankH){
     ctx.fillStyle='#a96837';ctx.fillRect(x+5,py,w-10,plankH-1);
     ctx.fillStyle='#d89a5c';ctx.fillRect(x+6,py+1,w-12,2);
     ctx.fillStyle='#75472d';ctx.fillRect(x+6,py+plankH-2,w-12,1);
     ctx.fillStyle='#e7b778';ctx.fillRect(x+10,py+4,Math.max(4,w-21),1);
     ctx.fillStyle='#49372b';ctx.fillRect(x+7,py+3,2,2);ctx.fillRect(x+w-9,py+3,2,2);
     ctx.fillStyle='#d9c29a';ctx.fillRect(x+7,py+3,1,1);ctx.fillRect(x+w-9,py+3,1,1);
   }
   ctx.fillStyle='#4a2d20';ctx.fillRect(x+1,y+1,w-2,3);ctx.fillRect(x+1,y+h-4,w-2,3);
   ctx.fillStyle='#d7a66c';ctx.fillRect(x+3,y+2,w-6,1);
 }
 pier(65,124,31,66);pier(144,124,31,66);

 // Boat is drawn before its passengers so they appear seated inside it.
 drawBoat(t);

 // Characters: on the shore normally, or carefully arranged inside the boat.
 for(const k of ['shepherd','wolf','goat','cabbage']){
   let [x,y]=actorPosition(k,t),frame=0;
   const [w,h]=actorSize(k);
   if(crossing&&(k==='shepherd'||k===crossing.passenger)){
     if(crossing.phase==='boarding'||crossing.phase==='landing')frame=1;
     else frame=Math.floor(t/260)%2===0?0:1;
   }
   if(attack===k)frame=Math.floor(t/100)%3;
   blit(k,x,y,w,h,frame);
 }

 // Small water ripples around the hull during the crossing.
 if(crossing&&crossing.phase==='sailing'){
   const p=clamp01((t-crossing.phaseStart)/crossing.duration);
   ctx.save();ctx.globalAlpha=.35;
   for(let i=0;i<4;i++){
     const sideX=boatX+(i%2?53:-3);
     const yy=148+i*8+Math.sin(t/120+i)*2;
     ctx.strokeStyle='#d5f7ff';ctx.lineWidth=1;
     ctx.beginPath();ctx.ellipse(sideX,yy,3+Math.sin(t/100+i)*1.2,2,0,0,Math.PI*2);ctx.stroke();
   }
   ctx.restore();
 }

 // Attack effects.
 if(attack){
   const target=attack==='wolf'?[coords[side.goat].goat[0]+22,coords[side.goat].goat[1]+4]:[coords[side.cabbage].cabbage[0]+18,coords[side.cabbage].cabbage[1]+8];
   ctx.font='bold 14px monospace';ctx.fillStyle='#fff4a8';
   ctx.fillText('✦',target[0]+Math.sin(t/70)*3,target[1]-Math.abs(Math.sin(t/90))*8);
 }
 requestAnimationFrame(render);
}

function msg(speaker,text){$('speaker').textContent=speaker;$('message').textContent=text}
function ui(){
 $('moves').textContent=moves;
 $('status').textContent=won?'ACERTIJO RESUELTO':side.shepherd==='A'?'ENCUENTRA LA SOLUCIÓN':'¡CRUZA EL RÍO!';
 document.querySelectorAll('.choice').forEach(b=>b.classList.toggle('selected',b.dataset.who===who));
}
function peril(){
 if(side.wolf===side.goat&&side.shepherd!==side.wolf)return'wolf';
 if(side.goat===side.cabbage&&side.shepherd!==side.goat)return'goat';
 return null;
}
function modal(icon,title,text,success=false){
 $('icon').textContent=icon;$('title').textContent=title;$('detail').textContent=text;
 $('again').textContent=success?'CONTINUAR':'REINTENTAR';$('again').dataset.success=success?'1':'0';
 $('modal').classList.remove('hidden');
}
function finishCrossing(){
 const c=crossing;
 side.shepherd=c.to;
 if(c.passenger!=='none')side[c.passenger]=c.to;
 boatX=c.endX;crossing=null;busy=false;moves++;
 $('cross').disabled=false;
 const d=peril();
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
function cross(){
 if(busy||won)return;
 const from=side.shepherd,to=from==='A'?'B':'A';
 if(who!=='none'&&side[who]!==from){
   msg('¡ATENCIÓN!','Ese acompañante está en la otra orilla.');return;
 }
 busy=true;$('cross').disabled=true;
 const passenger=who;
 msg('¡EN MARCHA!',passenger==='none'?'El pastor sube a la barca.':`El pastor ayuda a subir a ${passenger==='wolf'?'el lobo':passenger==='goat'?'la cabra':'la lechuga'}.`);
 // Start/end boat positions align with the two piers. The boat stays within the river corridor.
 const startX=from==='A'?70:118;
 const endX=to==='A'?70:118;
 boatX=startX;
 crossing={phase:'boarding',phaseStart:performance.now(),duration:420,from,to,passenger,startX,endX};
}
function reset(){
 side={shepherd:'A',wolf:'A',goat:'A',cabbage:'A'};
 who='none';moves=0;busy=false;won=false;attack=null;crossing=null;
 boatX=70;boatTarget=70;
 $('modal').classList.add('hidden');$('cross').disabled=false;
 msg('DIARIO DEL VIAJERO','El pastor debe llevar a todos a la otra orilla. La barca solo puede transportar al pastor y a un acompañante.');
 ui();
}
document.querySelectorAll('.choice').forEach(b=>b.addEventListener('click',()=>{
 if(busy||won)return;
 who=b.dataset.who;ui();
 msg('SELECCIÓN',who==='none'?'El pastor cruzará solo.':`Has elegido ${who==='wolf'?'el lobo':who==='goat'?'la cabra':'la lechuga'}.`);
}));
$('cross').addEventListener('click',cross);$('reset').addEventListener('click',reset);
$('again').addEventListener('click',()=>{
 const ok=$('again').dataset.success==='1';$('modal').classList.add('hidden');
 if(!ok)reset();else msg('¡ENHORABUENA!','Aquí podremos mostrar las coordenadas del Mystery Cache.');
});
atlas.onload=()=>requestAnimationFrame(render);
ui();
