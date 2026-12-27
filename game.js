"use strict";
/* RUA BRAVA — Porto sem Lei · JWJ Produções · beat'em up em canvas */
const cv=document.getElementById('cv'),ctx=cv.getContext('2d');
let W=844,H=390,DPR=1;
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*DPR;cv.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0);}
addEventListener('resize',resize);resize();
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, rnd=(a,b)=>a+Math.random()*(b-a), irnd=(a,b)=>Math.floor(rnd(a,b+1));
const TAU=Math.PI*2;
function seeded(n){let s=n*9301+49297;return()=>{s=(s*9301+49297)%233280;return s/233280;};}

/* ---------- dados ---------- */
const POSE={idle:0,idle2:1,walk1:2,walk2:3,jump:4,crouch:5,block:6,punch:7,kick:8,special:9,airkick:10,hurt:11,sweep:12,down:13,getup:14,win:15};
const CHARS={
 maya:{id:'maya',name:'MAYA FERRAZ',role:'Ex-estivadora · capoeira e muay thai',color:'#22c55e',hp:100,speed:265,punch:9,kick:16,special:26,comboT:.30,desc:'Rápida, chute forte.\nProcura o irmão Theo, que sumiu\ndepois de recusar a gangue.'},
 tales:{id:'tales',name:'TALES RIBEIRO',role:'Motoboy · boxeador amador',color:'#facc15',hp:110,speed:245,punch:11,kick:13,special:24,comboT:.24,desc:'Equilibrado, combo de socos.\nA gangue ameaçou incendiar\no bar da mãe, Dona Cida.'},
 rocco:{id:'rocco',name:'ROCCO “MONTANHA”',role:'Força bruta · ex-segurança da gangue',color:'#fb923c',hp:140,speed:205,punch:14,kick:15,special:32,comboT:.36,desc:'Lento e devastador.\nSaiu da gangue quando mandaram\ncobrar de família pobre. Redenção.'}
};
const CHAR_ORDER=['maya','tales','rocco'];
const STAGES=[
 {name:'FASE 1 · CAIS DO AMANHECER',sub:'Estivadores e marinheiros da gangue cobram “proteção” no porto.',len:2500,scene:0,
  waves:[{x:520,list:['estivador','marinheiro']},{x:1180,list:['marinheiro','estivador','marinheiro']},{x:1850,list:['estivador','marinheiro','estivador']}],barrels:[380,950,1600,2200]},
 {name:'FASE 2 · MERCADO VELHO',sub:'Açougueiros e entregadores da gangue tomaram os pontos dos feirantes.',len:2700,scene:1,
  waves:[{x:520,list:['entregador','acougueiro','entregador']},{x:1250,list:['acougueiro','entregador','acougueiro']},{x:2000,list:['entregador','acougueiro','entregador']}],barrels:[420,1050,1750,2400]},
 {name:'FASE 3 · VIADUTO DO TREM',sub:'Grafiteiros e mecânicos da gangue guardam o roubo debaixo dos trilhos.',len:2700,scene:2,
  waves:[{x:520,list:['grafiteiro','mecanico','grafiteiro']},{x:1250,list:['mecanico','grafiteiro','mecanico']},{x:2000,list:['grafiteiro','mecanico','grafiteiro']}],barrels:[420,1050,1750,2400]},
 {name:'FASE 4 · AVENIDA NEON',sub:'Seguranças de boate e patinadoras neon cobram na porta dos bares.',len:2900,scene:3,
  waves:[{x:520,list:['patinadora','seguranca','patinadora']},{x:1350,list:['seguranca','patinadora','seguranca']},{x:2150,list:['patinadora','seguranca','patinadora','seguranca']}],barrels:[420,1100,1850,2600]},
 {name:'FASE 5 · ARMAZÉM 13',sub:'Guardas e carregadores protegem a casa dos Donos da Maré. Dario espera lá dentro.',len:2600,scene:4,
  waves:[{x:520,list:['guarda','carregador','guarda']},{x:1250,list:['carregador','guarda','carregador']}],barrels:[420,1000,1650],bossX:2050}
];
/* Capangas exclusivos por fase: sprite próprio (sem recoloração dos lutadores),
   roupa/silueta próprias e um ataque com mecânica própria. */
const ENEMY_TYPES={
 estivador:{sheet:'f1-estivador',name:'ESTIVADOR',names:['Zé Gancho','Rui Carga','Beto Cais'],hp:62,speed:96,dmg:10,score:180,scale:1.04,cd:[1.25,2.0],
  atk:'gancho',atkPose:'kick',trigger:182,range:172,windup:.34,dur:.64,knock:370,dmgMul:1.35},
 marinheiro:{sheet:'f1-marinheiro',name:'MARINHEIRO',names:['Rui Maré','Nico Nó','Léo Vela'],hp:40,speed:158,dmg:6,score:150,scale:.97,cd:[.85,1.45],
  atk:'jab',atkPose:'punch',trigger:138,range:130,windup:.12,dur:.52,knock:0,dmgMul:.85,hits:2},
 acougueiro:{sheet:'f2-acougueiro',name:'AÇOUGUEIRO',names:['Beto Bandeja','Mário Corte','Sérgio Faca'],hp:70,speed:104,dmg:10,score:220,scale:1.03,cd:[1.1,1.8],
  atk:'bandeja',atkPose:'block',trigger:150,range:146,windup:.22,dur:.56,knock:310,dmgMul:1.15,blockChance:.48},
 entregador:{sheet:'f2-entregador',name:'ENTREGADOR',names:['Nilo Caixa','Caio Rota','Igor Ponto'],hp:46,speed:166,dmg:9,score:190,scale:.98,cd:[1.0,1.7],
  atk:'ombro',atkPose:'special',trigger:218,range:150,windup:.20,dur:.58,knock:330,dmgMul:1.1,dash:450},
 grafiteiro:{sheet:'f3-grafiteiro',name:'GRAFITEIRO',names:['Vini Spray','Téo Muro','Rian Cor'],hp:42,speed:150,dmg:7,score:210,scale:.97,cd:[1.15,1.9],
  atk:'spray',atkPose:'punch',trigger:355,range:360,windup:.24,dur:.56,knock:0,dmgMul:1,keep:255,projectile:true},
 mecanico:{sheet:'f3-mecanico',name:'MECÂNICO',names:['Otto Trilho','Paulo Graxa','Davi Chave'],hp:78,speed:98,dmg:12,score:260,scale:1.05,cd:[1.2,2.0],
  atk:'chave',atkPose:'kick',trigger:160,range:158,windup:.28,dur:.62,knock:345,dmgMul:1.25,poise:true},
 seguranca:{sheet:'f4-seguranca',name:'SEGURANÇA',names:['Breno Porta','Alan Terno','Fábio Ponto'],hp:82,speed:112,dmg:12,score:280,scale:1.07,cd:[1.15,1.9],
  atk:'agarrao',atkPose:'special',trigger:118,range:112,windup:.24,dur:.66,knock:440,dmgMul:1.25,throw:78},
 patinadora:{sheet:'f4-patinadora',name:'PATINADORA',names:['Luna Neon','Mia Roda','Sofia Pista'],hp:44,speed:188,dmg:9,score:230,scale:.96,cd:[.9,1.55],
  atk:'slide',atkPose:'sweep',trigger:238,range:158,windup:.18,dur:.60,knock:350,dmgMul:1.1,dash:540},
 guarda:{sheet:'f5-guarda',name:'GUARDA',names:['Reis','Moura','Pacheco'],hp:72,speed:122,dmg:11,score:270,scale:1.02,cd:[.95,1.6],
  atk:'cassetete',atkPose:'kick',trigger:158,range:154,windup:.20,dur:.54,knock:320,dmgMul:1.15,blockChance:.38},
 carregador:{sheet:'f5-carregador',name:'CARREGADOR',names:['Mauro Carga','Toni Peso','Valdir Palete'],hp:98,speed:84,dmg:14,score:340,scale:1.12,cd:[1.45,2.35],
  atk:'slam',atkPose:'special',trigger:178,range:184,windup:.42,dur:.78,knock:450,dmgMul:1.4,aoe:true}
};
const STORY={
 maya:[
  {scene:0,pose:'idle',who:'MAYA FERRAZ',text:'Theo, meu irmão, recusou pagar a “proteção” dos Donos da Maré. No dia seguinte, sumiu. Ninguém no cais viu nada — ou ninguém tem coragem de falar.'},
  {scene:1,pose:'punch',who:'MAYA FERRAZ',text:'Eu carreguei caixa nesse porto por dez anos. Conheço cada beco de Porto Bravo. Se a gangue escondeu meu irmão, vou virar a cidade do avesso até achar.'},
  {scene:4,pose:'kick',who:'MAYA FERRAZ',text:'O caminho termina no Armazém 13, onde manda Dario Velloso, o Dono do Cais. Ele vai me dizer onde está Theo. Por bem... ou por mal.'}],
 tales:[
  {scene:1,pose:'idle',who:'TALES RIBEIRO',text:'O bar da minha mãe, Dona Cida, fica no Mercado Velho há trinta anos. Ontem os Donos da Maré avisaram: ou paga, ou o bar amanhece em cinzas.'},
  {scene:3,pose:'punch',who:'TALES RIBEIRO',text:'Eu entrego lanche de dia e treino boxe de noite. Nunca quis briga com ninguém. Mas mexeram com a minha mãe — agora é pessoal.'},
  {scene:4,pose:'special',who:'TALES RIBEIRO',text:'Vou atravessar Porto Bravo e bater na porta do Armazém 13. Dario Velloso vai aprender que o bairro não está mais sozinho.'}],
 rocco:[
  {scene:4,pose:'idle',who:'ROCCO “MONTANHA”',text:'Eu fui segurança dos Donos da Maré. Cobrava de comerciante, de feirante, de quem devia. Até mandarem cobrar de uma família que não tinha nem o aluguel.'},
  {scene:0,pose:'block',who:'ROCCO “MONTANHA”',text:'Larguei a gangue naquele dia. Mas a dívida que eu tenho com Porto Bravo não se paga pedindo desculpa. Se paga desfazendo o que eu ajudei a construir.'},
  {scene:2,pose:'punch',who:'ROCCO “MONTANHA”',text:'Conheço cada armazém, cada rota, cada capanga pelo nome. E conheço Dario Velloso. Hora de o Montanha voltar — do lado certo.'}]
};
const ENDING={
 maya:[
  {scene:4,pose:'win',text:'Dario, caído entre as caixas do Armazém 13, finalmente falou: Theo estava preso no porão, vivo, esperando a família “aprender a pagar”.'},
  {scene:4,pose:'getup',text:'Maya arrebentou o cadeado com o pé de cabra. Theo saiu mancando, rindo e chorando ao mesmo tempo. “Sabia que você vinha, irmã.”'},
  {scene:0,pose:'idle',text:'No amanhecer seguinte, os estivadores voltaram ao cais sem pagar proteção a ninguém. O guindaste girou, o navio apitou, o porto respirou.'},
  {scene:1,pose:'win',text:'No Mercado Velho, os feirantes penduraram uma faixa: “PORTO BRAVO NÃO PAGA MEDO”. Maya virou lenda — e instrutora de capoeira da molecada.'},
  {scene:3,pose:'idle',text:'Theo reabriu a oficina dele na Avenida Neon. Toda sexta, ele e Maya jantam juntos. Nenhum dos dois fala daquela semana. Não precisa.'},
  {scene:0,pose:'win',text:'Os Donos da Maré acabaram. E quem quiser cobrar “proteção” em Porto Bravo de novo... vai ter que passar pela Maya Ferraz. FIM'}],
 tales:[
  {scene:4,pose:'win',text:'Dario Velloso caiu no Armazém 13 e a notícia correu Porto Bravo antes do amanhecer: os Donos da Maré tinham acabado.'},
  {scene:1,pose:'idle',text:'Dona Cida abriu o bar no horário de sempre, varreu a calçada e pendurou a placa: “HOJE O CAFÉ É POR CONTA DA CASA”. A fila dobrou a esquina.'},
  {scene:1,pose:'punch',text:'Os feirantes do Mercado Velho voltaram a montar as barracas sem olhar por cima do ombro. Ninguém mais paga para trabalhar no próprio ponto.'},
  {scene:3,pose:'idle',text:'Tales continuou motoboy de dia. Mas agora, quando passa de moto pela Avenida Neon, todo mundo acena. O bairro conhece quem defendeu o bairro.'},
  {scene:2,pose:'win',text:'Na academia, o treinador pendurou a luva dele na parede com uma plaquinha: “CAMPEÃO DE PORTO BRAVO”. Tales finge que não liga. Liga, sim.'},
  {scene:1,pose:'win',text:'E o bar da Dona Cida? Virou ponto de encontro da cidade inteira. Porque quem protege o bairro... o bairro protege de volta. FIM'}],
 rocco:[
  {scene:4,pose:'win',text:'Dario olhou para o Montanha caído no chão do Armazém 13 e riu: “Você era dos nossos.” Rocco respondeu: “Era. Esse é o problema que eu vim resolver.”'},
  {scene:4,pose:'getup',text:'Rocco entregou à polícia a lista de todos os pontos de cobrança da gangue — ele conhecia cada um, porque um dia foi ele quem cobrou.'},
  {scene:1,pose:'idle',text:'Depois, foi de porta em porta no Mercado Velho pedir desculpa. Alguns fecharam a porta. Dona Cida, não: serviu café e disse “senta, Montanha”.'},
  {scene:0,pose:'block',text:'No cais, os estivadores arranjaram trabalho para ele: carregar caixa, o serviço mais pesado do porto. Rocco aceitou sorrindo. Peso, ele aguenta.'},
  {scene:2,pose:'idle',text:'À noite, ele treina a molecada do bairro debaixo do Viaduto do Trem. A primeira lição é sempre a mesma: força sem lado certo não vale nada.'},
  {scene:0,pose:'win',text:'Porto Bravo perdoou o Montanha. E ele, enfim, conseguiu perdoar a si mesmo. Os Donos da Maré são só história — daquelas que ninguém quer repetir. FIM'}]
};

