const $=id=>document.getElementById(id);
const lienzo=$('lienzo'),ctx=lienzo.getContext('2d'),video=$('camara'),zoom=$('zoom');
const H={x:78,y:162,w:1485,h:1502}; // hueco del marco (px del PNG original)
const marco=new Image();marco.onload=pintar;marco.onerror=()=>avisar('No se pudo cargar el marco. Recarga la página.');marco.src='assets/marco.png';
let foto=null,flujo=null,lado='user',dx=0,dy=0,vivo=false;
const avisar=t=>$('estado').textContent=t;

function pintar(){
  ctx.drawImage(marco,0,0);
  const src=vivo?video:foto;if(!src)return;
  const w=src.videoWidth||src.width,h=src.videoHeight||src.height;if(!w)return;
  const e=Math.max(H.w/w,H.h/h)*(vivo?1:+zoom.value),W=w*e,A=h*e;
  const mx=(W-H.w)/2,my=(A-H.h)/2;
  dx=Math.max(-mx,Math.min(mx,dx));dy=Math.max(-my,Math.min(my,dy));
  ctx.save();ctx.beginPath();ctx.rect(H.x,H.y,H.w,H.h);ctx.clip();
  ctx.translate(H.x+H.w/2+(vivo?0:dx),H.y+H.h/2+(vivo?0:dy));
  if(vivo&&lado==='user')ctx.scale(-1,1);
  ctx.drawImage(src,-W/2,-A/2,W,A);ctx.restore();
}
function bucle(){if(!vivo)return;pintar();requestAnimationFrame(bucle)}
function apagar(){vivo=false;flujo?.getTracks().forEach(t=>t.stop());flujo=null;$('tomar').hidden=$('girar').hidden=true;$('activar').hidden=false}
function usar(img){foto=img;dx=dy=0;zoom.value=1;zoom.disabled=$('bajar').disabled=$('repetir').disabled=false;pintar();lienzo.style.touchAction='none';lienzo.scrollIntoView({block:'start',behavior:'smooth'});avisar('Arrastra para mover, pellizca para acercar y luego descarga.')}

