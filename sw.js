self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(Promise.all([caches.delete('cp-demo-01'),self.clients.claim()])))
self.addEventListener('push',e=>{
 let d={}
 try{d=e.data.json().data||{}}catch{}
 const id=d.chat_id||d.solicitud||d.quote_id||d.payment_id||d.diagnostic_id
 const path=typeof id==='string'&&/^[\w-]{1,128}$/.test(id)?(d.chat_id?'chat/':'folio/')+id:'avisos'
 e.waitUntil(self.registration.showNotification('Centralphone',{body:'Tienes una actualización. Toca para consultarla.',icon:'./icon192.png',data:{path}}))
})
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 const url=self.registration.scope+'#'+e.notification.data.path
 e.waitUntil((async()=>{for(const w of await self.clients.matchAll({type:'window'}))if(w.url.startsWith(self.registration.scope)){await w.navigate(url);return w.focus()}return self.clients.openWindow(url)})())
})
