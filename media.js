'use strict';
// Camera and gallery controls. Photos stay on the device until the form is sent.
const cpPhotos=new WeakMap();
function photoPicker(title){
 return '<fieldset class="cp-media"><legend>'+title+'</legend><div class="cp-media-buttons"><button type="button" class="btn" data-action="take-photo">Tomar fotografía</button><button type="button" class="btn" data-action="choose-photo">Seleccionar de galería</button></div><input class="cp-file" type="file" accept="image/*" capture="environment" data-cp-photo="camera" hidden><input class="cp-file" type="file" accept="image/*" data-cp-photo="gallery" hidden><div class="cp-photo-preview" hidden><img alt="Fotografía seleccionada"><p></p><button class="btn" type="button" data-action="remove-photo">Quitar fotografía</button></div></fieldset>';
}
function clearPhoto(box){
 if(!box)return;
 const old=cpPhotos.get(box);
 if(old)URL.revokeObjectURL(old.url);
 cpPhotos.delete(box);
 box.querySelectorAll('input').forEach(x=>x.value='');
 const p=box.querySelector('.cp-photo-preview');p.hidden=true;p.querySelector('img').removeAttribute('src');
}
function selectedPhoto(form){return cpPhotos.get(form.querySelector('.cp-media'))?.file}
function setPhoto(input){
 const file=input.files?.[0];if(!file)return;
 const box=input.closest('.cp-media');
 if(file.type&&!file.type.startsWith('image/')){notice('Selecciona una fotografía válida.');input.value='';return}
 clearPhoto(box);
 const url=URL.createObjectURL(file);cpPhotos.set(box,{file,url});
 const p=box.querySelector('.cp-photo-preview');p.hidden=false;p.querySelector('img').src=url;p.querySelector('p').textContent=file.name||'Fotografía seleccionada';
}
function mediaAction(button,id){
 const box=button.closest('.cp-media');
 if(id==='remove-photo'){clearPhoto(box);return true}
 if(id==='take-photo'||id==='choose-photo'){
 box.querySelector('[data-cp-photo="'+(id==='take-photo'?'camera':'gallery')+'"]').click();return true
 }
 return false
}
let scanner=null,qrLoading=null;
function parseClaim(raw,origin){
 const value=String(raw??'').trim();
 let m=value.match(/^(?:centralphone:\/\/vincular\/)?(?:CP-)?([0-9]{1,19})\/([0-9]{6}|[a-f0-9]{32})$/);
 if(!m&&value.startsWith(origin+'/vincular/'))m=value.slice((origin+'/vincular/').length).match(/^(?:CP-)?([0-9]{1,19})#([a-f0-9]{32})$/);
 if(!m)return null;
 const number=m[1].replace(/^0+/,'');
 if(!number||number.length===19&&number>'9223372036854775807')return null;
 return {folio:number,codigo:m[2]}
}
function qrDecoder(){
 if(window.jsQR)return Promise.resolve(window.jsQR)
 if(!qrLoading)qrLoading=script('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js').then(()=>{if(!window.jsQR)throw Error('No QR decoder');return window.jsQR}).catch(e=>{qrLoading=null;throw e});
 return qrLoading
}
async function decodeQR(source,detector){
 if(detector){try{const found=await detector.detect(source);return found[0]?.rawValue||''}catch{}}
 const c=document.createElement('canvas'),w=source.videoWidth||source.width,h=source.videoHeight||source.height;
 if(!w||!h)return '';
 const ratio=Math.min(1,1600/Math.max(w,h));c.width=Math.max(1,Math.round(w*ratio));c.height=Math.max(1,Math.round(h*ratio));const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0,c.width,c.height);
 const decode=await qrDecoder(),d=ctx.getImageData(0,0,c.width,c.height);
 return decode(d.data,d.width,d.height,{inversionAttempts:'attemptBoth'})?.data||''
}
async function nativeDetector(){try{if(window.BarcodeDetector&&(!BarcodeDetector.getSupportedFormats||(await BarcodeDetector.getSupportedFormats()).includes('qr_code')))return new BarcodeDetector({formats:['qr_code']})}catch{}return null}
function closeScanner(){
 const s=scanner;scanner=null;if(!s)return;
 clearTimeout(s.timer);s.stream?.getTracks().forEach(t=>t.stop());s.video.srcObject=null;s.panel.hidden=true
}
async function acceptQR(raw,uid){
 if(user?.uid!==uid||route()[0]!=='vincular')return;
 const parsed=parseClaim(raw,CP.worker);
 if(!parsed)fail('QR de Centralphone no reconocido. Usa el código de seis dígitos o una imagen completa del ticket.');
 if(confirm('¿Vincular el folio '+parsed.folio+' a tu cuenta?'))await claim(parsed.folio,parsed.codigo)
}
async function readQRFile(file){
 const uid=user?.uid;
 try{const c=await imageCanvas(file,2000),raw=await decodeQR(c,await nativeDetector());if(!raw)fail('No se encontró un QR legible. Intenta con una imagen más clara.');await acceptQR(raw,uid)}
 catch(e){if(e.reason)throw e;fail('No se pudo leer el QR. Revisa la imagen y la conexión o usa el código de seis dígitos.')}
}
async function openScanner(){
 closeScanner();
 if(!navigator.mediaDevices?.getUserMedia)fail('La cámara no está disponible en este navegador. Usa una fotografía del QR o el código de seis dígitos.');
 const panel=$('#qr-scanner'),video=panel.querySelector('video'),status=panel.querySelector('p'),uid=user?.uid;
 const s={panel,video,stream:null,timer:null};scanner=s;panel.hidden=false;status.textContent='Abriendo cámara…';
 try{
 const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});
 if(scanner!==s){stream.getTracks().forEach(t=>t.stop());return}
 s.stream=stream;video.srcObject=stream;await video.play();
 const detector=await nativeDetector();if(!detector)await qrDecoder();
 status.textContent='Centra el QR del ticket dentro de la cámara.';
 const tick=async()=>{
 if(scanner!==s)return;
 try{if(video.readyState>=2){const raw=await decodeQR(video,detector);if(raw){if(scanner!==s)return;const parsed=parseClaim(raw,CP.worker);if(parsed){closeScanner();await acceptQR(raw,uid);return}status.textContent='El QR leído no pertenece a Centralphone.'}}}
 catch(e){if(scanner===s)closeScanner();notice(e.reason||'No se pudo leer el QR. Usa la galería o el código.');return}
 if(scanner===s)s.timer=setTimeout(tick,240)
 };
 tick();
 }catch(e){if(scanner!==s)return;closeScanner();fail('No se pudo abrir o leer la cámara. Permite el acceso en los ajustes del navegador, o utiliza Tomar foto del QR / Galería.')}
}
function qrControls(){return '<section><b>Escanear QR</b>'+action('scanQR','Escanear con cámara',true)+'<div id="qr-scanner" hidden><video autoplay muted playsinline></video><p></p>'+action('closeQR','Cerrar cámara')+'</div><div class="cp-media-buttons">'+action('captureQR','Tomar foto del QR')+action('galleryQR','Leer QR de galería')+'</div><input class="cp-file" type="file" id="qr-camera" accept="image/*" capture="environment" hidden><input class="cp-file" type="file" id="qr" accept="image/*" hidden></section>'}
window.addEventListener('pagehide',closeScanner);
document.addEventListener('visibilitychange',()=>{if(document.hidden)closeScanner()});