async function camara(){
  apagar();
  if(!navigator.mediaDevices?.getUserMedia)return avisar('La cámara necesita HTTPS o localhost. También puedes subir una foto.');
  try{
    flujo=await navigator.mediaDevices.getUserMedia({video:{facingMode:lado,width:{ideal:1920},height:{ideal:1920}},audio:false});
    lienzo.style.touchAction='auto';video.srcObject=flujo;await video.play();vivo=true;foto=null;
    $('activar').hidden=true;$('tomar').hidden=$('girar').hidden=false;zoom.disabled=$('bajar').disabled=$('repetir').disabled=true;
    avisar('Sonríe y pulsa TOMAR FOTO.');bucle();
    lienzo.scrollIntoView({block:'start'});
  }catch(e){
    apagar();pintar();
    avisar({NotAllowedError:'Permiso denegado. Actívalo en los ajustes del navegador o sube una foto.',NotFoundError:'No se encontró una cámara. Sube una foto.',NotReadableError:'Otra aplicación está usando la cámara. Ciérrala e inténtalo de nuevo.'}[e.name]||'No se pudo abrir la cámara. Sube una foto.');
  }
}
$('activar').onclick=camara;$('repetir').onclick=camara;
$('girar').onclick=()=>{lado=lado==='user'?'environment':'user';camara()};
$('tomar').onclick=()=>{
  if(!video.videoWidth)return;
  const c=document.createElement('canvas');c.width=video.videoWidth;c.height=video.videoHeight;
  const g=c.getContext('2d');if(lado==='user'){g.translate(c.width,0);g.scale(-1,1)}
  g.drawImage(video,0,0);apagar();usar(c);
};
$('subir').onchange=e=>{
  const f=e.target.files[0];if(!f)return;
  const img=new Image(),url=URL.createObjectURL(f);
  img.onload=()=>{apagar();usar(img);URL.revokeObjectURL(url)};
  img.onerror=()=>{avisar('Ese formato no se puede abrir. Prueba con JPG o PNG.');URL.revokeObjectURL(url)};
  img.src=url;e.target.value='';
};
zoom.oninput=pintar;
const dedos=new Map();
const mover=(x,y)=>{if(foto){dx+=x;dy+=y;pintar()}};
const sep=()=>{const [a,b]=[...dedos.values()];return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
lienzo.onpointerdown=e=>{dedos.set(e.pointerId,e);lienzo.setPointerCapture(e.pointerId)};
lienzo.onpointermove=e=>{
  const p=dedos.get(e.pointerId);if(!p||!foto)return;
  if(dedos.size>1){const antes=sep();dedos.set(e.pointerId,e);if(antes){zoom.value=zoom.value*sep()/antes;pintar()}return}
  dedos.set(e.pointerId,e);
  const k=Math.max(1620/lienzo.clientWidth,2025/lienzo.clientHeight);
  mover((e.clientX-p.clientX)*k,(e.clientY-p.clientY)*k);
};
lienzo.onpointerup=lienzo.onpointercancel=e=>dedos.delete(e.pointerId);
lienzo.onkeydown=e=>{const d={ArrowLeft:[-30,0],ArrowRight:[30,0],ArrowUp:[0,-30],ArrowDown:[0,30]}[e.key];if(d){e.preventDefault();mover(...d)}};
let archivo=null,enlace='';
$('bajar').onclick=()=>lienzo.toBlob(b=>{
  if(!b)return avisar('No se pudo generar la imagen. Inténtalo de nuevo.');
  URL.revokeObjectURL(enlace);enlace=URL.createObjectURL(b);
  archivo=new File([b],'bts-arirang-escazu.png',{type:'image/png'});
  $('final').src=$('descargar').href=enlace;
  $('guardar').hidden=!navigator.canShare?.({files:[archivo]});
  $('resultado').showModal();
},'image/png');
$('guardar').onclick=()=>navigator.share({files:[archivo]}).catch(e=>{if(e.name!=='AbortError')$('descargar').click()});

$('datos').innerHTML=[
 ['El debut','BTS debutó el 13 de junio de 2013 con 2 Cool 4 Skool.'],
 ['ARMY','Así se llama su fandom desde 2013.'],
 ['Billboard','Dynamite (2020) fue su primer número 1 en el Hot 100.'],
 ['ARIRANG','Quinto álbum de estudio, publicado el 20 de marzo de 2026, con 14 canciones y SWIM como sencillo principal.'],
 ['Gwanghwamun','El 21 de marzo de 2026 celebraron su regreso con un concierto en esta plaza de Seúl.']
].map(([t,x])=>`<details><summary>${t}</summary><p>${x}</p></details>`).join('');

$('integrantes').innerHTML=[
 ['RM','rm','Kim Nam-joon, 12 de septiembre de 1994. Líder y rapero. Publicó el álbum Indigo en 2022.'],
 ['Jin','jin','Kim Seok-jin, 4 de diciembre de 1992. El mayor del grupo. Publicó Happy en 2024.'],
 ['SUGA','suga','Min Yoon-gi, 9 de marzo de 1993. Rapero y productor; como solista también firma como Agust D.'],
 ['j-hope','jhope','Jung Ho-seok, 18 de febrero de 1994. En 2022 encabezó un escenario principal de Lollapalooza.'],
 ['Jimin','jimin','Park Ji-min, 13 de octubre de 1995. Estudió danza contemporánea. Like Crazy llegó al número 1 del Hot 100.'],
 ['V','v','Kim Tae-hyung, 30 de diciembre de 1995. Actuó en el drama Hwarang y publicó Layover en 2023.'],
 ['Jung Kook','jungkook','Jeon Jung-kook, 1 de septiembre de 1997. El menor. Cantó Dreamers en la apertura del Mundial de 2022.']
].map(([n,f,x])=>`<article class="fila"><div><h3>${n}</h3><p>${x}</p></div><div class="foto">${n}<img src="assets/integrantes/${f}.jpg" alt="${n}" onerror="this.remove()"></div></article>`).join('');

const PREGUNTAS=[ // [pregunta, correcta, incorrecta, incorrecta]
['¿En qué año debutó BTS?','2013','2012','2015'],
['¿Cuántos integrantes tiene BTS?','7','5','9'],
['¿Cómo se llama su fandom?','ARMY','BLINK','CARAT'],
['¿Cómo se traduce Bangtan Sonyeondan?','Boy scouts a prueba de balas','Jóvenes del futuro','Siete estrellas'],
['¿Quién es el líder?','RM','Jin','SUGA'],
['¿Quién es el mayor?','Jin','SUGA','RM'],
['¿Quién es el menor?','Jung Kook','V','Jimin'],
['¿Con qué otro nombre publica SUGA como solista?','Agust D','D-Boy','August Y'],
['¿De qué ciudad es Jimin?','Busan','Seúl','Daegu'],
['¿De qué ciudad es j-hope?','Gwangju','Busan','Incheon'],
['¿En qué drama actuó V?','Hwarang','Goblin','Vincenzo'],
['¿Qué cantó Jung Kook en la apertura del Mundial 2022?','Dreamers','Seven','Euphoria'],
['¿Qué álbum solista publicó j-hope en 2022?','Jack in the Box','Indigo','Layover'],
['¿Qué álbum solista publicó RM en 2022?','Indigo','Golden','Face'],
['¿Cuál fue su primer número 1 en el Billboard Hot 100?','Dynamite','DNA','Butter'],
['¿En qué año salió Dynamite?','2020','2019','2021'],
['¿Cómo se llama el álbum solista que V publicó en 2023?','Layover','Muse','Happy'],
['¿Cuál es su quinto álbum de estudio?','ARIRANG','Proof','BE'],
['¿Cuál es el sencillo principal de ARIRANG?','SWIM','Body to Body','NORMAL'],
['¿En qué plaza de Seúl fue el concierto de regreso de 2026?','Gwanghwamun','Seoul Plaza','Hongdae']];
let n=0,puntos=0;const caja=$('juego');
function boton(t,fn,c='btn'){const b=document.createElement('button');b.className=c;b.textContent=t;b.onclick=fn;caja.append(b);return b}
function preguntar(){
  if(n===PREGUNTAS.length){
    caja.innerHTML=`<h3>${puntos} de ${n}</h3><p>${puntos>=17?'¡Nivel ARMY experta!':puntos>=10?'¡Muy bien! Conoces bastante a BTS.':'Revisa «¿Lo sabías?» e inténtalo otra vez.'}</p>`;
    boton('JUGAR DE NUEVO',()=>{n=puntos=0;preguntar()},'btn rojo');return;
  }
  const [q,bien,...mal]=PREGUNTAS[n];
  caja.innerHTML=`<p>Pregunta ${n+1} de ${PREGUNTAS.length}</p><h3>${q}</h3><p role="status"></p>`;
  const estado=caja.lastChild;
  const ops=[bien,...mal].sort(()=>Math.random()-.5).map(t=>boton(t,e=>{
    if(t===bien)puntos++;else e.target.classList.add('mal');
    ops.forEach(b=>{b.disabled=true;if(b.textContent===bien)b.classList.add('ok')});
    estado.textContent=t===bien?'¡Correcto!':`Casi. Era ${bien}.`;
    n++;boton(n<PREGUNTAS.length?'SIGUIENTE':'VER RESULTADO',preguntar,'btn rojo');
  }));
}
preguntar();

const lista=$('lista-fanchants');
(self.FANCHANTS||[]).forEach(({cancion,archivo,texto})=>{
  const d=document.createElement('details'),t=document.createElement('summary');t.textContent=cancion;d.append(t);
  if(texto){const p=document.createElement('p');p.append(...texto.split('**').map((t,i)=>{const e=document.createElement(i%2?'strong':'span');e.textContent=t;return e}));p.style.whiteSpace='pre-line';d.append(p)}
  if(archivo){
    const tipo=/\.(mp4|webm|mov)$/i.test(archivo)?'video':/\.(mp3|m4a|wav|ogg)$/i.test(archivo)?'audio':'img';
    const m=document.createElement(tipo);m.src='assets/fanchants/'+archivo;
    if(tipo==='img')m.alt='Fanchant de '+cancion;else{m.controls=true;m.preload='none';m.playsInline=true}
    d.append(m);
  }
  lista.append(d);
});
if(!lista.children.length)lista.textContent='Los fanchants se publicarán pronto.';

if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
