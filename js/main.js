/* ---- init ---- */
(async function init(){
  const t=localStorage.getItem('gramchef_theme')|| (window.matchMedia&&window.matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');
  document.documentElement.setAttribute('data-theme',t);
  setThemeIcon(t);
  if(!isConnected()){
    DB=loadLocal();
    if(DB.recipes.length===0) state.view='config';
    render(); return;
  }
  state.view='loading'; render();
  try{
    const remote=await loadRemote();
    if(remote){ DB=mergeRemoteWithPending(remote, loadLocal()); saveLocal(); }
  }catch(e){
    console.error('Error cargando desde Sheets:',e);
    DB=loadLocal();
    toast('Sin conexi\u00f3n — usando cach\u00e9 local');
  }
  state.view='home'; render();
  if(pendingCount()>0) flushPending();
})();