/* ---------- sprites ---------- */
const sheets={},variants={};
let loaded=0;
const SHEET_NAMES=['maya','tales','rocco','dario',...Object.values(ENEMY_TYPES).map(t=>t.sheet)];
SHEET_NAMES.forEach(n=>{const im=new Image();im.onload=()=>loaded++;im.onerror=()=>loaded++;im.src=(window.SPRITES&&window.SPRITES[n])||(n+'.png');sheets[n]=im;});
function variant(sheet,hue,sat,flash){ // só o flash branco de acerto; capanga tem sprite próprio, sem recoloração
 const key=sheet+'|flash';
 if(variants[key])return variants[key];
 const c=document.createElement('canvas');c.width=c.height=576;const g=c.getContext('2d');
 g.filter='brightness(6) saturate(0)';g.drawImage(sheets[sheet],0,0);variants[key]=c;return c;
}
let prewarmed=false;
function prewarmVariants(){
 if(prewarmed||loaded<SHEET_NAMES.length)return;prewarmed=true;
 let i=0;const step=()=>{for(let k=0;k<2&&i<SHEET_NAMES.length;k++,i++)variant(SHEET_NAMES[i],0,1,true);
  if(i<SHEET_NAMES.length)setTimeout(step,40);};
 step();
}
function drawSprite(g,sheet,pose,x,yFeet,h,flip,hue,sat,flash,alpha){
 const img=(hue||flash)?variant(sheet,hue||0,sat||1,flash):sheets[sheet];
 if(!img||(img instanceof HTMLImageElement&&!img.complete))return;
 const cell=144,sx=(pose%4)*cell,sy=Math.floor(pose/4)*cell;
 g.save();if(alpha!==undefined)g.globalAlpha=alpha;
 g.translate(x,yFeet);if(flip)g.scale(-1,1);
 g.imageSmoothingEnabled=true;
 g.drawImage(img,sx,sy,cell,cell,-h/2,-h,h,h);
 g.restore();
}

/* ---------- estado ---------- */
const SAVE_KEY='rua-brava-jwj-v1';
let save={record:0,sound:true,diff:'media',progress:null};
try{const s=JSON.parse(localStorage.getItem(SAVE_KEY));if(s)save=Object.assign(save,s);}catch(e){}
function persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));}catch(e){}}
let state='menu',stateT=0,menuIdx=0,selIdx=0,slideIdx=0,howto=false,pauseFrom=null;
let G=null; // partida
let shake=0,hitstop=0,flashRed=0,time=0;
const TEST=new URLSearchParams(location.search).has('test');
function setState(s){state=s;stateT=0;updateTouch();}
function diffMul(){return save.diff==='leve'?0.65:1;}

/* ---------- áudio sintetizado ---------- */
const AU={ctx:null,master:null,musicTimer:null,step:0,scene:-1,
 init(){if(this.ctx)return;try{this.ctx=new(window.AudioContext||window.webkitAudioContext)();this.master=this.ctx.createGain();this.master.gain.value=save.sound?0.9:0;this.master.connect(this.ctx.destination);}catch(e){}},
 resume(){this.init();if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume();},
 setSound(on){save.sound=on;persist();if(this.master)this.master.gain.value=on?0.9:0;document.getElementById('btnSound').textContent=on?'🔊':'🔇';},
 tone(f,dur,type,vol,slide,when){if(!this.ctx)return;const t=this.ctx.currentTime+(when||0);const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,slide),t+dur);g.gain.setValueAtTime(vol||.15,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+dur+.02);},
 noise(dur,vol,freq,when){if(!this.ctx)return;const t=this.ctx.currentTime+(when||0);const len=this.ctx.sampleRate*dur,buf=this.ctx.createBuffer(1,len,this.ctx.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);const src=this.ctx.createBufferSource();src.buffer=buf;const f=this.ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=freq||1200;const g=this.ctx.createGain();g.gain.value=vol||.2;src.connect(f);f.connect(g);g.connect(this.master);src.start(t);},
 sfx(name){if(!this.ctx||!save.sound)return;
  if(name==='punch'){this.noise(.08,.25,900);this.tone(140,.08,'sine',.25,60);}
  else if(name==='kick'){this.noise(.12,.3,700);this.tone(110,.14,'sine',.3,45);}
  else if(name==='swing')this.noise(.07,.07,2600);
  else if(name==='hurt'){this.tone(220,.12,'sawtooth',.12,110);}
  else if(name==='jump')this.tone(300,.16,'sine',.12,620);
  else if(name==='special'){this.noise(.4,.3,500);this.tone(90,.45,'sawtooth',.22,40);this.tone(660,.3,'square',.08,1320);}
  else if(name==='break'){this.noise(.25,.35,600);this.tone(90,.2,'triangle',.2,50);}
  else if(name==='pickup'){this.tone(660,.1,'square',.12);this.tone(990,.16,'square',.12,null,.09);}
  else if(name==='ui')this.tone(520,.07,'square',.1);
  else if(name==='select'){this.tone(523,.1,'square',.12);this.tone(784,.14,'square',.12,null,.09);this.tone(1046,.2,'square',.12,null,.18);}
  else if(name==='go'){this.tone(880,.12,'square',.14);this.tone(880,.12,'square',.14,null,.16);}
  else if(name==='ko'){this.tone(392,.16,'square',.14);this.tone(330,.16,'square',.14,null,.15);this.tone(262,.34,'square',.16,null,.3);}
  else if(name==='boss'){this.tone(98,.5,'sawtooth',.2);this.tone(104,.5,'sawtooth',.2,null,.45);this.tone(147,.7,'sawtooth',.22,null,.9);}
 },
 music(scene){ // -1 menu, 0..4 fases, 9 final
  if(this.scene===scene&&this.musicTimer)return;this.scene=scene;
  if(this.musicTimer){clearInterval(this.musicTimer);this.musicTimer=null;}
  if(!this.ctx)return;
  const TRACKS={
   '-1':{bpm:96,root:110,scale:[0,3,5,7,10],bass:[0,-1,0,-1,3,-1,5,-1],wave:'triangle'},
   0:{bpm:112,root:98,scale:[0,2,3,7,9],bass:[0,0,-1,0,5,5,-1,3],wave:'square'},
   1:{bpm:124,root:110,scale:[0,2,4,7,9],bass:[0,-1,7,-1,5,-1,7,-1],wave:'square'},
   2:{bpm:118,root:87.3,scale:[0,3,5,6,10],bass:[0,0,3,0,0,0,6,5],wave:'sawtooth'},
   3:{bpm:128,root:103.8,scale:[0,2,3,7,10],bass:[0,-1,0,10,0,-1,8,7],wave:'square'},
   4:{bpm:108,root:82.4,scale:[0,1,5,7,8],bass:[0,0,1,0,5,5,1,0],wave:'sawtooth'},
   9:{bpm:84,root:130.8,scale:[0,2,4,7,9],bass:[0,-1,-1,-1,5,-1,-1,-1],wave:'triangle'}
  };
  const tr=TRACKS[scene]||TRACKS[0],spb=60/tr.bpm/2;this.step=0;
  const tick=()=>{if(!save.sound||document.hidden)return;const s=this.step++;
   const b=tr.bass[s%8];if(b>=0)this.tone(tr.root*Math.pow(2,b/12),spb*.95,'triangle',.20);
   if(s%2===0)this.noise(.03,.045,7000);else this.noise(.05,.07,3500);
   if(s%8===0||s%8===3||s%8===6)this.tone(65,.12,'sine',.30,40);
   if(s%2===0&&Math.random()<.75){const n=tr.scale[(s*3+Math.floor(s/8))%tr.scale.length];this.tone(tr.root*4*Math.pow(2,n/12),spb*1.4,tr.wave,.045);}
  };
  this.musicTimer=setInterval(tick,spb*1000);
 }
};

/* ---------- entrada ---------- */
const keys={},pressed={};
const joy={active:false,id:null,x:0,y:0};
const touchBtn={punch:false,kick:false,jump:false,special:false,block:false};
addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();if(!keys[e.key])pressed[e.key]=true;keys[e.key]=true;AU.resume();});
addEventListener('keyup',e=>keys[e.key]=false);
function bindBtn(id,name){const el=document.getElementById(id);
 const on=e=>{e.preventDefault();AU.resume();touchBtn[name]=true;pressed['btn_'+name]=true;el.classList.add('pressed');};
 const off=e=>{e.preventDefault();touchBtn[name]=false;el.classList.remove('pressed');};
 el.addEventListener('pointerdown',on);el.addEventListener('pointerup',off);el.addEventListener('pointercancel',off);el.addEventListener('pointerleave',off);
}
bindBtn('bPunch','punch');bindBtn('bKick','kick');bindBtn('bJump','jump');bindBtn('bSpecial','special');bindBtn('bBlock','block');
const stick=document.getElementById('stick'),knob=document.getElementById('knob');
function stickMove(e){const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=(e.clientX-cx)/(r.width/2),dy=(e.clientY-cy)/(r.height/2);const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m;}joy.x=dx;joy.y=dy;knob.style.transform='translate('+(dx*38)+'px,'+(dy*38)+'px)';}
stick.addEventListener('pointerdown',e=>{e.preventDefault();AU.resume();joy.active=true;joy.id=e.pointerId;stick.setPointerCapture(e.pointerId);stickMove(e);});
stick.addEventListener('pointermove',e=>{if(joy.active&&e.pointerId===joy.id)stickMove(e);});
const stickEnd=e=>{if(e.pointerId===joy.id){joy.active=false;joy.x=joy.y=0;knob.style.transform='';}};
stick.addEventListener('pointerup',stickEnd);stick.addEventListener('pointercancel',stickEnd);
let tapQueue=[];
cv.addEventListener('pointerdown',e=>{AU.resume();tapQueue.push({x:e.clientX,y:e.clientY});});
document.getElementById('btnSound').addEventListener('click',e=>{e.stopPropagation();AU.resume();AU.setSound(!save.sound);});
document.getElementById('btnPause').addEventListener('click',e=>{e.stopPropagation();togglePause();});
document.getElementById('rotate').addEventListener('click',function(){rotateDismissed=true;this.classList.remove('hint');this.style.display='none';});
var rotateDismissed=false;
function updateTouch(){
 const playing=(state==='play'||state==='pause');
 document.getElementById('touch').classList.toggle('on',state==='play');
 document.getElementById('sysbtns').classList.toggle('on',playing||state==='menu');
 const rot=document.getElementById('rotate');
 if(state==='play'&&H>W&&!rotateDismissed){rot.classList.add('hint');rot.style.display='flex';}
 else{rot.classList.remove('hint');rot.style.display='none';}
}
addEventListener('resize',updateTouch);
function togglePause(){if(state==='play'){setState('pause');AU.sfx('ui');}else if(state==='pause'){setState('play');AU.sfx('ui');}}
function padState(){
 const out={x:0,y:0,punch:false,kick:false,jump:false,special:false,block:false,confirm:false,pause:false};
 const gps=navigator.getGamepads?navigator.getGamepads():[];
 for(const gp of gps){if(!gp)continue;
  if(Math.abs(gp.axes[0])>.25)out.x=gp.axes[0];if(Math.abs(gp.axes[1])>.25)out.y=gp.axes[1];
  const b=i=>gp.buttons[i]&&gp.buttons[i].pressed;
  if(b(14))out.x=-1;if(b(15))out.x=1;if(b(12))out.y=-1;if(b(13))out.y=1;
  out.jump=b(0);out.punch=b(2);out.kick=b(1);out.special=b(3)||b(5)||b(7);out.block=b(4)||b(6);
  out.confirm=b(0)||b(9);out.pause=b(9);
 }
 return out;
}
let prevPad={};
function input(){
 const p=padState();
 const ix=(keys['ArrowRight']||keys['d']||keys['D']?1:0)-(keys['ArrowLeft']||keys['a']||keys['A']?1:0)+(joy.active?joy.x:0)+p.x;
 const iy=(keys['ArrowDown']||keys['s']||keys['S']?1:0)-(keys['ArrowUp']||keys['w']||keys['W']?1:0)+(joy.active?joy.y:0)+p.y;
 const edge=(name,down)=>{const e=down&&!prevPad[name];prevPad[name]=down;return e;};
 return {
  x:clamp(ix,-1,1),y:clamp(iy,-1,1),
  punch:pressed['j']||pressed['J']||pressed['z']||pressed['Z']||pressed['btn_punch']||edge('punch',p.punch),
  kick:pressed['k']||pressed['K']||pressed['x']||pressed['X']||pressed['btn_kick']||edge('kick',p.kick),
  jump:pressed['l']||pressed['L']||pressed[' ']||pressed['btn_jump']||edge('jump',p.jump),
  special:pressed['u']||pressed['U']||pressed['c']||pressed['C']||pressed['btn_special']||edge('special',p.special),
  block:keys['b']||keys['B']||keys['Shift']||touchBtn.block||p.block,
  confirm:pressed['Enter']||pressed[' ']||edge('confirm',p.confirm),
  pause:pressed['p']||pressed['P']||pressed['Escape']||edge('pause',p.pause),
  left:pressed['ArrowLeft']||pressed['a'],right:pressed['ArrowRight']||pressed['d'],
  up:pressed['ArrowUp']||pressed['w'],down:pressed['ArrowDown']||pressed['s']
 };
}

/* ---------- cenários pintados em código ---------- */
function groundTop(){return H*(H>W?0.60:0.56);}
function groundBot(){return H*0.965;}
function skyGrad(stops){const g=ctx.createLinearGradient(0,0,0,groundTop());stops.forEach(s=>g.addColorStop(s[0],s[1]));ctx.fillStyle=g;ctx.fillRect(0,0,W,groundTop()+2);}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function circ(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();}
function txt(s,x,y,size,color,align,weight){ctx.fillStyle=color;ctx.font=(weight||900)+' '+size+'px "Trebuchet MS",Verdana,sans-serif';ctx.textAlign=align||'center';ctx.textBaseline='middle';ctx.fillText(s,x,y);}
function shadowText(s,x,y,size,color,align){ctx.fillStyle='rgba(0,0,0,.75)';ctx.font='900 '+size+'px "Trebuchet MS",Verdana,sans-serif';ctx.textAlign=align||'center';ctx.textBaseline='middle';ctx.fillText(s,x+3,y+3);txt(s,x,y,size,color,align);}
function moduleX(cam,par,mod,i){return i*mod-((cam*par)%mod)-mod;}


