'use strict';
// Installation is offered before the one-time notifications permission.
let installPrompt=null,installStepDone=false,installPromptActive=false;
const installWelcomeKey='cpInstallWelcome1';
function installationWasOffered(){
 try{return localStorage.getItem(installWelcomeKey)==='1'}catch{return false}
}
function finishInstallStep(remember=true){
 if(installStepDone)return;
 installStepDone=true;
 if(remember)try{localStorage.setItem(installWelcomeKey,'1')}catch{}
 const dialog=document.querySelector('#install-welcome');
 if(dialog?.open)dialog.close();
 if(typeof ready!=='undefined'&&ready&&typeof offerPushOnFirstAccess==='function')offerPushOnFirstAccess();
}
function updateInstallOffer(){
 const dialog=document.querySelector('#install-welcome');
 if(!dialog?.open||installPromptActive)return;
 const button=document.querySelector('#install-welcome-continue'),desc=document.querySelector('#install-welcome-description');
 if(installPrompt){
   button.hidden=false;button.textContent='Instalar Centralphone';
   desc.textContent='Agrega Centralphone a tu pantalla de inicio para mantener tus servicios a la mano.';
 }
}
window.addEventListener('beforeinstallprompt',event=>{
 event.preventDefault();
 installPrompt=event;
 updateInstallOffer();
});
window.addEventListener('appinstalled',()=>{
 installPrompt=null;
 finishInstallStep();
});
function showInstallInstructions(){
 const button=document.querySelector('#install-welcome-continue'),desc=document.querySelector('#install-welcome-description'),browser=document.querySelector('#install-welcome-browser');
 if(isAppleMobile()){
   desc.textContent='En Safari, toca Compartir y elige Agregar a pantalla de inicio. Si aparece Abrir como app web, actívalo. Luego abre el icono de Centralphone para autorizar las notificaciones.';
 }else{
   desc.textContent='Abre el menú del navegador y elige Instalar aplicación o Agregar a pantalla de inicio. Abre Centralphone desde su icono al terminar.';
 }
 button.hidden=true;
 browser.hidden=false;
}
function offerInstallOnFirstAccess(){
 if(installStepDone)return;
 if(installMode()||installationWasOffered()){finishInstallStep(false);return}
 const dialog=document.querySelector('#install-welcome'),button=document.querySelector('#install-welcome-continue'),browser=document.querySelector('#install-welcome-browser'),desc=document.querySelector('#install-welcome-description');
 if(!dialog||typeof dialog.showModal!=='function'||!button||!browser||!desc){finishInstallStep(false);return}
 if(dialog.open)return;
 dialog.oncancel=event=>event.preventDefault();
 if(isAppleMobile())button.textContent='Cómo instalar en iPhone';
 browser.onclick=()=>finishInstallStep();
 button.onclick=async()=>{
   if(installPromptActive)return;
   if(!installPrompt){showInstallInstructions();return}
   const prompt=installPrompt;installPrompt=null;installPromptActive=true;
   button.disabled=true;
   try{
     // Must be called synchronously in the user's button gesture.
     const shown=prompt.prompt();
     const result=await shown;
     const choice=await (prompt.userChoice||result);
     if(installStepDone)return;
     if(choice?.outcome==='accepted'){finishInstallStep();return}
     showInstallInstructions();
   }catch{if(!installStepDone)showInstallInstructions()}
   finally{installPromptActive=false;button.disabled=false;updateInstallOffer()}
 };
 try{dialog.showModal();updateInstallOffer()}catch{finishInstallStep(false)}
}
