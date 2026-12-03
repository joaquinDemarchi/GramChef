/* ---- init ---- */
(async function init(){
  const t=localStorage.getItem('gramchef_theme')|| (window.matchMedia&&window.matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');
  document.documentElement.setAttribute('data-theme',t);
  setThemeIcon(t);
  if(!isConnected()){
    DB=loadLocal(); ensureCatalog(); saveLocal();
    if(DB.recipes.length===0) state.view='config';
    render(); return;
  }
  state.view='loading'; render();
  try{
    const remote=await loadRemote();
    if(remote){ DB=mergeRemoteWithPending(remote, loadLocal()); ensureCatalog(); saveLocal(); }
  }catch(e){
    console.error('Error cargando desde Sheets:',e);
    DB=loadLocal();
    toast('Sin conexi\u00f3n — usando cach\u00e9 local');
  }
  state.view='home'; render();
  if(pendingCount()>0) flushPending();
})();

/* ---- sin conexión: registra el service worker (solo en http/https) ---- */
if('serviceWorker' in navigator && location.protocol.startsWith('http')){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('sw.js').catch(e=>console.warn('Service worker no registrado:',e));
  });
}