/* conteiner com textura: corrugacao, ferrugem, sombra, letreiro e porta */
function drawContainer(x,y,w,h,pal,label,seedN,door){
 const r=seeded(seedN*7919+13);
 ctx.fillStyle='rgba(0,0,0,.38)';ctx.fillRect(x+5,y+h-3,w,7); // sombra no chao/embaixo
 const g=ctx.createLinearGradient(0,y,0,y+h);
 g.addColorStop(0,pal[2]);g.addColorStop(.18,pal[0]);g.addColorStop(.82,pal[0]);g.addColorStop(1,pal[1]);
 ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
 const rib=16;
 for(let rx=x+rib;rx<x+w-6;rx+=rib){ // corrugacao: luz + sombra
  ctx.fillStyle='rgba(255,255,255,.13)';ctx.fillRect(rx,y+4,3,h-8);
  ctx.fillStyle='rgba(0,0,0,.26)';ctx.fillRect(rx+5,y+4,4,h-8);
 }
 // ferrugem escorrendo do topo e manchas embaixo
 for(let i=0;i<7;i++){const fx=x+8+r()*(w-16),fl=8+r()*h*.55;
  ctx.fillStyle='rgba(122,58,28,'+(.16+r()*.22)+')';ctx.fillRect(fx,y+3,2.5+r()*4,fl);}
 for(let i=0;i<5;i++){const fx=x+r()*w,fy=y+h-4-r()*h*.22;
  ctx.fillStyle='rgba(90,44,20,'+(.18+r()*.2)+')';ctx.beginPath();ctx.ellipse(fx,fy,6+r()*16,3+r()*5,0,0,TAU);ctx.fill();}
 // respingos / textura pixel
 for(let i=0;i<30;i++){ctx.fillStyle=r()<.5?'rgba(0,0,0,.14)':'rgba(255,255,255,.10)';
  ctx.fillRect(x+r()*w,y+r()*h,2.2,2.2);}
 // trilhos e cantoneiras
 ctx.fillStyle='rgba(255,255,255,.22)';ctx.fillRect(x,y,w,4);
 ctx.fillStyle='rgba(0,0,0,.42)';ctx.fillRect(x,y+h-5,w,5);
 ctx.fillStyle=pal[1];ctx.fillRect(x,y,9,h);ctx.fillRect(x+w-9,y,9,h);
 ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(x,y,2.5,h);ctx.fillRect(x+w-2.5,y,2.5,h);
 ctx.strokeStyle='rgba(0,0,0,.45)';ctx.lineWidth=2;ctx.strokeRect(x+1,y+1,w-2,h-2);
 if(door){ // extremidade com porta: varoes de trava
  const dx=x+w-64;ctx.fillStyle='rgba(0,0,0,.20)';ctx.fillRect(dx,y+3,55,h-6);
  for(let v=0;v<4;v++){const vx=dx+8+v*14;
   ctx.fillStyle='rgba(220,228,235,.75)';ctx.fillRect(vx,y+5,3,h-10);
   ctx.fillStyle='rgba(0,0,0,.5)';ctx.fillRect(vx+3,y+5,2,h-10);
   ctx.fillStyle='#2b2b2b';ctx.fillRect(vx-2,y+h*.46,9,5);}
 }
 if(label){txt(label,x+(door?(w-64)/2:w/2),y+h*.52,Math.max(11,h*.34),'rgba(255,255,255,.82)');
  txt('RB-'+(1000+Math.floor(r()*9000)),x+34,y+11,9,'rgba(255,255,255,.55)','left',700);}
}

