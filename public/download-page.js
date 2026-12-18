let installPrompt;
const button=document.getElementById('install'),status=document.getElementById('device');
const ua=navigator.userAgent, android=/Android/i.test(ua), ios=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
status.textContent=android?'Android detected. Browser installation is recommended.':ios?'Apple device detected. Use Safari to add MERK to your Home Screen.':'Use browser installation on your computer, or transfer the APK to an Android phone.';
if(ios)document.getElementById('apk').hidden=true;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;});
window.addEventListener('appinstalled',()=>{installPrompt=null;status.textContent='MERK has been installed.';});
button.addEventListener('click',async()=>{if(installPrompt){try{await installPrompt.prompt();const choice=await installPrompt.userChoice;status.textContent=choice.outcome==='accepted'?'Installation requested.':'Installation cancelled. You can try again from the browser menu.';}catch{document.getElementById('instructions').scrollIntoView();}finally{installPrompt=null;}}else{document.getElementById('instructions').scrollIntoView();}});
if('serviceWorker' in navigator)navigator.serviceWorker.register('/merk-app-sw.js').catch(()=>{});
