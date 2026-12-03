function viewLoading(){
  return '<div class="view"><div class="loading-screen"><div class="spinner"></div><p>Cargando recetas desde Google Sheets…</p></div></div>';
}

function viewConfig(){
  const current=getApiUrl();
  const n=DB.recipes.length;
  const pend=pendingCount();
  return `<div class="view">
    <div class="config-card">
      <h2>Respaldo</h2>
      <p class="sub">Guardá una copia de las ${n} receta${n===1?'':'s'} de este dispositivo en un archivo. En el celu podés mandarla a Drive, Archivos, WhatsApp o mail.</p>
      <div class="cfg-actions">
        <button class="btn primary" onclick="exportBackup()">Descargar respaldo</button>
        <label class="btn" for="importFile">Restaurar respaldo</label>
        <input id="importFile" type="file" accept="application/json,.json" hidden onchange="importBackup(this)">
      </div>
      <p class="hint">Restaurar suma las recetas del archivo a las que ya tenés; no borra ninguna.</p>
    </div>

    <div class="config-card">
      <h2>Google Sheets</h2>
      ${current
        ? `<p class="sub">Conectado. Las recetas se guardan en tu hoja y en este dispositivo.${pend?` <b>${pend} cambio${pend===1?'':'s'} pendiente${pend===1?'':'s'} de subir</b> (se reintenta al abrir la app).`:''}</p>`
        : `<p class="sub">Conectá GramChef a tu hoja para tener las recetas en la nube y editarlas también desde Sheets.</p>`}
      <div class="steps">
        <b>1.</b> Abrí tu hoja de GramChef → Extensiones → Apps Script<br>
        <b>2.</b> Implementar → Gestionar implementaciones<br>
        <b>3.</b> Copiá la URL de la App web (termina en <code>/exec</code>) y pegala acá<br>
        <span class="muted">Si nunca la implementaste: Implementar → Nueva implementación → App web · Ejecutar como: Yo · Acceso: Cualquier persona.</span>
      </div>
      <div class="field">
        <label>URL del Apps Script</label>
        <input id="apiUrlInput" type="text" placeholder="https://script.google.com/macros/s/.../exec" value="${esc(current)}">
      </div>
      <p class="hint">Al conectar se juntan las recetas de este dispositivo con las de la hoja: no se borra ninguna. Antes se guarda una copia automática.</p>
      <div class="cfg-actions">
        <button class="btn primary" onclick="connectApi()">${current?'Volver a sincronizar':'Conectar y sincronizar'}</button>
        <button class="btn" onclick="skipConfig()">${n?'Volver a mis recetas':'Usar sin conexión'}</button>
      </div>
    </div>
  </div>`;
}

async function connectApi(){
  const url=document.getElementById('apiUrlInput').value.trim();
  if(!url){ toast('Pegá la URL del Apps Script'); return; }
  const prevUrl=getApiUrl();
  const local=loadLocal();
  DB=local; backupLocalSnapshot('antes de conectar');
  setApiUrl(url);
  state.view='loading'; render();
  let remote;
  try{
    remote=await loadRemote();
  }catch(e){
    toast('No se pudo conectar: '+e.message);
    setApiUrl(prevUrl);
    state.view='config'; render(); return;
  }
  // juntar: la hoja es la base y se suma/actualiza lo de este dispositivo
  const {data,toPush,tagsChanged}=mergeCollections(remote,local);
  DB=data; ensureCatalog(); saveLocal();
  toPush.forEach(id=>markPending('save',id));
  if(tagsChanged) markPending('tags');
  state.view='home'; render();
  if(toPush.length||tagsChanged){
    toast('Subiendo '+toPush.length+' receta(s) a la hoja…');
    await flushPending();
    const left=pendingCount();
    toast(left?'Quedaron '+left+' cambio(s) sin subir; se reintenta al abrir la app'
              :'Listo: '+DB.recipes.length+' receta(s) en la hoja');
  } else {
    toast('Conectado — '+DB.recipes.length+' receta(s)');
  }
}

function skipConfig(){ state.view='home'; render(); }
