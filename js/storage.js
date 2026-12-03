/* ---- modelo de datos ---- */
let DB = loadLocal();

function loadLocal(){
  try{const raw=localStorage.getItem(KEY); if(raw) return JSON.parse(raw);}catch(e){}
  return {recipes:[],tags:['masas','cremas','sin gluten','navidad']};
}
function saveLocal(){ try{localStorage.setItem(KEY,JSON.stringify(DB));}catch(e){} }

async function loadRemote(){
  const url=getApiUrl(); if(!url) return null;
  const res=await fetch(url); if(!res.ok) throw new Error('Error '+res.status);
  const data=await res.json();
  if(data.error) throw new Error(data.error);
  // 'ingredients' es la pestaña de precios de la hoja (si el script la envía)
  return { recipes:data.recipes||[], tags:data.tags||[], sheetIngredients:Array.isArray(data.ingredients)?data.ingredients:[] };
}

/* devuelve true si la hoja confirmó el cambio */
async function saveRemote(action, payload){
  const url=getApiUrl(); if(!url) return false;
  showSyncBadge('loading');
  try{
    const res=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain'},
      body:JSON.stringify({action,...payload})});
    const d=await res.json();
    if(d.error) throw new Error(d.error);
    showSyncBadge('ok');
    return true;
  }catch(e){ showSyncBadge('error'); console.error('Sync error:',e); return false; }
}

/* ============================================================
   PENDIENTES
   Todo cambio que todavía no confirmó la hoja queda anotado acá
   (en este navegador). Al abrir la app se vuelve a enviar, y al
   descargar la hoja no se pisa lo que sigue pendiente.
   ============================================================ */
function loadPending(){
  try{ const p=JSON.parse(localStorage.getItem(PENDING_KEY)); if(p) return {save:p.save||[],del:p.del||[],tags:!!p.tags}; }catch(e){}
  return {save:[],del:[],tags:false};
}
function storePending(p){ try{localStorage.setItem(PENDING_KEY,JSON.stringify(p));}catch(e){} }
function markPending(kind,id){
  const p=loadPending();
  if(kind==='tags'){ p.tags=true; }
  else{
    const other=kind==='save'?'del':'save';
    p[other]=p[other].filter(x=>x!==id);
    if(!p[kind].includes(id)) p[kind].push(id);
  }
  storePending(p);
}
function clearPending(kind,id){
  const p=loadPending();
  if(kind==='tags') p.tags=false; else p[kind]=p[kind].filter(x=>x!==id);
  storePending(p);
}
function pendingCount(){ const p=loadPending(); return p.save.length+p.del.length+(p.tags?1:0); }

/* los envíos van de a uno, en orden, para no pisarse en la hoja */
let syncChain=Promise.resolve();
const syncSeq={};
function enqueue(fn){ syncChain=syncChain.then(fn,fn); return syncChain; }

function pushRecipe(id){
  const seq=syncSeq[id]=(syncSeq[id]||0)+1;
  return enqueue(async()=>{
    const r=DB.recipes.find(x=>x.id===id);
    if(!r){ clearPending('save',id); return; }
    const ok=await saveRemote('saveRecipe',{recipe:r});
    if(ok && syncSeq[id]===seq) clearPending('save',id);
  });
}
function pushDelete(id){
  const seq=syncSeq[id]=(syncSeq[id]||0)+1;
  return enqueue(async()=>{
    const ok=await saveRemote('deleteRecipe',{id});
    if(ok && syncSeq[id]===seq) clearPending('del',id);
  });
}
function pushTags(){
  const seq=syncSeq.__tags=(syncSeq.__tags||0)+1;
  return enqueue(async()=>{
    const ok=await saveRemote('saveTags',{tags:DB.tags});
    if(ok && syncSeq.__tags===seq) clearPending('tags');
  });
}

/* reenvía todo lo pendiente */
function flushPending(){
  if(!isConnected()) return Promise.resolve();
  const p=loadPending();
  p.save.forEach(pushRecipe);
  p.del.forEach(pushDelete);
  if(p.tags) pushTags();
  return syncChain;
}

function save(){ saveLocal(); }
function saveRecipeToSheet(recipe){ saveLocal(); if(isConnected()){ markPending('save',recipe.id); pushRecipe(recipe.id); } }
function deleteRecipeFromSheet(id){ saveLocal(); if(isConnected()){ markPending('del',id); pushDelete(id); } }
function saveTagsToSheet(){ saveLocal(); if(isConnected()){ markPending('tags'); pushTags(); } }

/* ============================================================
   MEZCLA
   ============================================================ */
function lastTs(r){ return Math.max(0,...(r.versions||[]).map(v=>Number(v.ts)||0)); }
function unionTags(a,b){ const out=[...a]; b.forEach(t=>{ if(t && !out.includes(t)) out.push(t); }); return out; }

