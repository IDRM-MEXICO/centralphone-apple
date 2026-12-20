'use strict';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
function destination(data){
 const d=data||{},id=d.chat_id||d.solicitud||d.quote_id||d.payment_id||d.diagnostic_id;
 return typeof id==='string'&&/^[\w-]{1,128}$/.test(id)?(d.chat_id?'chat/':'folio/')+id:'avisos'
}
self.addEventListener('notificationclick',e=>{
 const hash=e.notification.data?.cpPath;
 if(typeof hash!=='string'||!(/^(?:avisos|(?:chat|folio)\/[\w-]{1,128})$/.test(hash)))return;
 e.stopImmediatePropagation();e.notification.close();
 const url=self.registration.scope+'#'+hash;
 e.waitUntil((async()=>{
 for(const w of await self.clients.matchAll({type:'window',includeUncontrolled:true})){
 if(w.url.startsWith(self.registration.scope)){await w.navigate(url);return w.focus()}
 }
 return self.clients.openWindow(url)
 })())
});
importScripts('./config.js','https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js','https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');
firebase.initializeApp(CP.firebase);
firebase.messaging().onBackgroundMessage(payload=>{
 const d=payload.data||{};
 // Worker sends data-only web messages. Never display client data on the lock screen.
 return self.registration.showNotification('Centralphone',{body:d.cp_test==='1'?'Notificaciones de Centralphone activas.':'Tienes una actualización. Toca para consultarla.',icon:self.registration.scope+'icon192.png',badge:self.registration.scope+'icon192.png',data:{cpPath:destination(d)}})
});
