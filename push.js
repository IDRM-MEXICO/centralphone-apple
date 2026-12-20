'use strict';
let pushWelcomeShown=false;
const pushWelcomeKey='cpPushWelcome2';
let pushBusy=null, swReady=null, pushLast=0, pushUid='', pushToken='', foregroundOff=null, pushStatus='';
function pushState(){
 if(!('Notification'in window))return 'En iPhone abre Centralphone desde el icono de la pantalla de inicio.';
 if(Notification.permission==='denied')return 'Permiso bloqueado. Activa las notificaciones en los ajustes del dispositivo.';
 if(Notification.permission==='granted')return pushStatus||'Permiso concedido. Pulsa Activar notificaciones para comprobar el registro.';
 return 'Permite las notificaciones para recibir avisos aun con Centralphone cerrado.'
}
function pushFeedback(s){pushStatus=s;const box=$('#push-status');if(box)box.textContent=s}
function installMode(){return navigator.standalone===true||matchMedia('(display-mode: standalone)').matches}
function isAppleMobile(){return /iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1}
async function ensurePushRegistration(){
 const uid=user?.uid;
 if(!uid||!CP.vapid||!('Notification'in window)||Notification.permission!=='granted')return false;
 if(isAppleMobile()&&!installMode())fail('En iPhone, agrega Centralphone a la pantalla de inicio y abre el icono antes de activar avisos.');
 if(pushBusy){await pushBusy;if(pushUid===uid&&pushToken)return true;if(user?.uid!==uid)fail('La sesión cambió.');}
 const job=(async()=>{
 if(!swReady)fail('El servicio de avisos no está disponible. Vuelve a abrir Centralphone.');
 const registration=await swReady;
 if(!registration?.active)fail('No se pudo activar el servicio de avisos.');
 if(!firebase.messaging||!await firebase.messaging.isSupported())fail('Este navegador no admite Firebase Web Push. En iPhone usa iOS 16.4 o posterior y la app instalada.');
 const instance=firebase.messaging(),token=await instance.getToken({vapidKey:CP.vapid,serviceWorkerRegistration:registration});
 if(!token)fail('Firebase no devolvió un token de notificaciones.');
 if(user?.uid!==uid)fail('La sesión cambió.');
 await api('/web/register',{token});
 if(user?.uid!==uid)fail('La sesión cambió.');
 pushUid=uid;pushToken=token;pushLast=Date.now();localStorage.cpPush=uid;messaging=instance;
 if(!foregroundOff)foregroundOff=instance.onMessage(payload=>{
 const id=pushDestination(payload.data||{}),note=$('#notice');
 if(!note)return;
 note.replaceChildren(document.createTextNode('Centralphone · Tienes una actualización. '));
 const a=document.createElement('a');a.href='#'+id;a.textContent='Consultar';note.append(a)
 });
 pushFeedback('Notificaciones activadas y registro confirmado por el servidor.');
 return true
 })();
 pushBusy=job;
 try{return await job}catch(e){pushFeedback(e.reason||'No se pudo registrar el dispositivo. '+(e.code||'Revisa la conexión y la configuración.'));throw e}finally{if(pushBusy===job)pushBusy=null}
}
function pushDestination(d){
 const id=d.chat_id||d.solicitud||d.quote_id||d.payment_id||d.diagnostic_id;
 return typeof id==='string'&&/^[\w-]{1,128}$/.test(id)?(d.chat_id?'chat/':'folio/')+id:'avisos'
}
async function enablePush(){
 if(!CP.vapid)fail('Falta configurar la clave pública de notificaciones.');
 if(isAppleMobile()&&!installMode())fail('Agrega Centralphone a la pantalla de inicio y abre el icono para activar los avisos.');
 if(!('Notification'in window))fail('Este navegador no admite notificaciones.');
 // Permission request must remain in the direct button gesture.
 const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
 if(permission!=='granted')fail('No se otorgó permiso para las notificaciones.');
 await ensurePushRegistration();
}
async function testPush(){
 if(!await ensurePushRegistration())fail('Primero activa las notificaciones.');
 await api('/web/test',{token:pushToken});
 notice('El servidor aceptó el envío de prueba. Comprueba el aviso en el dispositivo.');
}
function refreshPush(force=false){
 if(!user||!('Notification'in window)||Notification.permission!=='granted'||document.hidden||isAppleMobile()&&!installMode())return;
 if(force||pushUid!==user.uid||Date.now()-pushLast>6*3600000)ensurePushRegistration().catch(()=>{});
}
async function removePush(){
 if(pushBusy)await pushBusy.catch(()=>{});
 const uid=user?.uid;
 if(!uid)return;
 if(pushUid===uid&&pushToken)await api('/web/unregister',{token:pushToken}).catch(()=>{});
 if(localStorage.cpPush===uid){
 // Deleting the FCM token also invalidates any stale server registration.
 try{if(firebase.messaging&&await firebase.messaging.isSupported())await firebase.messaging().deleteToken()}catch{}
 localStorage.removeItem('cpPush')
 }
 foregroundOff?.();foregroundOff=null;pushUid='';pushToken='';pushLast=0;pushStatus=''
}
if('serviceWorker'in navigator){
 swReady=navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).catch(()=>null);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshPush()});
window.addEventListener('online',()=>refreshPush(true));


// One-time request from a real user gesture. The OS/browser keeps the final decision.
function markPushWelcome(){
 pushWelcomeShown=true;
 try{localStorage.setItem(pushWelcomeKey,'1')}catch{}
}
function offerPushOnFirstAccess(){
 if(!installStepDone||pushWelcomeShown||!CP.vapid||!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window))return;
 if(Notification.permission!=='default'||isAppleMobile()&&!installMode())return;
 try{if(localStorage.getItem(pushWelcomeKey)==='1')return}catch{}
 const dialog=$('#push-welcome');
 if(!dialog||typeof dialog.showModal!=='function'||dialog.open)return;
 const proceed=$('#push-welcome-continue');
 if(!proceed)return;
 const dismiss=()=>{markPushWelcome();if(dialog.open)dialog.close()};
 // Require the initial Continue action, but respect the native permission decision.
 dialog.oncancel=event=>event.preventDefault();
 proceed.onclick=()=>{
   markPushWelcome();
   let permission;
   // No async boundary before calling the native permission API.
   try{permission=Notification.requestPermission()}catch{dismiss();return}
   if(dialog.open)dialog.close();
   Promise.resolve(permission).then(result=>{
     if(result!=='granted')return;
     // A signed-out visitor can grant permission; the auth observer registers
     // the token once a UID is available. A signed-in user registers now.
     refreshPush(true);
   }).catch(()=>{});
 };
 try{dialog.showModal();pushWelcomeShown=true}catch{}
}