function drawScene(scene,cam,t){
 const gt=groundTop(),U=Math.min(H,540);
 if(scene===0){ // CAIS amanhecer
  skyGrad([[0,'#2b4a7a'],[.45,'#7a5a8c'],[.75,'#e8835a'],[1,'#f7b267']]);
  circ(W*.84-cam*.02%W,gt*.50,U*.11,'rgba(255,214,140,.35)');circ(W*.84-cam*.02%W,gt*.50,U*.07,'#ffd98a');
  ctx.fillStyle='rgba(255,190,150,.5)';
  for(let i=0;i<6;i++){const cx=((i*331-cam*.08)%(W+300)+W+300)%(W+300)-150,cy=gt*(.12+.1*(i%3));ctx.beginPath();ctx.ellipse(cx,cy,90,13,0,0,TAU);ctx.ellipse(cx+50,cy+6,60,10,0,0,TAU);ctx.fill();}
  // passaros
  ctx.strokeStyle='rgba(30,26,48,.75)';ctx.lineWidth=2;
  for(let i=0;i<7;i++){const bx=((i*263-cam*.12+t*14)%(W+120)+W+120)%(W+120)-60,by=gt*(.14+.07*(i%3))+Math.sin(t*2+i)*3,fl=Math.sin(t*7+i*2)*3;
   ctx.beginPath();ctx.moveTo(bx-7,by+fl);ctx.quadraticCurveTo(bx,by-4,bx,by);ctx.quadraticCurveTo(bx,by-4,bx+7,by+fl);ctx.stroke();}
  // silhueta distante do porto
  ctx.fillStyle='rgba(43,38,74,.55)';
  for(let i=0;i<6;i++){const bx=moduleX(cam,.07,360,i),bh=gt*(.16+.12*((i*37)%4)/3);ctx.fillRect(bx,gt*.80-bh,300,bh);}
  // mar com reflexo do sol
  rect(0,gt*.80,W,gt*.20,'#2e5f7a');
  const sunX=W*.84-cam*.02%W;
  for(let i=0;i<30;i++){const rx=((i*173-cam*.15)%(W+80)+W+80)%(W+80)-40;
   rect(rx,gt*.83+(i%4)*gt*.04,26,2,'rgba(255,205,150,.35)');}
  for(let i=0;i<9;i++){const ry=gt*.815+i*gt*.02,rw=14+i*7+Math.sin(t*3+i)*5;
   rect(sunX-rw/2,ry,rw,2.4,'rgba(255,214,140,.55)');}
  // NAVIO cargueiro (visivel acima dos conteineres)
  const shipX=moduleX(cam,.15,1650,1),hullY=gt*.80;
  ctx.fillStyle='rgba(0,0,0,.30)';ctx.beginPath();ctx.ellipse(shipX+320,hullY+7,320,8,0,0,TAU);ctx.fill();
  ctx.fillStyle='#1d2a44';ctx.beginPath();
  ctx.moveTo(shipX,hullY);ctx.lineTo(shipX+640,hullY);ctx.lineTo(shipX+588,gt*.52);ctx.lineTo(shipX+52,gt*.52);ctx.closePath();ctx.fill();
  ctx.fillStyle='#8c2f26';ctx.beginPath(); // linha d'agua
  ctx.moveTo(shipX+8,hullY);ctx.lineTo(shipX+632,hullY);ctx.lineTo(shipX+624,gt*.755);ctx.lineTo(shipX+20,gt*.755);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.14)';ctx.fillRect(shipX+52,gt*.52,536,4);
  for(let i=0;i<11;i++)circ(shipX+92+i*46,gt*.645,4.5,'rgba(255,217,138,.85)'); // vigias
  txt('MARÉ SUL',shipX+300,gt*.575,15,'rgba(255,255,255,.8)');
  ctx.strokeStyle='rgba(0,0,0,.5)';ctx.lineWidth=2.5; // corrente da ancora
  ctx.beginPath();ctx.moveTo(shipX+566,gt*.55);ctx.quadraticCurveTo(shipX+596,gt*.72,shipX+588,hullY);ctx.stroke();
  // superestrutura (ponte) com janelas acesas
  rect(shipX+478,gt*.22,86,gt*.30,'#2c3d5c');rect(shipX+470,gt*.22,102,9,'#1d2a44');
  for(let r2=0;r2<4;r2++)for(let c2=0;c2<4;c2++)rect(shipX+488+c2*19,gt*.265+r2*gt*.062,12,9,(r2+c2)%3?'#ffd98a':'#9fd8ff');
  rect(shipX+516,gt*.12,10,gt*.10,'#1d2a44'); // mastro
  ctx.fillStyle=Math.floor(t*1.6)%2?'#ff5544':'#7a2018';ctx.beginPath();ctx.arc(shipX+521,gt*.11,4,0,TAU);ctx.fill();
  rect(shipX+428,gt*.32,34,gt*.20,'#3a2c28');rect(shipX+428,gt*.32,34,10,'#14100e'); // chamine
  ctx.fillStyle='rgba(240,235,230,.30)'; // fumaca
  for(let i=0;i<4;i++){const sy2=gt*.30-i*gt*.07,sx2=shipX+445+Math.sin(t*.9+i)*7+i*9;
   ctx.beginPath();ctx.ellipse(sx2,sy2,10+i*6,6+i*3,0,0,TAU);ctx.fill();}
  const pals=[['#b3392e','#6e2018','#d65a4a'],['#2470a0','#14425f','#3f93c4'],['#2e8b6e','#1a5442','#46ab8a'],
              ['#c97b1e','#7d4a0e','#e39a3c'],['#5b5ea6','#34365f','#7d80c4'],['#8a4a6b','#53293f','#ab6a8b']];
  // conteineres no conves (2 fileiras)
  for(let i=0;i<6;i++){const cx2=shipX+64+i*68;
   drawContainer(cx2,gt*.52-U*.062,64,U*.062,pals[(i+2)%6],null,50+i,false);
   if(i%2===0)drawContainer(cx2,gt*.52-U*.124,64,U*.062,pals[(i+4)%6],null,70+i,false);}
  // GUINDASTES trelicados
  for(let i=0;i<3;i++){const gx=i*1020+430-((cam*.35)%1020)-1020;
   if(gx<-460||gx>W+80)continue;
   const topY=gt*.16,legB=gt+2;
   ctx.strokeStyle='#182238';ctx.lineCap='round';
   ctx.lineWidth=10;ctx.beginPath(); // pernas
   ctx.moveTo(gx,legB);ctx.lineTo(gx,topY+26);ctx.moveTo(gx+104,legB);ctx.lineTo(gx+104,topY+26);ctx.stroke();
   ctx.lineWidth=4;ctx.beginPath(); // trelica entre pernas
   for(let k=0;k<5;k++){const y1=legB-(legB-topY-26)*k/5,y2=legB-(legB-topY-26)*(k+1)/5;
    ctx.moveTo(gx,y1);ctx.lineTo(gx+104,y2);ctx.moveTo(gx+104,y1);ctx.lineTo(gx,y2);}
   ctx.stroke();
   ctx.lineWidth=8;ctx.beginPath(); // viga (lanca) + contra-lanca
   ctx.moveTo(gx-84,topY+18);ctx.lineTo(gx+372,topY+18);ctx.moveTo(gx-84,topY-6);ctx.lineTo(gx+372,topY-6);ctx.stroke();
   ctx.lineWidth=3.5;ctx.beginPath(); // trelica da viga
   for(let k=0;k<12;k++){const x1=gx-84+k*38;ctx.moveTo(x1,topY+18);ctx.lineTo(x1+38,topY-6);ctx.moveTo(x1,topY-6);ctx.lineTo(x1+38,topY+18);}
   ctx.stroke();
   ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(gx+52,topY-6);ctx.lineTo(gx+52,gt*.035);ctx.stroke(); // torre
   ctx.lineWidth=3;ctx.beginPath(); // tirantes
   ctx.moveTo(gx+52,gt*.04);ctx.lineTo(gx+366,topY-4);ctx.moveTo(gx+52,gt*.04);ctx.lineTo(gx-80,topY-4);ctx.stroke();
   rect(gx-96,topY+22,44,34,'#3c465e'); // contrapeso
   rect(gx+112,topY+20,40,30,'#22304a');rect(gx+118,topY+26,28,14,'#bfe3ff'); // cabine
   ctx.fillStyle=Math.floor(t*1.6+i)%2?'#ff5544':'#7a2018';
   ctx.beginPath();ctx.arc(gx+52,gt*.028,4.5,0,TAU);ctx.fill(); // luz de aviso
   // cabo + conteiner pendurado balancando
   const sway=Math.sin(t*.7+i*2)*10,hx=gx+300+sway,hy=gt*.44+Math.sin(t*.5+i)*5;
   ctx.strokeStyle='#10182a';ctx.lineWidth=3;
   ctx.beginPath();ctx.moveTo(gx+300,topY+20);ctx.lineTo(hx+34,hy);ctx.stroke();
   rect(hx+22,hy-8,24,9,'#10182a');
   drawContainer(hx-16,hy,100,U*.075,pals[(i+1)%6],'CARGA',90+i,false);
  }
  // fileira de tras de conteineres (profundidade, tons apagados)
  const labels=['PORTO BRAVO','MARÉ SUL','CARGA 07','BRAVO LOG','NORTE','CAIS 13'];
  for(let i=0;i<7;i++){const cx=moduleX(cam,.42,300,i),base=Math.floor(cam*.42/300)+i,r=seeded(base*3+1);
   const stack=2+Math.floor(r()*1.6);
   for(let s2=0;s2<stack;s2++){const cy=gt-8-(s2+1)*U*.078;
    drawContainer(cx,cy,282,U*.078,pals[(base+s2+3)%6],null,base*10+s2,false);
    ctx.fillStyle='rgba(43,38,74,.38)';ctx.fillRect(cx,cy,282,U*.078);}}
  // fileira da frente: pilhas variadas com respiro entre elas
  for(let i=0;i<7;i++){const cx=moduleX(cam,.62,352,i),base=Math.floor(cam*.62/352)+i,r=seeded(base*7+2);
   const stack=1+(r()<.62?1:0)+(r()<.16?1:0);
   for(let s2=0;s2<stack;s2++){const cy=gt-(s2+1)*U*.092;
    drawContainer(cx,cy,330,U*.092,pals[(base+s2)%6],s2===0?labels[base%6]:null,base*10+s2+40,(base+s2)%3===0);}}
  drawGround('#5a4a42','#6e5a4c','#3e332c',cam);
  // detalhes do cais: faixa amarela, cabecos de amarracao, caixas e corda
  ctx.fillStyle='rgba(250,204,21,.4)';
  for(let i=0;i<Math.ceil(W/120)+1;i++){const fx=((i*120-cam)%(W+120)+W+120)%(W+120)-60;ctx.fillRect(fx,gt+10,64,5);}
  for(let i=0;i<5;i++){const bx=moduleX(cam,.92,470,i);
   ctx.fillStyle='rgba(0,0,0,.4)';ctx.beginPath();ctx.ellipse(bx,gt+26,20,5,0,0,TAU);ctx.fill();
   rect(bx-9,gt+2,18,24,'#23272f');rect(bx-13,gt-2,26,9,'#31363f');
   ctx.fillStyle='rgba(255,255,255,.18)';ctx.fillRect(bx-13,gt-2,26,3);}
  for(let i=0;i<4;i++){const bx=moduleX(cam,.88,620,i)+300;
   rect(bx,gt-2,44,26,'#7a5a36');ctx.strokeStyle='rgba(0,0,0,.45)';ctx.lineWidth=2;ctx.strokeRect(bx,gt-2,44,26);
   ctx.beginPath();ctx.moveTo(bx,gt-2);ctx.lineTo(bx+44,gt+24);ctx.moveTo(bx+44,gt-2);ctx.lineTo(bx,gt+24);ctx.stroke();
   rect(bx+8,gt-22,34,20,'#8a683e');ctx.strokeRect(bx+8,gt-22,34,20);}
  for(let i=0;i<4;i++){const bx=moduleX(cam,.95,540,i)+180;
   ctx.strokeStyle='#9a7c50';ctx.lineWidth=3.5;
   ctx.beginPath();ctx.ellipse(bx,gt+34,24,8,0,0,TAU);ctx.stroke();
   ctx.beginPath();ctx.ellipse(bx,gt+32,16,5.5,0,0,TAU);ctx.stroke();}
 }else if(scene===1){ // MERCADO
  skyGrad([[0,'#3a6ea8'],[.6,'#8fc1e0'],[1,'#f2d492']]);
  circ(W*.14,gt*.2,U*.06,'#fff3b0');
  for(let i=0;i<8;i++){const bx=moduleX(cam,.25,260,i),r=seeded(i*3+Math.floor(cam*.25/260));const bh=gt*(.45+r()*.3);rect(bx,gt-bh,240,bh,['#8a6a52','#7a5c48','#96755a','#6e5646'][i%4]);for(let wy=0;wy<3;wy++)for(let wx=0;wx<4;wx++)rect(bx+22+wx*54,gt-bh+22+wy*44,30,32,(wx+wy)%3?'#2e3a4a':'#ffd98a');}
  const signs=['FRUTAS','PEIXE FRESCO','BAR DA CIDA','TEMPEROS','PASTEL','FLORES','QUEIJO','CAFÉ'];
  const awn=['#c0392b','#2470a0','#2e8b6e','#d97706','#7c3aed','#be185d'];
  for(let i=0;i<6;i++){const sx=moduleX(cam,.62,330,i),base=Math.floor(cam*.62/330)+i;
   rect(sx+10,gt-U*.30,300,U*.30,'#4a3828');
   for(let s=0;s<8;s++){ctx.fillStyle=s%2?awn[base%6]:'#f5eedd';ctx.beginPath();ctx.moveTo(sx+s*40,gt-U*.30);ctx.lineTo(sx+s*40+40,gt-U*.30);ctx.lineTo(sx+s*40+30,gt-U*.38);ctx.lineTo(sx+s*40+10,gt-U*.38);ctx.closePath();ctx.fill();}
   rect(sx+20,gt-U*.13,280,U*.13,'#6b4a2e');
   const r=seeded(base*11);for(let f=0;f<26;f++)circ(sx+34+r()*250,gt-U*.145-r()*U*.03,6+r()*5,['#e74c3c','#f39c12','#27ae60','#f1c40f','#e67e22'][f%5]);
   rect(sx+70,gt-U*.50,180,U*.075,'#241a12');txt(signs[base%8],sx+160,gt-U*.462,Math.max(13,U*.038),'#ffd98a');
   for(let c=0;c<3;c++){rect(sx+16+c*36,gt-U*.075,32,U*.075,'#8a6238');ctx.strokeStyle='rgba(0,0,0,.4)';ctx.strokeRect(sx+16+c*36,gt-U*.075,32,U*.075);}
  }
  // varal de lâmpadas
  ctx.strokeStyle='rgba(30,20,10,.6)';ctx.lineWidth=2;ctx.beginPath();
  for(let x=0;x<=W;x+=40){const y=gt*.16+Math.sin((x+cam*.5)*.01)*10;x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);}ctx.stroke();
  for(let i=0;i<Math.ceil(W/64)+1;i++){const bx=((i*64-cam*.5)%(W+64)+W+64)%(W+64)-32,by=gt*.16+Math.sin((bx+cam*.5)*.01)*10;circ(bx,by+8,5,'#ffe9a8');circ(bx,by+8,11,'rgba(255,220,140,.25)');}
  drawGround('#6e5a44','#7d6850','#4c3e2e',cam,true);
 }else if(scene===2){ // VIADUTO
  skyGrad([[0,'#1e2a4a'],[.55,'#5a4a7a'],[1,'#c96a4a']]);
  for(let i=0;i<40;i++){const sx=((i*197-cam*.05)%W+W)%W;circ(sx,(i*53)%(gt*.5),1.6,'rgba(255,255,255,.7)');}
  circ(W*.85,gt*.22,U*.05,'#f5eedd');
  for(let i=0;i<7;i++){const bx=moduleX(cam,.22,300,i),r=seeded(i+Math.floor(cam*.22/300)*5);const bh=gt*(.35+r()*.35);rect(bx,gt-bh,270,bh,'#2a3350');for(let wy=0;wy<4;wy++)for(let wx=0;wx<5;wx++)if((wx*7+wy*3+i)%3)rect(bx+20+wx*50,gt-bh+18+wy*40,26,26,'#ffd98a');}
  // trilho elevado + trem
  rect(0,gt*.34,W,10,'#161c2c');rect(0,gt*.34+16,W,6,'#232c44');
  for(let i=0;i<Math.ceil(W/46)+1;i++){const tx=((i*46-cam*.45)%(W+46)+W+46)%(W+46)-23;rect(tx,gt*.34+6,26,8,'#39466a');}
  const trainCycle=((t*260-cam*.45)%(W+1400)+W+1400)%(W+1400)-700;
  for(let car=0;car<4;car++){const tx=trainCycle+car*215;rect(tx,gt*.34-U*.17,205,U*.17,'#31517d');rect(tx,gt*.34-U*.17,205,8,'#f59e0b');for(let wn=0;wn<5;wn++)rect(tx+14+wn*39,gt*.34-U*.135,30,U*.07,'#ffe9a8');rect(tx+10,gt*.34-14,30,14,'#111');rect(tx+165,gt*.34-14,30,14,'#111');}
  // pilares + muro grafite
  for(let i=0;i<5;i++){const px=moduleX(cam,.55,520,i);rect(px,gt*.36,54,gt*.64,'#3c4257');rect(px-8,gt*.36,70,16,'#2c3247');for(let s=0;s<5;s++)rect(px+6,gt*.45+s*gt*.1,42,3,'rgba(0,0,0,.3)');}
  rect(0,gt-U*.16,W,U*.16,'#4a4258');
  const graf=['RUA BRAVA','PORTO BRAVO','SEM MEDO','JWJ','A RUA É NOSSA'];
  for(let i=0;i<5;i++){const gx=moduleX(cam,.8,430,i);ctx.save();ctx.translate(gx+180,gt-U*.08);ctx.rotate(-.03);txt(graf[(i+Math.floor(cam*.8/430))%5],0,0,Math.max(20,U*.062),['#22d3ee','#f472b6','#facc15','#4ade80','#fb923c'][i%5]);ctx.restore();}
  drawGround('#3a3f4d','#454b5c','#262a36',cam);
 }else if(scene===3){ // AVENIDA NEON chuva
  skyGrad([[0,'#070b24'],[.6,'#141b3d'],[1,'#2a1e4a']]);
  for(let i=0;i<8;i++){const bx=moduleX(cam,.3,240,i),r=seeded(i*7+Math.floor(cam*.3/240));const bh=gt*(.6+r()*.38);rect(bx,gt-bh,215,bh,'#10162e');for(let wy=0;wy<6;wy++)for(let wx=0;wx<4;wx++)if((wx+wy*2+i)%3===0)rect(bx+18+wx*50,gt-bh+16+wy*38,28,24,wy%2?'#ffd98a':'#9fd8ff');}
  const neon=[['BAR','#ff2e88'],['HOTEL','#22d3ee'],['LANCHE','#facc15'],['DANÇA','#a78bfa'],['24H','#4ade80'],['CINEMA','#fb7185'],['CAFÉ','#38bdf8']];
  for(let i=0;i<6;i++){const nx=moduleX(cam,.62,360,i),base=Math.floor(cam*.62/360)+i;const[nm,col]=neon[base%7];
   rect(nx+16,gt-U*.44,150,U*.44,'#0d1226');rect(nx+16,gt-U*.44,150,6,col);
   ctx.save();ctx.shadowColor=col;ctx.shadowBlur=18;txt(nm,nx+91,gt-U*.36,Math.max(20,U*.06),col);ctx.restore();
   rect(nx+34,gt-U*.24,114,U*.24,'rgba(255,220,150,.85)');rect(nx+34,gt-U*.24,114,6,'#0d1226');rect(nx+88,gt-U*.24,6,U*.24,'#0d1226');
   // reflexo no asfalto molhado
   const rg=ctx.createLinearGradient(0,gt,0,H);rg.addColorStop(0,col+'55');rg.addColorStop(1,col+'00');ctx.fillStyle=rg;
   for(let s=0;s<5;s++)ctx.fillRect(nx+40+s*22+Math.sin(t*3+s)*3,gt,10,H-gt);
  }
  for(let i=0;i<5;i++){const lx=moduleX(cam,.85,470,i);rect(lx,gt-U*.42,6,U*.42,'#1c2338');circ(lx+3,gt-U*.43,9,'#ffe9a8');circ(lx+3,gt-U*.43,34,'rgba(255,230,160,.16)');}
  drawGround('#1a1f33','#232a45','#11152a',cam);
  // chuva
  ctx.strokeStyle='rgba(170,200,255,.5)';ctx.lineWidth=1.4;ctx.beginPath();
  for(let i=0;i<110;i++){const rx=((i*137+t*420)%(W+60))-30,ry=((i*89+t*760)%(H+40))-20;ctx.moveTo(rx,ry);ctx.lineTo(rx-5,ry+15);}
  ctx.stroke();
 }else{ // ARMAZÉM 13 interior
  skyGrad([[0,'#191411'],[.6,'#2b211a'],[1,'#3a2c20']]);
  // janelas altas com luz
  for(let i=0;i<6;i++){const wx=moduleX(cam,.25,340,i);rect(wx,gt*.06,190,gt*.30,'#57493a');rect(wx+8,gt*.06+8,174,gt*.30-16,'#c9a86a');ctx.fillStyle='rgba(255,230,170,.75)';for(let p=0;p<4;p++)rect(wx+16+p*44,gt*.06+14,34,gt*.30-28,'rgba(255,238,190,.8)');rect(wx+8,gt*.20,174,6,'#57493a');}
  // feixes de luz
  ctx.fillStyle='rgba(255,225,160,.07)';
  for(let i=0;i<4;i++){const lx=moduleX(cam,.4,560,i);ctx.beginPath();ctx.moveTo(lx,gt*.1);ctx.lineTo(lx+150,gt*.1);ctx.lineTo(lx+330,gt);ctx.lineTo(lx+60,gt);ctx.closePath();ctx.fill();}
  // prateleiras com caixas
  for(let i=0;i<6;i++){const sx=moduleX(cam,.6,380,i),base=Math.floor(cam*.6/380)+i;const r=seeded(base*13);
   for(let lvl=0;lvl<3;lvl++){const ly=gt-(lvl+1)*U*.16;rect(sx,ly+U*.145,350,8,'#5a4632');
    for(let b=0;b<4;b++){if(r()<.18)continue;const bw=62+r()*22;rect(sx+8+b*86,ly+U*.145-U*.125,bw,U*.125,['#8a6238','#77522e','#96703f','#6b4a2e'][Math.floor(r()*4)]);ctx.strokeStyle='rgba(0,0,0,.35)';ctx.strokeRect(sx+8+b*86,ly+U*.145-U*.125,bw,U*.125);ctx.beginPath();ctx.moveTo(sx+8+b*86,ly+U*.145-U*.125);ctx.lineTo(sx+8+b*86+bw,ly+U*.02);ctx.stroke();}}
   rect(sx,gt-U*.48,10,U*.48,'#463625');rect(sx+340,gt-U*.48,10,U*.48,'#463625');
  }
  // número 13 + lâmpadas penduradas
  for(let i=0;i<4;i++){const lx=moduleX(cam,.8,640,i);ctx.strokeStyle='#0d0a08';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(lx,0);ctx.lineTo(lx,U*.13);ctx.stroke();circ(lx,U*.15,10,'#ffd98a');const lg=ctx.createRadialGradient(lx,U*.15,4,lx,U*.15,U*.34);lg.addColorStop(0,'rgba(255,220,150,.30)');lg.addColorStop(1,'rgba(255,220,150,0)');ctx.fillStyle=lg;ctx.beginPath();ctx.arc(lx,U*.15,U*.34,0,TAU);ctx.fill();}
  const nx=moduleX(cam,.5,2600,1);ctx.save();ctx.globalAlpha=.9;shadowText('13',nx+300,gt*.30,U*.30,'rgba(245,220,180,.30)');ctx.restore();
  drawGround('#4a3b2c','#574636','#33281d',cam);
  // faixa amarela no chão
  ctx.fillStyle='rgba(250,204,21,.35)';for(let i=0;i<Math.ceil(W/90)+1;i++){const fx=((i*90-cam)%(W+90)+W+90)%(W+90)-45;ctx.save();ctx.translate(fx,groundBot()-8);ctx.transform(1,0,-.5,1,0,0);ctx.fillRect(0,0,52,7);ctx.restore();}
 }
 // vinheta
 const vg=ctx.createRadialGradient(W/2,H/2,U*.45,W/2,H/2,Math.max(W,H)*.75);
 vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.42)');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
}
function drawGround(c1,c2,crack,cam,cobble){
 const gt=groundTop(),gb=groundBot();
 const g=ctx.createLinearGradient(0,gt,0,H);g.addColorStop(0,c2);g.addColorStop(.25,c1);g.addColorStop(1,crack);
 ctx.fillStyle=g;ctx.fillRect(0,gt,W,H-gt);
 rect(0,gt,W,4,'rgba(255,255,255,.16)');
 ctx.strokeStyle='rgba(0,0,0,.28)';ctx.lineWidth=2;
 for(let i=0;i<Math.ceil(W/150)+2;i++){const gx=((i*150-cam)%(W+150)+W+150)%(W+150)-75;ctx.beginPath();ctx.moveTo(gx,gt);ctx.lineTo(gx-40,H);ctx.stroke();}
 for(let r=0;r<3;r++){const y=gt+(gb-gt)*(.3+r*.3);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
 if(cobble){ctx.strokeStyle='rgba(0,0,0,.18)';for(let i=0;i<70;i++){const cx=((i*113-cam)%(W+60)+W+60)%(W+60)-30,cy=gt+((i*47)%Math.max(10,(H-gt-14)))+8;ctx.beginPath();ctx.ellipse(cx,cy,20,7,0,0,TAU);ctx.stroke();}}
 ctx.fillStyle='rgba(0,0,0,.20)';
 for(let i=0;i<16;i++){const cx=((i*211-cam)%(W+80)+W+80)%(W+80)-40,cy=gt+((i*61)%Math.max(10,(H-gt-20)))+12;ctx.beginPath();ctx.ellipse(cx,cy,26,5,0,0,TAU);ctx.fill();}
}

/* ---------- partida ---------- */
function newGame(charId,stage,score,lives){
 const c=CHARS[charId];
 G={charId,stage:stage||0,score:score||0,lives:lives===undefined?2:lives,cam:0,waveIdx:0,lockX:null,
    player:null,enemies:[],barrels:[],pickups:[],parts:[],floats:[],projectiles:[],boss:null,bossIntro:0,goT:0,clearT:0,overT:0,contT:10,stageT:0,introT:2.2,shakeT:0,kos:0};
 startStage(G.stage,true);
}
function startStage(idx,full){
 const st=STAGES[idx],c=CHARS[G.charId];
 G.stage=idx;G.cam=0;G.waveIdx=0;G.lockX=null;G.enemies=[];G.pickups=[];G.parts=[];G.floats=[];G.projectiles=[];G.boss=null;G.bossIntro=0;G.goT=0;G.clearT=0;G.introT=2.2;G.stageT=0;
 const hp=full||!G.player?c.hp:Math.min(c.hp,G.player.hp+c.hp*.45);
 G.player={x:150,y:.55,z:0,vz:0,hp,maxhp:c.hp,energy:full?30:(G.player?G.player.energy:30),face:1,pose:POSE.idle,anim:0,state:'idle',stateT:0,combo:0,comboT:0,invuln:0,flash:0,airAtk:false,dead:false,slowT:0};
 G.barrels=st.barrels.map((x,i)=>({x,y:.25+.5*((i*37)%10)/10,hp:18,broken:false,flash:0,loot:['vida','energia','pontos','vida'][i%4]}));
 save.progress={charId:G.charId,stage:idx,score:G.score,lives:G.lives};persist();
 AU.music(idx);
}
function charH(){return H*(H>W?.34:.46);}
function depthY(y){return lerp(groundTop()+(groundBot()-groundTop())*.16,groundBot(),y);}
function depthScale(y){return .82+.34*y;}
function spawnWave(w){
 const st=STAGES[G.stage];
 w.list.forEach((type,i)=>{
  const t=ENEMY_TYPES[type],fromRight=i%2===0;
  G.enemies.push({type,sheet:t.sheet,atk:t.atk,name:t.names[irnd(0,t.names.length-1)]+' · '+t.name,
   x:G.cam+(fromRight?W+36+i*64:-36-i*64),y:rnd(.15,.9),z:0,vz:0,hp:t.hp*(1+G.stage*.12)* (save.diff==='leve'?.8:1),maxhp:t.hp*(1+G.stage*.12),
   speed:t.speed*rnd(.9,1.1),dmg:t.dmg*diffMul(),score:t.score,scale:t.scale,face:fromRight?-1:1,pose:POSE.walk1,anim:rnd(0,9),
   state:'enter',stateT:0,cd:rnd(t.cd[0],t.cd[1]),flash:0,hitDone:false,hitCount:0,strafe:rnd(-.25,.25),boss:false});
 });
 AU.sfx('go');
}
function spawnBoss(){
 G.boss={type:'boss',sheet:'dario',atk:'boss',name:'DARIO VELLOSO · O DONO DO CAIS',x:G.cam+W-30,y:.55,z:0,vz:0,
  hp:460*(save.diff==='leve'?.7:1),maxhp:460,speed:128,dmg:15*diffMul(),score:5000,scale:1.14,face:-1,pose:POSE.walk1,anim:0,
  state:'enter',stateT:0,cd:1.2,flash:0,hitDone:false,strafe:0,boss:true,phase:1,specialCd:5};
 G.enemies.push(G.boss);G.bossIntro=2.6;AU.sfx('boss');shake=Math.max(shake,8);
}
function burst(x,y,n,color,speed,size){
 for(let i=0;i<n;i++){const a=rnd(0,TAU),v=rnd(speed*.3,speed);G.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,life:rnd(.25,.6),t:0,color,size:rnd(size*.5,size)});}
}
function floatText(x,y,s,color){G.floats.push({x,y,s,color,t:0});}
function hurtEnemy(e,dmg,knock,fromX,pierce){
 if(e.state==='down'||e.state==='dead')return;
 const t=ENEMY_TYPES[e.type];
 if(e.state==='block'&&(e.boss||(t&&t.blockChance))){dmg=Math.round(dmg*.15);knock=0;AU.sfx('swing');floatText(e.x,depthY(e.y)-charH()*e.scale,'DEFENDEU','#cbd5e1');}
 const armored=!!(t&&t.poise&&e.state==='attack'&&!pierce&&dmg<9000);
 e.hp-=dmg;e.flash=.12;e.face=fromX<e.x?-1:1;
 burst(e.x,depthY(e.y)-charH()*.62*e.scale,7,'#ffd166',190,5);
 floatText(e.x,depthY(e.y)-charH()*e.scale-14,'-'+dmg,'#fff');
 G.player.energy=clamp(G.player.energy+dmg*.55,0,100);
 if(e.hp<=0){e.hp=0;e.state='dead';e.stateT=0;e.vz=260;e.z=Math.max(e.z,1);e.kvx=(e.x<fromX?-1:1)*230;G.score+=e.score;G.kos++;AU.sfx('ko');floatText(e.x,depthY(e.y)-charH()*e.scale-34,'K.O.! +'+e.score,'#facc15');hitstop=Math.max(hitstop,.06);shake=Math.max(shake,5);}
 else if(armored){floatText(e.x,depthY(e.y)-charH()*e.scale-30,'FIRME!','#fbbf24');}
 else if(knock){e.state='down';e.stateT=0;e.vz=300;e.z=Math.max(e.z,1);e.kvx=(e.x<fromX?-1:1)*knock;hitstop=Math.max(hitstop,.045);}
 else{e.state='hurt';e.stateT=0;e.x+=(e.x<fromX?-1:1)*16;}
}
function hurtPlayer(dmg,fromX,knock){
 const p=G.player;if(p.invuln>0||p.dead||p.z>40)return;
 if(p.state==='block'){dmg=Math.round(dmg*.18);knock=0;AU.sfx('swing');burst(p.x,depthY(p.y)-charH()*.6,6,'#93c5fd',160,4);floatText(p.x,depthY(p.y)-charH()-12,'DEFESA','#93c5fd');}
 p.hp-=dmg;p.flash=.14;flashRed=.25;shake=Math.max(shake,4);AU.sfx('hurt');
 burst(p.x,depthY(p.y)-charH()*.62,8,'#f87171',200,5);
 if(p.hp<=0){p.hp=0;p.dead=true;p.state='down';p.stateT=0;p.vz=280;p.z=1;p.kvx=(p.x<fromX?-1:1)*200;AU.sfx('ko');}
 else if(knock){p.state='down';p.stateT=0;p.vz=290;p.z=1;p.kvx=(p.x<fromX?-1:1)*knock;p.invuln=1.1;}
 else{p.state='hurt';p.stateT=0;p.invuln=.55;p.x+=(p.x<fromX?-1:1)*18;}
}
function playerAttack(kind){
 const p=G.player,c=CHARS[G.charId];
 if(kind==='punch'){
  p.combo=(p.comboT>0)?(p.combo+1)%3:0;p.comboT=.85;p.state='punch';p.stateT=0;p.hitDone=false;AU.sfx('swing');
 }else if(kind==='kick'){p.state='kick';p.stateT=0;p.hitDone=false;AU.sfx('swing');}
 else if(kind==='air'){p.state='air';p.stateT=0;p.hitDone=false;AU.sfx('swing');}
 else if(kind==='special'){
  if(p.energy<50){floatText(p.x,depthY(p.y)-charH()-16,'SEM ENERGIA!','#fbbf24');AU.sfx('ui');return;}
  p.energy-=50;p.state='special';p.stateT=0;p.hitDone=false;AU.sfx('special');shake=Math.max(shake,7);
  burst(p.x,depthY(p.y)-charH()*.4,34,c.color,340,7);
 }
}
function meleeHit(range,dmg,knock,air){
 const p=G.player;let hit=false;
 const targets=[...G.enemies.filter(e=>e.state!=='dead'&&e.state!=='down'),...G.barrels.filter(b=>!b.broken)];
 for(const e of targets){
  const dx=(e.x-p.x)*p.face,dy=Math.abs(e.y-p.y);
  if(dx>-24&&dx<range&&dy<.20){
   hit=true;
   if(e.loot!==undefined){e.hp-=dmg;e.flash=.12;burst(e.x,depthY(e.y)-charH()*.35,8,'#c98a4b',220,6);AU.sfx('punch');
    if(e.hp<=0){e.broken=true;AU.sfx('break');burst(e.x,depthY(e.y)-charH()*.3,26,'#a06a35',300,8);G.pickups.push({x:e.x,y:e.y,kind:e.loot,t:0});G.score+=50;}}
   else hurtEnemy(e,dmg,knock,p.x);
  }
 }
 if(hit)AU.sfx(knock?'kick':'punch');
 return hit;
}
function updatePlay(dt,inp){
 const st=STAGES[G.stage],p=G.player,c=CHARS[G.charId];
 G.stageT+=dt;if(G.introT>0)G.introT-=dt;
 if(G.bossIntro>0)G.bossIntro-=dt;
 // gatilhos de onda / chefe
 if(!G.lockX&&G.enemies.length===0){
  if(G.waveIdx<st.waves.length&&p.x>=st.waves[G.waveIdx].x-260){G.lockX=p.x+W*.28;spawnWave(st.waves[G.waveIdx]);G.waveIdx++;}
  else if(st.bossX&&!G.boss&&p.x>=st.bossX-320){G.lockX=p.x+W*.24;spawnBoss();}
 }
 const locked=G.enemies.some(e=>e.state!=='dead')||(G.boss&&G.boss.state!=='dead');
 if(!locked&&G.lockX){G.lockX=null;if(G.waveIdx<st.waves.length||(st.bossX&&!G.boss)) {G.goT=2.4;AU.sfx('go');}}
 if(G.goT>0)G.goT-=dt;
 // fim de fase
 const allDone=G.waveIdx>=st.waves.length&&(!st.bossX||(G.boss&&G.boss.state==='dead'))&&G.enemies.every(e=>e.state==='dead');
 if(allDone&&!p.dead){
  G.clearT+=dt;
  if(G.clearT>1.4){
   if(G.stage>=4){G.score+=2000;if(G.score>save.record)save.record=G.score;save.progress=null;persist();slideIdx=0;setState('ending');AU.music(9);return;}
   G.score+=500+Math.round(p.hp)*5;startStage(G.stage+1);return;
  }
 }else G.clearT=0;

 /* jogador */
 p.anim+=dt;if(p.invuln>0)p.invuln-=dt;if(p.flash>0)p.flash-=dt;if(p.comboT>0)p.comboT-=dt;if(p.slowT>0)p.slowT-=dt;
 if(p.z>0||p.vz>0){p.z+=p.vz*dt;p.vz-=1500*dt;if(p.z<=0){p.z=0;p.vz=0;burst(p.x,depthY(p.y),8,'rgba(255,255,255,.7)',120,4);if(p.state==='jump'||p.state==='air'){p.state='idle';p.stateT=0;}}}
 const busy=['punch','kick','special','hurt','down'].includes(p.state);
 if(!p.dead){
  if(inp.pause){togglePause();return;}
  if(p.z>0){
   p.x+=inp.x*c.speed*.92*(p.slowT>0?.55:1)*dt;p.y=clamp(p.y+inp.y*.55*dt,0,1);
   if(inp.x)p.face=inp.x>0?1:-1;
   if((inp.punch||inp.kick)&&p.state!=='air')playerAttack('air');
   if(p.state==='air'){p.stateT+=dt;if(!p.hitDone&&p.stateT>.05){p.hitDone=true;meleeHit(150,c.kick+4,330,true);}}
  }else if(!busy){
   if(inp.block){p.state='block';}
   else if(inp.special)playerAttack('special');
   else if(inp.punch)playerAttack('punch');
   else if(inp.kick)playerAttack('kick');
   else if(inp.jump){p.vz=640;p.z=1;p.state='jump';p.stateT=0;AU.sfx('jump');}
   else{
    p.state=(Math.abs(inp.x)>.12||Math.abs(inp.y)>.12)?'walk':'idle';
    p.x+=inp.x*c.speed*(p.slowT>0?.55:1)*dt;p.y=clamp(p.y+inp.y*.62*(p.slowT>0?.65:1)*dt,0,1);
    if(Math.abs(inp.x)>.12)p.face=inp.x>0?1:-1;
   }
  }else{
   p.stateT+=dt;
   const dur={punch:c.comboT,kick:.42,special:.55,hurt:.32,down:1.05}[p.state]||.3;
   if(p.state==='punch'&&!p.hitDone&&p.stateT>.07){p.hitDone=true;const third=p.combo===2;meleeHit(138,third?c.punch+7:c.punch,third?340:0);}
   if(p.state==='kick'&&!p.hitDone&&p.stateT>.11){p.hitDone=true;meleeHit(152,c.kick,360);}
   if(p.state==='special'&&!p.hitDone&&p.stateT>.12){p.hitDone=true;
    G.enemies.filter(e=>e.state!=='dead'&&e.state!=='down').forEach(e=>{if(Math.abs(e.x-p.x)<240&&Math.abs(e.y-p.y)<.42)hurtEnemy(e,c.special,420,p.x,true);});
    G.barrels.filter(b=>!b.broken&&Math.abs(b.x-p.x)<240).forEach(b=>{b.broken=true;G.pickups.push({x:b.x,y:b.y,kind:b.loot,t:0});burst(b.x,depthY(b.y)-40,20,'#a06a35',280,7);});
   }
   if(p.state==='down'&&p.kvx){p.x+=p.kvx*dt;p.kvx*=Math.pow(.02,dt);}
   if(p.stateT>=dur){p.state=p.dead?'down':'idle';p.stateT=0;if(p.dead){/* tratado abaixo */}}
  }
  if(p.state==='block'&&!inp.block)p.state='idle';
 }
 p.x=clamp(p.x,40,st.len-40);
 if(G.lockX)p.x=clamp(p.x,G.cam+36,G.cam+W-36);
 // morte / continue
 if(p.dead&&p.z===0){
  G.overT+=dt;
  if(G.overT>1.6){
   if(G.lives>0){G.lives--;p.dead=false;p.hp=p.maxhp;p.energy=Math.max(p.energy,40);p.state='getup';p.stateT=0;p.invuln=2;G.overT=0;floatText(p.x,depthY(p.y)-charH()-20,'VIDA EXTRA!','#4ade80');}
   else{setState('gameover');G.contT=10;AU.music(-1);return;}
  }
 }else G.overT=0;
 if(p.state==='getup'){p.stateT+=dt;if(p.stateT>.5){p.state='idle';p.stateT=0;}}

 /* câmera */
 const targetCam=clamp(p.x-W*.42,0,Math.max(0,st.len-W));
 if(G.lockX){/* travada */}
 else G.cam=lerp(G.cam,targetCam,Math.min(1,dt*5));
 G.cam=clamp(G.cam,0,Math.max(0,st.len-W+120));

 /* inimigos */
 for(const e of G.enemies){
  e.anim+=dt;if(e.flash>0)e.flash-=dt;
  if(e.z>0||e.vz>0){e.z+=e.vz*dt;e.vz-=1500*dt;if(e.z<=0){e.z=0;e.vz=0;burst(e.x,depthY(e.y),7,'rgba(255,255,255,.6)',110,4);}}
  if(e.state==='dead'){e.stateT+=dt;if(e.kvx){e.x+=e.kvx*dt;e.kvx*=Math.pow(.02,dt);}continue;}
  if(e.state==='down'){e.stateT+=dt;if(e.kvx){e.x+=e.kvx*dt;e.kvx*=Math.pow(.02,dt);}if(e.stateT>1.0&&e.z===0){e.state='getup';e.stateT=0;}continue;}
  if(e.state==='getup'){e.stateT+=dt;if(e.stateT>.45){e.state='chase';e.stateT=0;e.cd=Math.max(e.cd,.5);}continue;}
  if(e.state==='hurt'){e.stateT+=dt;if(e.stateT>.3){e.state='chase';e.stateT=0;}continue;}
  if(e.state==='block'){e.stateT+=dt;if(e.stateT>.55){e.state='chase';e.stateT=0;e.cd=Math.min(e.cd,.28);}continue;}
  if(e.state==='attack'||e.state==='special'){
   const t=ENEMY_TYPES[e.type];
   e.stateT+=dt;
   if(e.state==='special'&&e.boss)e.x+=e.face*330*dt;
   if(t&&t.dash&&e.stateT>Math.max(0,t.windup-.10)&&e.stateT<t.windup+.16)e.x+=e.face*t.dash*dt;
   const hitAt=e.boss?.16:t.windup, hits=t&&t.hits?t.hits:1;
   if(e.hitCount<hits&&e.stateT>=hitAt+e.hitCount*.19){
    e.hitCount++;e.hitDone=true;
    const dx=(p.x-e.x)*e.face,dy=Math.abs(p.y-e.y);
    if(t&&t.projectile){
     G.projectiles.push({x:e.x+e.face*54,y:e.y,z:charH()*.62,vx:e.face*455,dmg:e.dmg*t.dmgMul,t:0,life:1.05});
     AU.sfx('swing');burst(e.x+e.face*58,depthY(e.y)-charH()*.62,12,'#2dd4bf',150,6);
    }else if(t&&t.aoe){
     shake=Math.max(shake,8);AU.sfx('special');burst(e.x,depthY(e.y)-8,30,'#f59e0b',330,7);
     if(Math.abs(p.x-e.x)<t.range&&dy<.30&&p.z<46)hurtPlayer(e.dmg*t.dmgMul,e.x,t.knock);
    }else{
     const range=e.boss?(e.state==='special'?190:150):t.range;
     if(dx>-24&&dx<range&&dy<.21&&p.z<50){
      hurtPlayer(e.dmg*(e.boss?(e.state==='special'?1.5:1):t.dmgMul),e.x,e.boss?(e.state==='special'?300:0):t.knock);
      if(t&&t.throw&&!p.dead)p.x=clamp(p.x+e.face*t.throw,40,STAGES[G.stage].len-40);
     }else AU.sfx('swing');
    }
   }
   const dur=e.boss?(e.state==='special'?.6:.45):t.dur;
   if(e.stateT>dur){e.state='chase';e.stateT=0;e.hitCount=0;
    e.cd=rnd(t?t.cd[0]:.8,t?t.cd[1]:1.6)*(save.diff==='leve'?1.35:1);if(e.boss)e.cd*=e.phase===2?.62:.85;}
   continue;
  }
  // enter / chase
  const t=ENEMY_TYPES[e.type];
  e.cd-=dt;if(e.boss)e.specialCd-=dt;
  const dx=p.x-e.x,dy=p.y-e.y;
  e.face=dx>=0?1:-1;
  const wantX=e.boss?118:(t&&t.keep?t.keep:104);
  if(Math.abs(dx)>wantX)e.x+=Math.sign(dx)*e.speed*dt;
  else if(Math.abs(dx)<wantX*.62)e.x-=Math.sign(dx)*e.speed*.55*dt;
  const targetY=clamp(p.y+e.strafe,0,1);
  if(Math.abs(targetY-e.y)>.03)e.y+=Math.sign(targetY-e.y)*.42*dt;
  e.state=(e.x<G.cam-60||e.x>G.cam+W+60)?'enter':'chase';
  // açougueiro (bandeja) e guarda (cassetete) defendem o golpe do jogador e contra-atacam
  if(!p.dead&&t&&t.blockChance&&e.cd>0&&Math.abs(dx)<168&&Math.abs(dy)<.20&&
     ['punch','kick','air'].includes(p.state)&&Math.random()<t.blockChance*.05){
   e.state='block';e.stateT=0;
  }else if(!p.dead&&e.cd<=0&&Math.abs(dx)<(e.boss?150:t.trigger)&&Math.abs(dy)<.19&&p.z<60){
   if(e.boss&&e.specialCd<=0&&e.phase===2){e.state='special';e.stateT=0;e.hitDone=false;e.hitCount=0;e.specialCd=4.2;AU.sfx('special');burst(e.x,depthY(e.y)-charH()*.5,22,'#a78bfa',300,6);}
   else if(e.boss&&Math.random()<.22){e.state='block';e.stateT=0;}
   else{e.state='attack';e.stateT=0;e.hitDone=false;e.hitCount=0;}
  }
  if(e.boss){const ratio=e.hp/e.maxhp;if(ratio<.5&&e.phase===1){e.phase=2;e.speed=172;floatText(e.x,depthY(e.y)-charH()*e.scale-30,'DARIO FURIOSO!','#f87171');AU.sfx('boss');shake=Math.max(shake,7);burst(e.x,depthY(e.y)-charH()*.5,30,'#a78bfa',320,7);}}
  e.x=clamp(e.x,G.cam-160,G.cam+W+160);
 }
 G.enemies=G.enemies.filter(e=>!(e.state==='dead'&&e.stateT>1.6));
 if(G.boss&&G.boss.state==='dead'&&G.boss.stateT>1.6&&!G.enemies.includes(G.boss)){/* mantém referência p/ fim de fase */}
 /* projéteis (spray do grafiteiro: dano + lentidão, pulo desvia) */
 for(const pr of G.projectiles){pr.t+=dt;pr.x+=pr.vx*dt;
  if(!p.dead&&Math.abs(pr.x-p.x)<44&&Math.abs(pr.y-p.y)<.17&&p.z<64){
   pr.got=true;const hpBefore=p.hp;hurtPlayer(pr.dmg,pr.x-pr.vx*.01,0);
   if(p.hp<hpBefore&&!p.dead){p.slowT=1.25;floatText(p.x,depthY(p.y)-charH()-28,'SPRAY! LENTO','#2dd4bf');}
   burst(pr.x,depthY(pr.y)-pr.z,16,'#2dd4bf',180,6);
  }}
 G.projectiles=G.projectiles.filter(pr=>!pr.got&&pr.t<pr.life);
 /* itens */
 for(const pk of G.pickups){pk.t+=dt;
  if(Math.abs(pk.x-p.x)<56&&Math.abs(pk.y-p.y)<.18&&p.z<60&&!p.dead){
   pk.got=true;AU.sfx('pickup');
   if(pk.kind==='vida'){p.hp=clamp(p.hp+38,0,p.maxhp);floatText(p.x,depthY(p.y)-charH()-16,'+VIDA','#4ade80');}
   else if(pk.kind==='energia'){p.energy=100;floatText(p.x,depthY(p.y)-charH()-16,'ENERGIA MÁX!','#facc15');}
   else{G.score+=500;floatText(p.x,depthY(p.y)-charH()-16,'+500','#fde68a');}
   burst(p.x,depthY(p.y)-charH()*.6,14,'#fde68a',200,5);
  }}
 G.pickups=G.pickups.filter(pk=>!pk.got&&pk.t<14);
 G.barrels.forEach(b=>{if(b.flash>0)b.flash-=dt;});
 /* partículas e textos */
 G.parts.forEach(pt=>{pt.t+=dt;pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;pt.vy+=620*dt;});
 G.parts=G.parts.filter(pt=>pt.t<pt.life);
 G.floats.forEach(f=>{f.t+=dt;f.y-=44*dt;});
 G.floats=G.floats.filter(f=>f.t<.95);
}