/* Al abrir la app conectada: la hoja manda, salvo lo que este
   dispositivo todavía no pudo enviar. */
function mergeRemoteWithPending(remote, local){
  const p=loadPending();
  const recipes=remote.recipes.filter(r=>!p.del.includes(r.id));
  p.save.forEach(id=>{
    const mine=local.recipes.find(r=>r.id===id); if(!mine) return;
    const i=recipes.findIndex(r=>r.id===id);
    if(i>=0) recipes[i]=mine; else recipes.unshift(mine);
  });
  const tags=p.tags?unionTags(local.tags||[],remote.tags):remote.tags;
  // el catálogo es de este dispositivo; la hoja solo aporta su pestaña 'ingredients'
  return {recipes,tags,catalog:local.catalog||[],catalogDeleted:local.catalogDeleted||[],sheetIngredients:remote.sheetIngredients||[]};
}

/* Une dos colecciones sin perder recetas: si un id está en las dos
   se queda la versión guardada más recientemente.
   Devuelve también qué recetas de `mine` hay que enviar. */
function mergeCollections(base, mine){
  const recipes=base.recipes.map(r=>r);
  const toPush=[];
  (mine.recipes||[]).forEach(m=>{
    const i=recipes.findIndex(r=>r.id===m.id);
    if(i<0){ recipes.push(m); toPush.push(m.id); }
    else if(lastTs(m)>lastTs(recipes[i])){ recipes[i]=m; toPush.push(m.id); }
  });
  const tags=unionTags(base.tags||[],mine.tags||[]);
  const tagsChanged=tags.length!==(base.tags||[]).length;
  return {data:{recipes,tags,
    catalog:mergeCatalogs(base.catalog,mine.catalog),
    catalogDeleted:mergeDeleted(base.catalogDeleted,mine.catalogDeleted),
    sheetIngredients:base.sheetIngredients||mine.sheetIngredients||[]},toPush,tagsChanged};
}

/* ============================================================
   RESPALDO (descargar / restaurar un archivo .json)
   ============================================================ */
function backupLocalSnapshot(reason){
  try{ localStorage.setItem(BACKUP_KEY,JSON.stringify({reason,ts:Date.now(),data:DB})); }catch(e){}
}

async function exportBackup(){
  const d=new Date();
  const stamp=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const name='gramchef-respaldo-'+stamp+'.json';
  const json=JSON.stringify({app:'GramChef',exportedAt:d.toISOString(),data:DB},null,2);
  const file=new File([json],name,{type:'application/json'});
  // en el celu, "compartir" deja guardarlo en Drive, Archivos, WhatsApp, mail…
  if(navigator.canShare && navigator.canShare({files:[file]})){
    try{ await navigator.share({files:[file],title:'Respaldo GramChef'}); toast('Respaldo listo'); return; }
    catch(e){ if(e.name==='AbortError') return; }
  }
  const a=document.createElement('a');
  a.href=URL.createObjectURL(file); a.download=name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  toast('Respaldo descargado ('+DB.recipes.length+' recetas)');
}

function importBackup(input){
  const f=input.files&&input.files[0]; input.value='';
  if(!f) return;
  const rd=new FileReader();
  rd.onload=()=>{
    let parsed;
    try{ parsed=JSON.parse(rd.result); }catch(e){ toast('El archivo no es un respaldo válido'); return; }
    const data=parsed.data||parsed;
    if(!Array.isArray(data.recipes)){ toast('El archivo no es un respaldo válido'); return; }
    backupLocalSnapshot('antes de restaurar');
    const {data:merged,toPush,tagsChanged}=mergeCollections(DB,data);
    DB=merged; ensureCatalog(); saveLocal();
    if(isConnected()){
      toPush.forEach(id=>{ markPending('save',id); pushRecipe(id); });
      if(tagsChanged){ markPending('tags'); pushTags(); }
    }
    toast(toPush.length?toPush.length+' receta(s) restauradas':'No había recetas nuevas en el respaldo');
    state.view='home'; render();
  };
  rd.readAsText(f);
}

function showSyncBadge(status){
  let b=document.getElementById('syncBadge');
  if(!b){const bar=document.querySelector('.logo-txt');if(!bar)return;b=document.createElement('span');
    b.id='syncBadge';bar.appendChild(b);}
  if(status==='ok'){b.className='sync-badge';b.textContent='✓ Sync';setTimeout(()=>{if(b.textContent.includes('Sync'))b.textContent='';},2500);}
  else if(status==='error'){b.className='sync-badge error';b.textContent='✗ Error sync';}
  else if(status==='loading'){b.className='sync-badge loading';b.textContent='↻ Guardando...';}
}

function uid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,7); }
