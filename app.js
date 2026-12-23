'use strict';
const app=document.querySelector('#app');
const icons={inicio:'M3 10 12 3 21 10V21H15V14H9V21H3Z',servicios:'M6 5H3V22H21V5H18M8 3H16V7H8ZM8 12H16M8 17H14',garantias:'M12 2 3 6V11Q4 18 12 22Q20 18 21 11V6ZM8 12L11 15 16 9',ayuda:'M3 5H21V18H10L4 22V18H3ZM8 11H8.1M12 11H12.1M16 11H16.1',pin:'M12 22Q4 14 4 10A8 8 0 1 1 20 10Q20 14 12 22ZM15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10',horario:'M12 6V12L16 14M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12',share:'M12 15V2M7 7L12 2 17 7M6 10H3V22H21V10H18',star:'M12 2 15 9 22 9 17 14 19 22 12 18 5 22 7 14 2 9 9 9Z',plus:'M4 12H20M12 4V20'};
const svg=i=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>';
const nav={inicio:'Inicio',servicios:'Servicios',garantias:'Garantías',ayuda:'Ayuda'};
const devices={cell:'Celulares',laptop:'Laptops',tablet:'Tabletas',console:'Consolas',speaker:'Bocinas',smart:'Dispositivos inteligentes'};
const btn=(url,label,solid=false)=>'<a class="btn '+(solid?'solid':'')+'" href="#'+url+'">'+label+'</a>';
const action=(id,label,solid=false)=>'<button type="button" class="btn '+(solid?'solid':'')+'" data-action="'+id+'">'+label+'</button>';
const head=(t,sub='')=>'<h1>'+t+'</h1>'+(sub?'<p>'+sub+'</p>':'');
const art=n=>'<img src="mis_servicios_'+n+'.png" alt="">';
const address='Av. Maxuxac esquina Av. Nicolás Bravo, contra esquina del OXXO, Chetumal.';
const maps='https://www.google.com/maps/search/?api=1&query=Centralphone%2C%209831359567%2C%20Av.%20Maxuxac%20esquina%20Av.%20Nicol%C3%A1s%20Bravo%2C%20Chetumal%2C%20Quintana%20Roo%2C%20M%C3%A9xico';
const privacy='https://centralphone-mexico.github.io/centralphone-privacidad/index.html';
const links='<div class="links"><a href="'+maps+'">'+svg('pin')+'Ubicación</a><a href="#horarios">'+svg('horario')+'Horarios</a><button data-action="share">'+svg('share')+'Compartir</button><a href="https://g.page/r/CZB-qfEP-Ur5EAE/review">'+svg('star')+'Califícanos</a></div><output id="feedback"></output>';
function row(url,img,title,sub){return '<a class="card row" href="#'+url+'">'+art(img)+'<div><b>'+title+'</b><span class="sub">'+sub+'</span></div></a>'}
function home(){return '<img class="hero" src="hero.jpg" alt="Centralphone · Microsoldadura, software, hardware y diagnóstico"><div class="bar"><div class="cap">MIS REPARACIONES</div><a href="#vincular" style="padding-top:10px"><em>＋ Vincular servicio</em></a></div>'+summary()+'<section><div class="row">'+art('cotiza')+'<div><b>Cotiza tu reparación</b><span class="sub">Selecciona la categoría de tu equipo</span></div></div><div class="tiles">'+Object.entries(devices).map(([k,v])=>'<a href="#cotizar/'+k+'"><img src="line_'+k+'.png" alt="'+v+'"></a>').join('')+'</div></section>'+links+row('instalar','seguimiento','Instalar en iPhone','Añade Centralphone a tu pantalla de inicio')}
const $=s=>document.querySelector(s),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const notice=t=>$('#notice').textContent=t, money=n=>Number(n).toLocaleString('es-MX',{style:'currency',currency:'MXN'})
let db,user,orders=null,stop,thread,problem='',ready=false,ink=false,reg,urls=[],messaging
const route=()=>location.hash.slice(1).split('/'),find=id=>orders?.find(x=>x.id===id),stamp=()=>firebase.firestore.FieldValue.serverTimestamp()
function summary(){
 if(!user)return row('servicios','seguimiento','Seguimiento de mis reparaciones','Consulta tus servicios y garantías')
 return list(1)+btn('servicios','Mis servicios')
}
function list(n){
 if(!orders)return '<p>'+esc(problem||'Consultando al taller…')+'</p>'
 return orders.slice(0,n).map(x=>row('folio/'+x.id,'seguimiento',x.recepcionPendiente?'Recepción pendiente de sincronización':esc(x.marca+' '+x.modelo),label(x)+' · '+esc(x.estado))).join('')||'<p>Sin servicios vinculados.</p>'
}
function label(x){return x.folioNumero?'Folio '+esc(x.folioNumero):'Solicitud sin folio asignado'}
function days(x){
 const m=String(x.garantia??'').trim().toLowerCase().match(/^(\d{1,4})\s*(d[ií]as?|mes(?:es)?|a[nñ]os?|semanas?)?$/)
 const period=m?+m[1]*({m:30,a:365,s:7}[m[2]?.[0]]||1):String(x.garantia??'').trim()?0:30
 if(x.estado==='entregado'&&period&&x.fechaEntrega)return Math.ceil((x.fechaEntrega.toMillis()+period*86400000-Date.now())/86400000)
}
function warranty(old){return head('Mis garantías')+btn('garantias','Vigentes',!old)+btn('garantias/vencidas','Vencidas',old)+(orders?.filter(x=>days(x)!=null&&(days(x)<=0)===old).map(x=>'<section>'+label(x)+'<h2>'+esc(x.marca+' '+x.modelo)+'</h2><b style="color:'+(old?'#ff8585':'#40ffab')+'">'+(old?'Vencida':days(x)+(days(x)===1?' día':' días'))+'</b>'+btn('folio/'+x.id,'Ver servicio')+'</section>').join('')||(orders?'<p>Sin garantías en esta categoría.</p>':list()))}
const field=(k,t,attrs='')=>'<label>'+t+'<input name="'+k+'" required '+attrs+'></label>',send=t=>'<button type="submit" class="btn solid">'+t+'</button></form>'
function quote(k){return head('Cotiza tu reparación',devices[k])+'<form id="quote">'+field('marca','Marca','maxlength="100"')+field('modelo','Modelo','maxlength="100"')+'<label>Falla<textarea name="descripcion" required maxlength="2000"></textarea></label>'+field('nombre','Nombre completo','maxlength="150"')+field('telefono','Teléfono','inputmode="numeric" pattern="[0-9]{10}" maxlength="10"')+photoPicker('Foto opcional')+send('Confirmar y enviar')}
function linkForm(){return head('Vincular reparación','Usa tu ticket de Centralphone.')+'<form id="link">'+field('folio','Folio o ID de vinculación','inputmode="numeric" pattern="[1-9][0-9]{0,18}"')+field('codigo','Código de seis dígitos','inputmode="numeric" pattern="[0-9]{6}" autocomplete="off"')+send('Vincular')+qrControls()}
const consent='Autorizo la reparación descrita en esta cotización y acepto el precio y las condiciones indicadas.'
function detail(id){
 const x=find(id)
 if(!x)return orders?head('Servicio no disponible')+btn('servicios','Mis servicios'):list()
 if(x.recepcionPendiente)return head('Recepción pendiente de sincronización','Folio aún no asignado')+'<section>Tu vinculación está confirmada. En cuanto el taller recupere conexión, aparecerán los detalles y el folio definitivo.</section>'+btn('servicios','Mis servicios')
 const pending=x.estado==='cotizado'&&!x.decisionCliente&&x.precio!=null
 return head(esc(x.marca+' '+x.modelo),label(x))+'<section class="focus"><span class="pill">'+esc(x.estado)+'</span><p>'+esc(x.descripcion)+'</p>'+['respuesta','tiempo','garantia','vigencia','decisionCliente','estadoPago','motivoPago'].map((k,i)=>x[k]?'<p>'+['Respuesta','Tiempo','Garantía','Vigencia','Decisión','Pago','Observación'][i]+' · '+esc(x[k])+'</p>':'').join('')+(x.precio!=null?'<h2>'+money(x.precio)+'</h2>Abonado '+money(x.pagado||0)+' · Saldo '+money(Math.max(0,x.precio-(x.pagado||0))):'')+'</section>'+
 (pending?'<section>'+('<b>Firma del cliente</b><canvas width="720" height="280"></canvas>'+action('clear','Borrar firma')+'<label><input type="checkbox" id="agree" style="width:auto">'+consent+'</label>'+action('accept','Autorizar',true)+action('reject','Rechazar'))+'</section>':'')+
 (x.precio>Number(x.pagado||0)&&['','pendiente','parcial','no recibido','requiere corrección'].includes(x.estadoPago||'')&&x.estado!=='cancelado'?'<form id="proof">'+field('foto','Comprobante de pago','type="file" accept="image/*"')+send('Enviar comprobante'):'')+action('photos','Ver fotografías')+'<div id="photos"></div>'+btn('chat/'+id,'Chatea con nosotros')+btn('servicios','Mis servicios')
}
function render(){
 closeScanner();app.querySelectorAll('.cp-media').forEach(clearPhoto);thread?.();thread=null;urls.forEach(u=>URL.revokeObjectURL(u));urls=[];ink=false
 const [page,id]=location.hash.slice(1).split('/');
 let tab=Object.hasOwn(nav,page)?page:({folio:'servicios',vincular:'servicios',instalar:'ayuda',horarios:'ayuda',avisos:'servicios'}[page]||'inicio');
 document.querySelector('nav').innerHTML=Object.entries(nav).map(([k,v])=>'<a href="#'+k+'" '+(tab===k?'class="active" aria-current="page"':'')+'>'+svg(k)+v+'</a>').join('');
 if(page==='correo'){app.innerHTML=emailForm();return}
 if(page==='proteger'&&user?.isAnonymous){app.innerHTML=choices(true);return}
 if(!user&&['servicios','folio','chat','vincular','cotizar','garantias','avisos','proteger'].includes(page)){
 app.innerHTML=choices(false)+btn('ayuda','Centro de atención');return}
 switch(page){
 case 'servicios':app.innerHTML=head('Mis reparaciones')+btn('vincular','Vincular servicio',true)+list()+btn('garantias','Mis garantías')+(user.isAnonymous?btn('proteger','Protege tu historial',true)+'<p>Sesión de invitado. Vincula una cuenta antes de borrar los datos del navegador.</p>'+action('logout','Salir del modo invitado'):action('logout','Cerrar sesión'));break
 case 'chat':app.innerHTML=head('Chatea con nosotros')+'<div id="messages">Consultando…</div><form id="chat" hidden><textarea maxlength="2000" name="texto" placeholder="Escribe un mensaje…"></textarea>'+photoPicker('Adjuntar fotografía')+send('Enviar');if(find(id))chat(id);else if(orders)$('#messages').textContent='Servicio no disponible';break
 case 'avisos':app.innerHTML=head('Notificaciones')+'<p id="push-status">'+esc(pushState())+'</p>'+action('push','Activar notificaciones',true)+action('testPush','Probar notificaciones')+btn('instalar','Cómo instalar en iPhone')+head('Estado de mis servicios')+list();break
 case 'folio':app.innerHTML=detail(id);break;
 case 'garantias':app.innerHTML=warranty(id==='vencidas');break;
 case 'cotizar':app.innerHTML=Object.hasOwn(devices,id)?quote(id):home();break;
 case 'vincular':app.innerHTML=linkForm();break;
 case 'instalar':app.innerHTML=head('Centralphone en iPhone')+'<section><ol><li>Abre este enlace en Safari.</li><li>En el menú Compartir, elige <b>Agregar a pantalla de inicio</b>.</li><li>Si aparece la opción, activa <b>Abrir como app web</b> y toca Agregar.</li><li>Abre el icono de Centralphone y toca la campana para activar los avisos.</li></ol><p>Para los avisos necesitas iOS 16.4 o posterior y permitir las notificaciones.</p></section>'+btn('avisos','Ir a notificaciones',true);break;
 case 'horarios':app.innerHTML=head('Horario de atención')+'<section>'+[['Domingo','9:00 – 16:00'],['Lunes a jueves','9:00 – 20:00'],['Viernes','9:00 – 17:00'],['Sábado','Cerrado']].map(x=>'<p class="bar">'+x[0]+'<b>'+x[1]+'</b></p>').join('')+'<hr><p>'+address+'</p><a class="btn" href="'+maps+'">Abrir mapa</a></section>';break;
 case 'ayuda':app.innerHTML=head('Centro de atención')+row('instalar','seguimiento','Instalar en iPhone','Guía de instalación y avisos')+row('vincular','diagnostico','Vincular reparación','Usa tu ticket')+links+'<section><b>Centralphone · Chetumal</b><p>'+address+'</p><a class="btn" href="https://wa.me/529831359567">WhatsApp del taller</a><a class="btn" href="'+privacy+'">Privacidad y datos</a></section>';break
 default:app.innerHTML=home()
 }
 if($('canvas')){pad($('canvas'));if(find(id)?.grupoRecepcion)loadSignature(find(id),$('canvas'))}
}
const reuse=consent+' Autorizo el uso de mi firma guardada en este mismo folio para este presupuesto.'
function validSignature(x,v){return v.clienteId===user.uid&&v.folioNumero===x.folioNumero&&x.grupoHuella&&v.grupoHuella===x.grupoHuella&&v.fechaOriginal?.toMillis&&/^[a-f0-9]{32}(_[0-9]{1,3})?$/.test(v.equipoOrigen)&&v.firma&&v.firma.length<500000}
async function loadSignature(x,c){
 const b=$('[data-action="accept"]');b.disabled=true
 try{
 const v=(await db.collection('firmasRecepcion').doc(x.grupoRecepcion).get({source:'server'})).data()
 if(!c.isConnected)return
 if(v){
 if(!validSignature(x,v))throw Error()
 const img=new Image();img.src='data:image/png;base64,'+v.firma;await img.decode()
 if(!c.isConnected)return
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);c.saved=v;c.style.pointerEvents='none'
 $('[data-action="clear"]').hidden=true;$('#agree').checked=false;$('#agree').nextSibling.textContent=reuse
 }
 b.disabled=false
 }catch{if(c.isConnected)notice('No se pudo verificar la firma del folio. Consulta al taller.')}
}
function pad(c){
 const p=c.getContext('2d');p.fillStyle='white';p.fillRect(0,0,c.width,c.height);p.lineWidth=5;p.lineCap='round';ink=false
 const point=e=>[e.offsetX*c.width/c.clientWidth,e.offsetY*c.height/c.clientHeight]
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);p.beginPath();p.moveTo(...point(e))}
 c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId)){p.lineTo(...point(e));p.stroke();ink=true}}
}
function chat(id){
 const ref=db.collection('conversaciones').doc(id),uid=user.uid,box=$('#messages'),composer=$('#chat');
 let off,opened=false
 const current=()=>box.isConnected&&user?.uid===uid&&route()[0]==='chat'&&route()[1]===id
 const err=()=>{if(current()){box.textContent='No se pudo consultar el chat. Revisa la conexión y vuelve a abrirlo.';composer.hidden=true}}
 const unsub=ref.onSnapshot({includeMetadataChanges:true},snap=>{
 if(!current())return
 if(snap.metadata.fromCache||snap.metadata.hasPendingWrites)return
 const v=snap.data()||{}
 if(v.bloqueado){composer.hidden=true;box.textContent='Chat bloqueado por el taller.';off?.();off=null;return}
 const ok=v.habilitado===true&&v.clienteId===uid
 composer.hidden=!ok
 if(!ok){box.textContent='Habilitando conversación…';off?.();off=null;if(opened){err();return}
 opened=true;db.runTransaction(async tx=>{
 const d=await tx.get(ref),x=d.data();
 if(x?.bloqueado)return;
 if(x?.habilitado&&x.clienteId===uid)return;
 tx.set(ref,{clienteId:uid,habilitado:true,actualizado:stamp()},{merge:true})
 }).catch(err);return}
 if(off)return
 off=ref.collection('mensajes').orderBy('fecha','desc').limit(100).onSnapshot(q=>{
 if(!current())return;
 box.innerHTML=q.docs.reverse().map(d=>'<section><b>'+(d.get('autor')===uid?'Tú':'Centralphone')+'</b><p>'+(d.get('foto')&&/^[\w-]{20}$/.test(d.id)?action('photo-'+d.id,'Abrir foto'):esc(d.get('texto')))+'</p></section>').join('')||'<p>Escribe tu primer mensaje a Centralphone.</p>'
 },err)
 },err);thread=()=>{unsub();off?.()}
}
function script(src){return new Promise((resolve,reject)=>{let s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=reject;document.head.append(s)})}
let returning=location.search.includes('oobCode=')?location.href:''
const base=()=>location.origin+location.pathname
function choices(guest){
 return head(guest?'Protege tu historial':'Mis servicios',guest?'Conserva tus folios al cambiar de dispositivo.':'Si ya tienes servicios, usa la misma cuenta con la que los vinculaste.')+
 action('login','Continuar con Google',true)+action('email','Continuar con correo electrónico')+
 (guest?btn('servicios','Ahora no'):action('guest','Continuar como invitado')+'<p>Como invitado, puedes perder el acceso al borrar los datos del navegador o cambiar de dispositivo.</p>')+
 (!ready?'<section>'+esc(problem||'Conectando…')+'</section>':'')
}
function emailForm(){
 return head('Acceso por correo','Puedes usar tu dirección @icloud.com. No necesitas contraseña.')+
 '<form id="mail">'+field('email','Correo electrónico','type="email" autocomplete="email" maxlength="254"')+
 (returning?'':user?.isAnonymous?'<label>Si ya recibiste el enlace en otro navegador, pégalo aquí<input type="url" name="link" autocomplete="off"></label>':'')+
 send(returning?'Confirmar correo':'Continuar')+action('cancelMail','Cancelar')
}
function requireAuth(){
 if(!ready)fail(problem||'Espera a que termine la conexión.')
}
async function access(kind,f){
 requireAuth()
 const auth=firebase.auth(),current=auth.currentUser
 if(current&&!current.isAnonymous)fail('Ya tienes una sesión iniciada.')
 try{
 if(kind==='guest'){if(!current)await auth.signInAnonymously();return}
 let result
 if(kind==='login'){
 const provider=new firebase.auth.GoogleAuthProvider()
 result=current?await current.linkWithPopup(provider):await auth.signInWithPopup(provider)
 }else{
 const link=returning||f.link
 if(!link){
 const url=new URL(base())
 if(current){
 const marker=crypto.randomUUID()
 localStorage.setItem('cpLink:'+current.uid,marker)
 url.searchParams.set('join',marker)
 }
 auth.languageCode='es'
 await auth.sendSignInLinkToEmail(f.email,{url:url.href,handleCodeInApp:true})
 notice('Enlace enviado. Ábrelo en este navegador. Si usas la app instalada, puedes copiar el enlace y pegarlo aquí.')
 return
 }
 const url=new URL(link)
 if(!auth.isSignInWithEmailLink(link)||url.protocol!=='https:'||![location.origin,'https://'+CP.firebase.authDomain].includes(url.origin))fail('Usa el enlace enviado por Centralphone.')
 const target=new URL(url.searchParams.get('continueUrl')||url.href)
 const marker=target.searchParams.get('join')
 if(target.origin!==location.origin||target.pathname!==location.pathname||marker&&(!current||marker!==localStorage.getItem('cpLink:'+current.uid))||current&&!marker)fail('Abre el enlace en la sesión original. Si eras invitado, copia el enlace del correo y pégalo en Protege tu historial dentro de esa sesión.')
 result=current?await current.linkWithCredential(firebase.auth.EmailAuthProvider.credentialWithLink(f.email,link)):await auth.signInWithEmailLink(f.email,link)
 }
 returning=''
 if(current){localStorage.removeItem('cpLink:'+current.uid);user=result.user;notice('Tu cuenta quedó vinculada a tus folios.')}
 if(current||kind==='mail')location.hash='servicios'
 render()
 }catch(e){
 if(['auth/credential-already-in-use','auth/email-already-in-use','auth/account-exists-with-different-credential'].includes(e.code))fail('Esa cuenta ya existe. No se combinaron historiales. Conserva esta sesión y consulta al taller.')
 if(e.code==='auth/operation-not-allowed')fail('Este método aún no está habilitado en Firebase.')
 if(['auth/expired-action-code','auth/invalid-action-code'].includes(e.code))fail('El enlace venció o ya se utilizó. Solicita otro.')
 throw e
 }
}