/* ---------- desenho da luta ---------- */
function poseFor(e,isPlayer){
 const a=e.anim;
 switch(e.state){
  case 'idle':return Math.floor(a*2.2)%2?POSE.idle2:POSE.idle;
  case 'walk':case 'chase':case 'enter':return Math.floor(a*7)%2?POSE.walk2:POSE.walk1;
  case 'jump':return POSE.jump;
  case 'air':return POSE.airkick;
  case 'block':return POSE.block;
  case 'punch':return POSE.punch;
  case 'kick':return POSE.kick;
  case 'special':return POSE.special;
  case 'attack':{const t=ENEMY_TYPES[e.type];return POSE[t?t.atkPose:'punch']||POSE.punch;}
  case 'hurt':return POSE.hurt;
  case 'down':case 'dead':return e.z>24?POSE.hurt:POSE.down;
  case 'getup':return POSE.getup;
  default:return POSE.idle;
 }
}
function drawFighter(e,isPlayer){
 const sx=e.x-G.cam,sy=depthY(e.y),h=charH()*depthScale(e.y)*(e.scale||1);
 if(sx<-220||sx>W+220)return;
 // sombra de contato
 const shScale=clamp(1-e.z/340,.35,1);
 ctx.fillStyle='rgba(0,0,0,.42)';ctx.beginPath();ctx.ellipse(sx,sy+4,h*.30*shScale,h*.055*shScale,0,0,TAU);ctx.fill();
 let alpha=1;
 if(isPlayer&&e.invuln>0&&e.state!=='down')alpha=Math.floor(time*14)%2?.45:1;
 if(e.state==='dead')alpha=clamp(1.5-e.stateT,0,1);
 const sheet=isPlayer?G.charId:e.sheet;
 const bob=(e.state==='idle')?Math.sin(e.anim*4.4)*2:0;
 drawSprite(ctx,sheet,poseFor(e,isPlayer),sx,sy-e.z+bob,h,e.face<0,0,1,e.flash>0,alpha);
 // nome + vida do inimigo
 if(!isPlayer&&e.state!=='dead'&&!e.boss){
  const bw=Math.min(118,Math.max(64,h*.52)),bx=sx-bw/2,by=sy-e.z-h-24;
  ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(bx-2,by-13,bw+4,26);
  txt(e.name,sx,by-6,10,'#fff');
  ctx.fillStyle='#3f1d1d';ctx.fillRect(bx,by+2,bw,7);
  ctx.fillStyle=e.hp/e.maxhp>.35?'#4ade80':'#f87171';ctx.fillRect(bx,by+2,bw*clamp(e.hp/e.maxhp,0,1),7);
 }
}
function drawBarrel(b){
 const sx=b.x-G.cam,sy=depthY(b.y),h=charH()*.52*depthScale(b.y),w=h*.62;
 if(sx<-120||sx>W+120)return;
 ctx.fillStyle='rgba(0,0,0,.4)';ctx.beginPath();ctx.ellipse(sx,sy+3,w*.55,7,0,0,TAU);ctx.fill();
 const g=ctx.createLinearGradient(sx-w/2,0,sx+w/2,0);
 g.addColorStop(0,b.flash>0?'#fff':'#6b4a2e');g.addColorStop(.5,b.flash>0?'#fff':'#a06a35');g.addColorStop(1,b.flash>0?'#fff':'#54381f');
 ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(sx,sy-h,w/2,h*.13,0,Math.PI,0);ctx.lineTo(sx+w/2,sy);ctx.ellipse(sx,sy,w/2,h*.13,0,0,Math.PI);ctx.closePath();ctx.fill();
 ctx.strokeStyle='rgba(0,0,0,.5)';ctx.lineWidth=3;
 [.18,.5,.82].forEach(f=>{ctx.beginPath();ctx.ellipse(sx,sy-h*f,w/2,h*.13,0,0,Math.PI);ctx.stroke();});
 ctx.fillStyle='rgba(255,255,255,.25)';ctx.beginPath();ctx.ellipse(sx,sy-h,w/2,h*.13,0,0,TAU);ctx.fill();
}
function drawPickup(pk){
 const sx=pk.x-G.cam,sy=depthY(pk.y)-34-Math.sin(pk.t*5)*7;
 ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(sx,depthY(pk.y)+3,22,6,0,0,TAU);ctx.fill();
 circ(sx,sy,21,'rgba(0,0,0,.55)');ctx.strokeStyle='#facc15';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(sx,sy,21,0,TAU);ctx.stroke();
 txt(pk.kind==='vida'?'🍗':pk.kind==='energia'?'⚡':'★',sx,sy+1,22,'#fff');
}
function bar(x,y,w,h,ratio,color,bg){
 ctx.fillStyle=bg||'rgba(0,0,0,.6)';ctx.fillRect(x-2,y-2,w+4,h+4);
 ctx.fillStyle='#2a0f14';ctx.fillRect(x,y,w,h);
 ctx.fillStyle=color;ctx.fillRect(x,y,w*clamp(ratio,0,1),h);
 ctx.fillStyle='rgba(255,255,255,.28)';ctx.fillRect(x,y,w*clamp(ratio,0,1),h*.38);
}
function drawHUD(){
 const p=G.player,c=CHARS[G.charId],st=STAGES[G.stage];
 const port=H>W,bw=port?W*.54:Math.min(W*.30,260);
 ctx.fillStyle='rgba(8,4,18,.62)';ctx.fillRect(0,0,W,H>W?86:64);
 // retrato
 ctx.save();ctx.beginPath();ctx.rect(8,6,52,52);ctx.clip();ctx.fillStyle='#241638';ctx.fillRect(8,6,52,52);
 drawSprite(ctx,G.charId,POSE.idle,34,60,74,false);ctx.restore();
 ctx.strokeStyle=c.color;ctx.lineWidth=2.5;ctx.strokeRect(8,6,52,52);
 txt(c.name,68,17,port?13:Math.max(13,H*.034),c.color,'left');
 bar(68,28,bw,15,p.hp/p.maxhp,p.hp/p.maxhp>.3?'#4ade80':'#f87171');
 bar(68,47,bw*.82,10,p.energy/100,p.energy>=50?'#facc15':'#a16207');
 txt('ESPECIAL '+(p.energy>=50?'PRONTO!':Math.floor(p.energy)+'/50'),72,52,9,p.energy>=50?'#111':'#fde68a','left');
 if(port)txt('♥'.repeat(Math.max(0,G.lives+1)),68,76,15,'#f87171','left');
 else txt('♥'.repeat(Math.max(0,G.lives+1)),76+bw*.82,52,14,'#f87171','left');
 if(port){panel(W/2-130,88,260,48,12,'rgba(8,4,20,.78)','rgba(250,204,21,.5)');shadowText('PONTOS '+G.score,W/2,104,17,'#fff');txt(st.name,W/2,124,12,'#fde68a');}
 else{const cx=W*.585; // coluna central livre: longe da barra de vida e dos botoes
 shadowText('PONTOS '+G.score,cx,17,Math.max(14,H*.038),'#fff');
 txt(st.name,cx,38,Math.max(11,H*.03),'#fde68a');
 if(save.record)txt('RECORDE '+Math.max(save.record,G.score),cx,56,11,'#cbd5e1');}
 // progresso da fase
 const pw=Math.min(W*.5,420),px=W/2-pw/2,py=H-14;
 ctx.fillStyle='rgba(0,0,0,.5)';ctx.fillRect(px,py,pw,7);
 ctx.fillStyle='#f59e0b';ctx.fillRect(px,py,pw*clamp(p.x/st.len,0,1),7);
 txt('▶',px+pw*clamp(p.x/st.len,0,1),py+3,12,'#fff');
 // barra do chefe
 if(G.boss&&G.boss.state!=='dead'){
  const bwid=Math.min(W*.72,620),bx=W/2-bwid/2,by=port?148:74;
  shadowText('👑 '+G.boss.name,W/2,by,Math.max(14,H*.04),'#fca5a5');
  bar(bx,by+14,bwid,16,G.boss.hp/G.boss.maxhp,G.boss.phase===2?'#ef4444':'#a78bfa');
 }
 if(G.bossIntro>0){
  ctx.fillStyle='rgba(20,2,10,'+clamp(G.bossIntro,0,.55)+')';ctx.fillRect(0,H*.30,W,H*.24);
  shadowText('⚠ DARIO VELLOSO ⚠',W/2,H*.39,Math.min(44,W*.07),'#f87171');
  txt('O DONO DO CAIS',W/2,H*.47,Math.min(20,W*.035),'#fde68a');
 }
 if(G.introT>0){
  const a=clamp(G.introT,0,1);
  ctx.fillStyle='rgba(6,3,14,'+(.62*a)+')';ctx.fillRect(0,H*.26,W,H*.30);
  ctx.globalAlpha=a;
  shadowText(st.name,W/2,H*.36,Math.min(38,W*.058),'#facc15');
  wrapText(st.sub,W/2,H*.45,Math.min(19,W*.032),'#fff',W*.86);
  ctx.globalAlpha=1;
 }
 if(G.goT>0&&!G.lockX){
  const bounce=Math.abs(Math.sin(time*7))*12;
  shadowText('GO! ▶▶',W-118,H*.34-bounce,Math.min(42,W*.07),'#4ade80');
 }
 if(p.dead&&G.lives>=0&&G.overT>.4)shadowText('K.O.!',W/2,H*.4,Math.min(64,W*.11),'#f87171');
}
function wrapText(s,x,y,size,color,maxW,align,lineH){
 ctx.font='700 '+size+'px "Trebuchet MS",Verdana,sans-serif';
 const words=s.split(' ');let line='',yy=y;
 for(const w of words){const test=line?line+' '+w:w;
  if(ctx.measureText(test).width>maxW&&line){txt(line,x,yy,size,color,align||'center',700);line=w;yy+=lineH||size*1.32;}
  else line=test;}
 if(line)txt(line,x,yy,size,color,align||'center',700);
 return yy;
}
function drawPlay(){
 const st=STAGES[G.stage];
 ctx.save();
 if(shake>0)ctx.translate(rnd(-shake,shake),rnd(-shake,shake)*.6);
 drawScene(st.scene,G.cam,time);
 const drawables=[];
 G.barrels.filter(b=>!b.broken).forEach(b=>drawables.push({y:b.y,f:()=>drawBarrel(b)}));
 G.pickups.forEach(pk=>drawables.push({y:pk.y,f:()=>drawPickup(pk)}));
 G.enemies.forEach(e=>drawables.push({y:e.y,f:()=>drawFighter(e,false)}));
 drawables.push({y:G.player.y,f:()=>drawFighter(G.player,true)});
 drawables.sort((a,b)=>a.y-b.y).forEach(d=>d.f());
 // marcador do jogador: anel no chao + seta sobre a cabeca (nunca some na briga)
 {const p=G.player,sx=p.x-G.cam,sy=depthY(p.y),col=CHARS[G.charId].color;
  const pulse=1+Math.sin(time*6)*.08;
  ctx.strokeStyle=col;ctx.lineWidth=3.5;ctx.beginPath();ctx.ellipse(sx,sy+5,34*pulse,10*pulse,0,0,TAU);ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(sx,sy+5,39*pulse,12*pulse,0,0,TAU);ctx.stroke();
  const ay=sy-p.z-charH()*depthScale(p.y)*.90-8+Math.sin(time*5)*3;
  ctx.fillStyle=col;ctx.strokeStyle='#fff';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(sx-11,ay-12);ctx.lineTo(sx+11,ay-12);ctx.lineTo(sx,ay+2);ctx.closePath();ctx.fill();ctx.stroke();}
 // especial: onda
 if(G.player.state==='special'){
  const sx=G.player.x-G.cam,sy=depthY(G.player.y)-charH()*.4,r=60+G.player.stateT*420;
  ctx.strokeStyle='rgba(250,204,21,'+clamp(1-G.player.stateT*1.8,0,1)+')';ctx.lineWidth=10;
  ctx.beginPath();ctx.ellipse(sx,sy,r,r*.42,0,0,TAU);ctx.stroke();
 }
 // nuvem de spray do grafiteiro
 G.projectiles.forEach(pr=>{const sx=pr.x-G.cam,sy=depthY(pr.y)-pr.z;
  for(let i=0;i<7;i++){ctx.globalAlpha=.30;circ(sx-Math.sign(pr.vx)*i*13,sy+Math.sin(pr.t*18+i)*7,15-i*1.4,'#2dd4bf');}
  ctx.globalAlpha=.9;circ(sx,sy,9,'#99f6e4');});
 ctx.globalAlpha=1;
 G.parts.forEach(pt=>{ctx.globalAlpha=clamp(1-pt.t/pt.life,0,1);circ(pt.x-G.cam,pt.y,pt.size,pt.color);});
 ctx.globalAlpha=1;
 G.floats.forEach(f=>{ctx.globalAlpha=clamp(1-f.t,0,1);shadowText(f.s,f.x-G.cam,f.y,17,f.color);});
 ctx.globalAlpha=1;
 ctx.restore();
 if(flashRed>0){ctx.fillStyle='rgba(220,38,38,'+(flashRed*.55)+')';ctx.fillRect(0,0,W,H);}
 drawHUD();
}

/* ---------- telas ---------- */
let menuBtns=[],selBtns=[];
function panel(x,y,w,h,r,fill,stroke){
 ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2.5;ctx.stroke();}
}
function bigButton(x,y,w,h,label,color,selected){
 const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,.55)');
 ctx.save();if(selected){ctx.shadowColor=color;ctx.shadowBlur=22;}
 panel(x,y,w,h,14,g,selected?'#fff':'rgba(255,255,255,.45)');ctx.restore();
 shadowText(label,x+w/2,y+h/2,Math.min(22,h*.42),'#fff');
 return{x,y,w,h};
}
function drawMenu(){
 drawScene(3,time*36,time);
 ctx.fillStyle='rgba(6,3,16,.38)';ctx.fillRect(0,0,W,H);
 // lutadores em pose
 const port=H>W,U=Math.min(H,540);
 const baseY=H*.94,bh=port?H*.36:H*.72;
 drawSprite(ctx,'rocco',POSE.idle,W*.13,baseY,bh,false);
 drawSprite(ctx,'maya',Math.floor(time*1.6)%2?POSE.punch:POSE.kick,W*.87,baseY,bh,true);
 if(W>620)drawSprite(ctx,'tales',POSE.special,W*.72,baseY,bh*.92,true);
 // título
 const tw=Math.min(W*.92,760);
 panel(W/2-tw/2,H*.045,tw,U*.30,20,'rgba(10,5,24,.72)','rgba(250,204,21,.65)');
 txt('JWJ PRODUÇÕES APRESENTA',W/2,H*.045+U*.05,Math.max(12,U*.032),'#fde68a');
 ctx.save();ctx.shadowColor='#dc2626';ctx.shadowBlur=26;
 shadowText('RUA BRAVA',W/2,H*.045+U*.14,Math.min(84,W*.115),'#facc15');ctx.restore();
 txt('— PORTO SEM LEI —',W/2,H*.045+U*.24,Math.max(15,U*.042),'#fff');
 const bw=Math.min(W*.78,360),bh2=Math.max(46,U*.105),bx=W/2-bw/2;let by=port?H*.30:H*.40;
 const items=[['▶  JOGAR','play','#dc2626']];
 if(save.progress)items.push(['↻  CONTINUAR · FASE '+(save.progress.stage+1),'continue','#2563eb']);
 items.push(['🥊  COMO JOGAR','howto','#059669']);
 items.push(['⚙  DIFICULDADE: '+(save.diff==='leve'?'LEVE':'MÉDIA'),'diff','#7c3aed']);
 items.push([(save.sound?'🔊  SOM: LIGADO':'🔇  SOM: DESLIGADO'),'sound','#475569']);
 menuBtns=items.map((it,i)=>{const b=bigButton(bx,by+i*(bh2+10),bw,bh2,it[0],it[2],menuIdx===i);b.action=it[1];return b;});
 if(save.record)shadowText('🏆 RECORDE: '+save.record+' PONTOS',W/2,by+items.length*(bh2+10)+16,15,'#fde68a');
 txt(port?'5 fases · 3 lutadores · chefe: Dario Velloso':'5 fases · 3 lutadores · 1 chefe: Dario Velloso, o Dono do Cais',W/2,H-16,port?12:Math.max(11,U*.028),'rgba(255,255,255,.85)');
 if(howto){
  ctx.fillStyle='rgba(4,2,10,.82)';ctx.fillRect(0,0,W,H);
  const pw=Math.min(W*.92,640),ph=Math.min(H*.9,470);
  panel(W/2-pw/2,H/2-ph/2,pw,ph,18,'rgba(16,10,34,.97)','#facc15');
  shadowText('COMO JOGAR',W/2,H/2-ph/2+36,28,'#facc15');
  const lines=['🕹  Analógico (esquerda) ou setas/WASD: andar e mudar de faixa',
   '👊  SOCO (J): combo de 3 — o terceiro derruba',
   '🦵  CHUTE (K): forte, derruba direto',
   '⬆  PULO (L/espaço) + SOCO no ar: ataque aéreo',
   '⚡  ESPECIAL (U): gasta 50 de energia, acerta em volta',
   '🛡  DEF (B/Shift): segura para defender',
   '🛢  Quebre barris: vida 🍗, energia ⚡ e pontos ★',
   '🎮  Controle: analógico + X soco · B chute · A pulo · Y especial',
   '⏸  P ou botão pausa · Música e sons sintetizados'];
  lines.forEach((l,i)=>txt(l,W/2-pw/2+20,H/2-ph/2+82+i*((ph-150)/lines.length),Math.min(16,pw*.036),'#fff','left',600));
  bigButton(W/2-110,H/2+ph/2-62,220,46,'ENTENDI!','#dc2626',true);
 }
}
function drawSelect(){
 drawScene(0,120,time);
 ctx.fillStyle='rgba(6,3,16,.45)';ctx.fillRect(0,0,W,H);
 const port=H>W;
 shadowText('ESCOLHA SEU LUTADOR',W/2,port?40:H*.07,port?Math.min(30,W*.072):Math.min(40,W*.06),'#facc15');
 txt('Cada um tem história e final próprios',W/2,port?68:H*.125,port?13:Math.max(13,H*.034),'#fff');
 selBtns=CHAR_ORDER.map((id,i)=>{
  const c=CHARS[id],sel=selIdx===i;
  let x,y,cw,ch;
  if(port){cw=W*.94;ch=H*.255;x=W*.03;y=H*.115+i*(ch+12);}
  else{cw=Math.min(W*.305,300);ch=H*.795;const gap=Math.min(18,W*.02);x=W/2-(cw*3+gap*2)/2+i*(cw+gap);y=H*.165+(sel?-8:0);}
  ctx.save();if(sel){ctx.shadowColor=c.color;ctx.shadowBlur=28;}
  panel(x,y,cw,ch,18,sel?'rgba(24,16,48,.94)':'rgba(12,8,28,.82)',sel?c.color:'rgba(255,255,255,.35)');ctx.restore();
  const stats=[['VIDA',c.hp/140],['VELOCIDADE',c.speed/280],['FORÇA',(c.punch+c.kick)/32]];
  if(port){
   const sh=ch*.78;
   ctx.fillStyle='rgba(0,0,0,.4)';ctx.beginPath();ctx.ellipse(x+sh*.5,y+ch-8,sh*.3,8,0,0,TAU);ctx.fill();
   drawSprite(ctx,id,sel?(Math.floor(time*2.4)%2?POSE.idle2:POSE.idle):POSE.idle,x+sh*.5,y+ch-6,sh,false);
   const tx=x+sh*.98,tw2=cw-sh*.98-16;
   txt(c.name,tx,y+36,17,c.color,'left');
   wrapText(c.role,tx,y+50,12,'#e2e8f0',tw2,'left',15);
   wrapText(c.desc.replace(/\n/g,' '),tx,y+86,12.5,'#f1f5f9',tw2,'left',16);
   const labels=['VIDA','VEL.','FORÇA'];
   stats.forEach((st,si)=>{const sx=tx+si*(tw2/3);txt(labels[si],sx,y+ch-34,9.5,'#cbd5e1','left');bar(sx,y+ch-24,tw2/3-8,9,st[1],c.color);});
   if(sel)txt('▼ TOQUE DE NOVO ▼',x+cw-12,y+16,11.5,'#facc15','right');
  }else{
   const sh=ch*.40;
   ctx.fillStyle='rgba(0,0,0,.4)';ctx.beginPath();ctx.ellipse(x+cw/2,y+sh+12,cw*.3,9,0,0,TAU);ctx.fill();
   drawSprite(ctx,id,sel?(Math.floor(time*2.4)%2?POSE.idle2:POSE.idle):POSE.idle,x+cw/2,y+sh+10,sh,false);
   txt(c.name,x+cw/2,y+sh+34,Math.min(19,cw*.075),c.color);
   txt(c.role,x+cw/2,y+sh+56,Math.min(12.5,cw*.05),'#e2e8f0');
   c.desc.split('\n').forEach((l,li)=>txt(l,x+cw/2,y+sh+80+li*17,Math.min(13,cw*.052),'#f1f5f9','center',600));
   stats.forEach((st,si)=>{const sy=y+ch-58+si*21;
    txt(st[0],x+16,sy,11,'#cbd5e1','left');
    bar(x+cw*.44,sy-6,cw*.48,11,st[1],c.color);});
   if(sel)txt('▼ TOQUE DE NOVO / ENTER ▼',x+cw/2,y+16,12.5,'#facc15');
  }
  return{x,y,w:cw,h:ch,id};
 });
 if(!port)txt('◀ ▶ ou toque para escolher',W/2,H-12,12.5,'rgba(255,255,255,.85)');
}
function drawSlides(slides,charId,isEnding){
 const s=slides[slideIdx],c=CHARS[charId];
 drawScene(s.scene,slideIdx*420+time*14,time);
 ctx.fillStyle='rgba(6,3,16,.30)';ctx.fillRect(0,0,W,H);
 // personagem grande animado
 const slideIn=clamp(stateT*2.2,0,1),ease=1-Math.pow(1-slideIn,3);
 const port=H>W;
 const cx=lerp(-W*.2,W*(port?.5:.27),ease),baseY=H*(port?.60:.97),bh=H*(port?.52:.80);
 ctx.fillStyle='rgba(0,0,0,.45)';ctx.beginPath();ctx.ellipse(cx,baseY+6,bh*.3,12,0,0,TAU);ctx.fill();
 const pose=POSE[s.pose]!==undefined?POSE[s.pose]:POSE.idle;
 const bob=Math.sin(time*2.6)*4;
 drawSprite(ctx,charId,pose,cx,baseY+bob,bh,false);
 if(isEnding&&slideIdx===slides.length-1){
  for(let i=0;i<40;i++){const px=((i*173+time*60)%W),py=((i*97+time*110)%H);circ(px,py,3.5,['#facc15','#4ade80','#f472b6','#38bdf8'][i%4]);}
 }
 // caixa de texto legível
 const tx=port?W*.05:W*.46,tw=port?W*.90:W*.51,ty=port?H*.63:H*.13,th=port?H*.27:H*.62;
 panel(tx,ty,tw,th,18,'rgba(8,4,20,.88)',c.color);
 txt(isEnding?'FINAL · '+c.name:(s.who||c.name),tx+24,ty+32,Math.min(20,tw*.045),c.color,'left');
 const size=port?Math.min(19,tw*.046):Math.min(22,tw*.046);
 wrapText(s.text,tx+24,ty+(port?66:78),size,'#fff',tw-48,'left',size*1.42);
 // progresso + botão
 for(let i=0;i<slides.length;i++)circ(W/2+(i-(slides.length-1)/2)*26,H-58,7,i===slideIdx?'#facc15':'rgba(255,255,255,.4)');
 const label=slideIdx<slides.length-1?'CONTINUAR ▶':(isEnding?'🏆 VER PLACAR':'🥊 LUTAR!');
 bigButton(W/2-130,H-46,260,40,label,'#dc2626',true);
 txt((slideIdx+1)+' / '+slides.length,W-44,34,15,'rgba(255,255,255,.9)');
 if(isEnding)shadowText('PONTOS: '+G.score,W/2,34,20,'#fde68a');
}
function drawPause(){
 drawPlay();
 ctx.fillStyle='rgba(4,2,12,.72)';ctx.fillRect(0,0,W,H);
 shadowText('⏸ PAUSA',W/2,H*.24,Math.min(48,W*.08),'#facc15');
 const bw=Math.min(W*.6,340),bh=52,bx=W/2-bw/2;
 menuBtns=[
  Object.assign(bigButton(bx,H*.36,bw,bh,'▶  CONTINUAR','#059669',menuIdx===0),{action:'resume'}),
  Object.assign(bigButton(bx,H*.36+bh+12,bw,bh,save.sound?'🔊  SOM: LIGADO':'🔇  SOM: DESLIGADO','#475569',menuIdx===1),{action:'sound'}),
  Object.assign(bigButton(bx,H*.36+(bh+12)*2,bw,bh,'↻  REINICIAR FASE','#2563eb',menuIdx===2),{action:'restart'}),
  Object.assign(bigButton(bx,H*.36+(bh+12)*3,bw,bh,'🏠  MENU PRINCIPAL','#dc2626',menuIdx===3),{action:'menu'})
 ];
}
function drawGameOver(){
 drawScene(STAGES[G.stage].scene,G.cam,time);
 ctx.fillStyle='rgba(10,2,6,.78)';ctx.fillRect(0,0,W,H);
 const p=G.player;
 drawSprite(ctx,G.charId,POSE.down,W/2,H*.62,H*.4,false);
 shadowText('VOCÊ CAIU...',W/2,H*.20,Math.min(56,W*.09),'#f87171');
 txt(CHARS[G.charId].name+' · '+STAGES[G.stage].name,W/2,H*.29,16,'#fff');
 txt('PONTOS '+G.score+' · K.O.s '+G.kos,W/2,H*.35,16,'#fde68a');
 shadowText('CONTINUAR? '+Math.ceil(G.contT),W/2,H*.655,Math.min(36,W*.06),'#facc15');
 const bw=Math.min(W*.6,340),bx=W/2-bw/2;
 menuBtns=[
  Object.assign(bigButton(bx,H*.70,bw,48,'↻  CONTINUAR DA FASE','#059669',menuIdx===0),{action:'continue2'}),
  Object.assign(bigButton(bx,H*.70+56,bw,48,'🏠  MENU','#dc2626',menuIdx===1),{action:'menu'})
 ];
}
function drawFinalScore(){
 drawScene(0,time*30,time);
 ctx.fillStyle='rgba(6,3,16,.5)';ctx.fillRect(0,0,W,H);
 const bh=H*(H>W?.5:.62);
 drawSprite(ctx,G.charId,POSE.win,W*.13,H*.96,bh,false);
 drawSprite(ctx,'maya',POSE.win,W*.90,H*.96,bh*.82,true);
 shadowText('🏆 PORTO BRAVO ESTÁ LIVRE!',W/2,H*.14,Math.min(44,W*.065),'#facc15');
 txt(CHARS[G.charId].name+' venceu os Donos da Maré',W/2,H*.23,Math.min(20,W*.035),'#fff');
 panel(W/2-Math.min(W*.4,300),H*.30,Math.min(W*.8,600),H*.34,18,'rgba(8,4,20,.88)','#facc15');
 txt('PONTOS FINAIS',W/2,H*.38,16,'#cbd5e1');
 shadowText(String(G.score),W/2,H*.47,Math.min(54,W*.09),'#fde68a');
 txt('K.O.s: '+G.kos+'   ·   Dificuldade: '+(save.diff==='leve'?'LEVE':'MÉDIA'),W/2,H*.56,16,'#fff');
 txt('🏆 RECORDE: '+save.record,W/2,H*.615,16,'#fde68a');
 const bw=Math.min(W*.6,340),bx=W/2-bw/2;
 menuBtns=[
  Object.assign(bigButton(bx,H*.70,bw,50,'🥊  JOGAR DE NOVO','#dc2626',menuIdx===0),{action:'again'}),
  Object.assign(bigButton(bx,H*.70+60,bw,50,'🏠  MENU PRINCIPAL','#2563eb',menuIdx===1),{action:'menu'})
 ];
 if(H>W)txt('RUA BRAVA · JWJ Produções',W/2,H-14,12,'rgba(255,255,255,.85)');
}