async function start(){
 if(returning)history.replaceState(null,'',base()+'#correo')
 render()
 offerInstallOnFirstAccess()
 try{
 if(!CP.firebase){const res=await fetch('https://centralphone-a95f7.firebaseapp.com/__/firebase/init.json',{cache:'no-store'});CP.firebase=await res.json()}
 if(CP.firebase.projectId!=='centralphone-a95f7'||!CP.firebase.appId?.includes(':web:')||!CP.firebase.apiKey)throw Error()
 for(const name of ['app','auth','firestore','messaging'])await script('https://www.gstatic.com/firebasejs/10.14.1/firebase-'+name+'-compat.js')
 firebase.initializeApp(CP.firebase);db=firebase.firestore();if(returning&&!firebase.auth().isSignInWithEmailLink(returning))returning=''
 firebase.auth().onAuthStateChanged(u=>{
 ready=true;stop?.();user=u;orders=null;problem='';render();if(u)refreshPush(true);offerPushOnFirstAccess()
 if(!u)return
 stop=db.collection('solicitudes').where('clienteId','==',u.uid).onSnapshot({includeMetadataChanges:true},q=>{
 if(q.metadata.hasPendingWrites)return
 if(q.metadata.fromCache){notice('Esperando confirmación del servidor…');return}
 if($('#notice').textContent.startsWith('Esperando confirmación'))notice('')
 const old=find(route()[1]);orders=q.docs.filter(d=>/^[\w-]{1,128}$/.test(d.id)).map(d=>({...d.data(),id:d.id})).sort((a,b)=>(b.fecha?.seconds||0)-(a.fecha?.seconds||0))
 if(['cotizar','vincular','correo','proteger'].includes(route()[0])||route()[0]==='chat'&&old&&find(old.id)||route()[0]==='folio'&&old&&JSON.stringify(old)===JSON.stringify(find(old.id)))return
 render()
 },()=>{orders=null;problem='No se pudo consultar el taller. Revisa la conexión y los permisos.';render()})
 })
 }catch{problem='No se pudo iniciar Firebase. Revisa la conexión y la configuración web de Centralphone.';render()}
}
function fail(t){throw {reason:t}}
async function api(path,data){
 const session=user,binary=data instanceof Blob;
 if(!session)fail('Inicia sesión.');
 const send=async refresh=>{const token=await session.getIdToken(refresh);if(user?.uid!==session.uid)fail('La sesión cambió.');return fetch(CP.worker+path,{method:data?'POST':'GET',headers:{Authorization:'Bearer '+token,...(data?{'Content-Type':binary?'image/jpeg':'application/json'}:{})},body:binary?data:JSON.stringify(data),cache:'no-store',redirect:'error'})};
 let r=await send(false);
 if(r.status===401&&user?.uid===session.uid)r=await send(true);
 if(r.ok&&path.includes('/photos/get'))return r.blob()
 const j=await r.json();if(!r.ok||j.error)fail(j.error||'Operación rechazada por el taller.');return j
}
async function imageCanvas(file,max){
 const img=new Image(),url=URL.createObjectURL(file)
 try{img.src=url;try{await img.decode()}catch{fail('No se pudo abrir la fotografía. Prueba con una imagen JPEG o PNG.')}const c=document.createElement('canvas'),ratio=Math.min(1,max/Math.max(img.width,img.height));c.width=img.width*ratio;c.height=img.height*ratio;c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c}finally{URL.revokeObjectURL(url)}
}
async function jpeg(f){
 for(const size of [1440,1100,800]){const c=await imageCanvas(f,size),b=await new Promise(r=>c.toBlob(r,'image/jpeg',.78));if(b&&b.size<295000)return b}
 fail('La imagen es demasiado grande.')
}
async function claim(folio,codigo){await api('/repair/claim',{folio:'CP-'+folio,codigo});location.hash=user.isAnonymous?'proteger':'servicios';notice('Vinculación confirmada por el taller.')}
async function eventFor(id,event){try{await api('/event',{id,event});return ''}catch{return ' Aviso al taller sin confirmar.'}}
async function guard(el,fn){
 if(el.disabled)return
 el.disabled=true;notice('')
 try{await fn()}catch(e){notice(e.reason||(e.code==='permission-denied'?'Operación no autorizada. Revisa el servicio; si sigue igual, vuelve a iniciar sesión antes de repetirla.':'No se pudo confirmar la operación. Revisa tu conexión y el estado del servicio. '+(e.code||'')))}
 finally{el.disabled=false}
}
app.onsubmit=e=>{
 e.preventDefault();const form=e.target,f=Object.fromEntries(new FormData(form)),id=route()[1]
 guard(form.querySelector('button[type=submit]'),async()=>{
 if(form.querySelector('.cp-media'))f.foto=selectedPhoto(form)
 if(form.id==='mail')return access('mail',f)
 for(const k in f)if(form.id!=='chat'&&typeof f[k]==='string'&&!(f[k]=f[k].trim()))fail('Completa todos los campos.')
 if(form.id==='link')return claim(f.folio,f.codigo)
 if(form.id==='chat'){
 const messageId=db.collection('conversaciones').doc().id,conversationId=id
 if(Boolean(f.foto?.size)===Boolean(f.texto.trim()))fail('Envía el texto y la foto en mensajes separados.')
 if(f.foto?.size)await api('/chat/photos/upload?id='+id+'&mid='+messageId,await jpeg(f.foto))
 else await api('/chat/write',{conversationId,messageId,texto:f.texto.trim()});clearPhoto(form.querySelector('.cp-media'));form.reset()
 try{await api('/chat/event',{conversationId,messageId})}catch{notice('Mensaje guardado. Aviso al taller sin confirmar.')}return}
 const uid=user.uid,photo=f.foto?.size?await jpeg(f.foto):null;delete f.foto
 if(uid!==user?.uid)fail('La sesión cambió.')
 if(form.id==='proof'){
 const ref=db.collection('solicitudes').doc(id),proof=ref.collection('comprobantes').doc(),shown=find(id),session=firebase.auth().currentUser; if(!shown||!session||session.uid!==uid)fail('Vuelve a consultar el servicio.')
 const imagen=await new Promise(resolve=>{let r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(photo)})
 await session.getIdToken(true);
 if(firebase.auth().currentUser?.uid!==uid||user?.uid!==uid)fail('La sesión cambió.')
 await db.runTransaction(async tx=>{
  const current=await tx.get(ref),d=current.data();
  if(!current.exists||d.clienteId!==uid||d.estado!=='listo'||!(['','pendiente','parcial','no recibido','requiere corrección'].includes(d.estadoPago||'')||(d.estadoPago==='por verificar'&&!d.comprobantePago)))fail('El estado del pago cambió. Vuelve a consultar el servicio.')
  for(const field of ['precio','pagado','estadoPago','fechaListo','comprobantePago'])if(JSON.stringify(d[field])!==JSON.stringify(shown[field]))fail('El pago cambió. Vuelve a consultar el servicio.')
  tx.set(proof,{imagen,fecha:stamp()});tx.update(ref,{estadoPago:'por verificar',comprobantePago:proof.id,fechaComprobantePago:stamp(),motivoPago:''})
 });
 notice('Comprobante enviado para revisión.'+await eventFor(id,'payment'));return}
 if(form.id==='quote'&&confirm('¿Enviar la solicitud de '+f.marca+' '+f.modelo+' a Centralphone?')){
 const ref=await db.collection('solicitudes').add({...f,descripcion:'Equipo: '+devices[id]+'\n'+f.descripcion,clienteId:uid,estado:'pendiente',modalidad:'En local',fecha:stamp()})
 let msg='Solicitud guardada.';if(photo)try{await api('/photos/upload?id='+ref.id+'&slot=1&v=6',photo)}catch{msg+=' No se pudo adjuntar la foto.'}
 location.hash='servicios';notice(msg+await eventFor(ref.id,'new'))
 }
 })
}
app.onchange=e=>{
 const input=e.target,file=input.files?.[0];
 if(!file)return;
 if(input.matches('[data-cp-photo]')){setPhoto(input);return}
 if(!['qr','qr-camera'].includes(input.id))return;
 input.value='';guard(input,()=>readQRFile(file))
}
async function decide(id,yes){
 const x=find(id)
 const saved=$('canvas').saved;if(yes&&((!ink&&!saved)||!$('#agree').checked))fail('Firma y acepta las condiciones.')
 if(!confirm(yes?'¿Autorizar la reparación por '+money(x.precio)+'?':'¿Rechazar esta cotización?'))return
 const ref=db.collection('solicitudes').doc(id),decisionCliente=yes?'aceptada':'rechazada',update={decisionCliente}
 if(yes)Object.assign(update,{firmaPrecio:x.precio,firmaFecha:stamp(),firmaCliente:$('canvas').toDataURL().split(',')[1],firmaConsentimiento:consent})
 else if(x.estadoAntesRecotizacion==null&&x.precioAnteriorAutorizado==null&&x.presupuestoAnterior==null)Object.assign(update,{estado:'cancelado',motivoCancelacion:'Cotización rechazada por el cliente',fechaCancelacion:stamp(),devolucionCancelacion:x.fechaRecepcion?'Pendiente de devolución':'Equipo no recibido'})
 const session=firebase.auth().currentUser;
 if(!session||session.uid!==user?.uid)fail('La sesión cambió. Vuelve a consultar la cotización.')
 await session.getIdToken(true);
 if(firebase.auth().currentUser?.uid!==session.uid||user?.uid!==session.uid)fail('La sesión cambió. Vuelve a consultar la cotización.')
 await db.runTransaction(async tx=>{
 const s=await tx.get(ref)
 if(!s.exists||Object.keys({...s.data(),...x}).some(k=>k!=='id'&&JSON.stringify(s.get(k))!==JSON.stringify(x[k])))fail('La cotización cambió. Revísala nuevamente.')
 if(yes&&x.grupoRecepcion){
 const anchor=db.collection('firmasRecepcion').doc(x.grupoRecepcion),v=(await tx.get(anchor)).data()
 if(v){
 if(!saved||v.firma!==saved.firma||v.equipoOrigen!==saved.equipoOrigen||!validSignature(x,v))fail('La firma cambió. Vuelve a abrir el folio.')
 Object.assign(update,{firmaCliente:v.firma,firmaOrigenEquipo:v.equipoOrigen,firmaConsentimiento:reuse})
 }else{
 if(saved||!x.grupoHuella||!x.folioNumero)fail('Revisa el folio con el taller.')
 tx.set(anchor,{clienteId:user.uid,folioNumero:x.folioNumero,grupoHuella:x.grupoHuella,firma:update.firmaCliente,equipoOrigen:id,fechaOriginal:stamp(),equipoRegistro:id,origenHistorico:false})
 }}
 tx.update(ref,update)
 });notice('Decisión registrada.'+await eventFor(id,decisionCliente))
}
app.onclick=e=>{
 const b=e.target.closest('[data-action]');if(!b)return
 const a=b.dataset.action,id=route()[1]
 // File and camera pickers must start synchronously from a user gesture.
 if(['take-photo','choose-photo','remove-photo'].includes(a)){mediaAction(b,a);return}
 if(a==='captureQR'||a==='galleryQR'){$(a==='captureQR'?'#qr-camera':'#qr').click();return}
 if(a==='closeQR'){closeScanner();return}
 guard(b,async()=>{
 if(a==='scanQR')return openScanner()
 if(a==='login'||a==='guest')return access(a)
 if(a==='email'){returning='';location.hash='correo'}
 if(a==='cancelMail'){returning='';location.hash='servicios';render()}
 if(a==='logout'){if(user.isAnonymous&&!confirm('Si sales sin vincular una cuenta, perderás acceso a los folios de esta sesión. ¿Salir de todos modos?'))return;await removePush();await firebase.auth().signOut();location.hash='inicio'}
 if(a==='share'){const url=location.href.split('#')[0];if(navigator.share)await navigator.share({title:'Centralphone',url});else{await navigator.clipboard.writeText(url);notice('Enlace copiado.')}}
 if(a==='clear'&&!$('canvas').saved)pad($('canvas'))
 if(a==='accept'||a==='reject')await decide(id,a==='accept')
 if(a.startsWith('photo-')){const img=new Image();img.className='photo';img.src=URL.createObjectURL(await api('/chat/photos/get?id='+id+'&mid='+a.slice(6)));urls.push(img.src);b.replaceWith(img)}
 if(a==='photos'){
 const box=$('#photos'),{fotos}=await api('/photos/list?id='+id);box.textContent=fotos.length?'':'Sin fotografías.'
 for(const f of fotos){if(!box.isConnected)return
 const blob=await api('/photos/get?id='+id+'&role='+f.role+'&slot='+f.slot),img=new Image()
 img.src=URL.createObjectURL(blob);urls.push(img.src);img.className='photo';img.alt='Fotografía del servicio';box.append(img)}}
 if(a==='push')return enablePush()
 if(a==='testPush')return testPush()
 })
}
addEventListener('hashchange',()=>{render();scrollTo(0,0)})
start()