/* ---------- fluxo ---------- */
function menuAction(a){
 AU.resume();AU.sfx('select');
 if(a==='play'){howto=false;selIdx=0;setState('select');}
 else if(a==='continue'&&save.progress){newGame(save.progress.charId,save.progress.stage,save.progress.score,save.progress.lives);setState('play');}
 else if(a==='howto'){howto=!howto;}
 else if(a==='diff'){save.diff=save.diff==='leve'?'media':'leve';persist();}
 else if(a==='sound'){AU.setSound(!save.sound);}
 else if(a==='resume'){setState('play');}
 else if(a==='restart'){startStage(G.stage,true);setState('play');}
 else if(a==='menu'){howto=false;menuIdx=0;setState('menu');AU.music(-1);}
 else if(a==='continue2'){G.lives=2;const sc=G.score;startStage(G.stage,true);G.score=sc;setState('play');}
 else if(a==='again'){selIdx=0;setState('select');}
 updateTouch();
}
function chooseChar(id){
 AU.sfx('select');newGame(id,0,0,2);slideIdx=0;setState('story');AU.music(-1);
}
function advanceSlide(){
 AU.resume();AU.sfx('ui');
 if(state==='story'){
  if(slideIdx<STORY[G.charId].length-1){slideIdx++;stateT=0;}
  else{setState('play');AU.music(G.stage);updateTouch();}
 }else if(state==='ending'){
  if(slideIdx<ENDING[G.charId].length-1){slideIdx++;stateT=0;}
  else{menuIdx=0;setState('final');}
 }
}
function handleTap(x,y){
 if(howto&&state==='menu'){howto=false;AU.sfx('ui');return;}
 if(state==='menu'||state==='pause'||state==='gameover'||state==='final'){
  for(const b of menuBtns)if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h){menuAction(b.action);return;}
 }else if(state==='select'){
  for(let i=0;i<selBtns.length;i++){const b=selBtns[i];
   if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h){
    if(selIdx===i)chooseChar(b.id);else{selIdx=i;AU.sfx('ui');}
    return;}}
 }else if(state==='story'||state==='ending'){advanceSlide();}
}
function update(dt,inp){
 stateT+=dt;
 while(tapQueue.length){const t=tapQueue.shift();handleTap(t.x,t.y);}
 if(state==='menu'){
  const n=menuBtns.length||5;
  if(inp.down){menuIdx=(menuIdx+1)%n;AU.sfx('ui');}
  if(inp.up){menuIdx=(menuIdx-1+n)%n;AU.sfx('ui');}
  if(inp.confirm&&menuBtns[menuIdx])menuAction(menuBtns[menuIdx].action);
 }else if(state==='select'){
  if(inp.left){selIdx=(selIdx+2)%3;AU.sfx('ui');}
  if(inp.right){selIdx=(selIdx+1)%3;AU.sfx('ui');}
  if(inp.confirm)chooseChar(CHAR_ORDER[selIdx]);
 }else if(state==='story'||state==='ending'){
  if(inp.confirm)advanceSlide();
 }else if(state==='play'){
  updatePlay(dt,inp);
 }else if(state==='pause'){
  if(inp.pause){setState('play');return;}
  const n=menuBtns.length||4;
  if(inp.down)menuIdx=(menuIdx+1)%n;
  if(inp.up)menuIdx=(menuIdx-1+n)%n;
  if(inp.confirm&&menuBtns[menuIdx])menuAction(menuBtns[menuIdx].action);
 }else if(state==='gameover'){
  G.contT-=dt;
  if(inp.down)menuIdx=(menuIdx+1)%2;
  if(inp.up)menuIdx=(menuIdx+1)%2;
  if(inp.confirm&&menuBtns[menuIdx])menuAction(menuBtns[menuIdx].action);
  else if(G.contT<=0)menuAction('menu');
 }else if(state==='final'){
  if(inp.down||inp.up)menuIdx=(menuIdx+1)%2;
  if(inp.confirm&&menuBtns[menuIdx])menuAction(menuBtns[menuIdx].action);
 }
}
function draw(){
 ctx.clearRect(0,0,W,H);
 if(loaded<SHEET_NAMES.length){rect(0,0,W,H,'#12081f');shadowText('RUA BRAVA',W/2,H/2-30,44,'#facc15');txt('Carregando lutadores... '+loaded+'/'+SHEET_NAMES.length,W/2,H/2+24,16,'#fff');return;}
 if(state==='menu')drawMenu();
 else if(state==='select')drawSelect();
 else if(state==='story')drawSlides(STORY[G.charId],G.charId,false);
 else if(state==='ending')drawSlides(ENDING[G.charId],G.charId,true);
 else if(state==='play')drawPlay();
 else if(state==='pause')drawPause();
 else if(state==='gameover')drawGameOver();
 else if(state==='final')drawFinalScore();
}
let last=performance.now();
function frame(now){
 requestAnimationFrame(frame);
 let dt=Math.min(.05,(now-last)/1000);last=now;time+=dt;
 if(shake>0)shake=Math.max(0,shake-dt*26);
 if(flashRed>0)flashRed=Math.max(0,flashRed-dt);
 if(hitstop>0){hitstop-=dt;draw();for(const k in pressed)delete pressed[k];return;}
 prewarmVariants();
 const inp=input();
 update(dt,inp);
 draw();
 for(const k in pressed)delete pressed[k];
}
AU.setSound(save.sound);
updateTouch();
requestAnimationFrame(frame);
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});

/* atalhos internos de teste (só com ?test, invisíveis ao jogador) */
if(TEST){
 window.__RB={
  get state(){return state;},get G(){return G;},get save(){return save;},
  start:(charId,stage)=>{newGame(charId||'maya',stage||0,0,2);setState('play');AU.music(stage||0);},
  goto:(s)=>{if(s==='select')setState('select');else if(s==='menu')setState('menu');
    else if(s==='story'){newGame('maya',0,0,2);slideIdx=0;setState('story');}
    else if(s==='ending'){newGame('rocco',4,12345,1);G.kos=31;slideIdx=5;setState('ending');AU.music(9);}
    else if(s==='final'){newGame('tales',4,23456,1);G.kos=33;setState('final');}},
  wave:()=>{const st=STAGES[G.stage];if(G.waveIdx<st.waves.length){G.player.x=st.waves[G.waveIdx].x-200;}},
  boss:()=>{G.player.x=STAGES[4].bossX-260;G.waveIdx=STAGES[4].waves.length;G.enemies=[];G.lockX=null;},
  killAll:()=>{G.enemies.forEach(e=>{if(!e.boss)hurtEnemy(e,9999,0,G.player.x);});},
  hurtBoss:(n)=>{if(G.boss)hurtEnemy(G.boss,n||100,0,G.player.x);},
  teleport:(x)=>{G.player.x=x;G.cam=clamp(x-W*.42,0,99999);},
  god:()=>{G.player.hp=9999;G.player.maxhp=9999;G.player.energy=100;},
  info:()=>({state,stage:G?G.stage:null,hp:G?Math.round(G.player.hp):null,energy:G?Math.round(G.player.energy):null,
    enemies:G?G.enemies.map(e=>({name:e.name,type:e.type,sheet:e.sheet,atk:e.atk,hp:Math.round(e.hp),st:e.state,x:Math.round(e.x),y:+e.y.toFixed(2)})):[],
    boss:G&&G.boss?{hp:Math.round(G.boss.hp),phase:G.boss.phase,st:G.boss.state}:null,
    score:G?G.score:null,lives:G?G.lives:null,px:G?Math.round(G.player.x):null,py:G?+G.player.y.toFixed(2):null,slow:G?+(G.player.slowT||0).toFixed(2):null,projectiles:G?G.projectiles.length:0,cam:G?Math.round(G.cam):null,wave:G?G.waveIdx:null,loaded,totalSheets:SHEET_NAMES.length})
 };
}
