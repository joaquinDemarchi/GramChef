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
  return { recipes:data.recipes||[], tags:data.tags||[] };
}

async function saveRemote(action, payload){
  const url=getApiUrl(); if(!url) return;
  showSyncBadge('loading');
  try{
    const res=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain'},
      body:JSON.stringify({action,...payload})});
    const d=await res.json();
    if(d.error) throw new Error(d.error);
    showSyncBadge('ok');
  }catch(e){ showSyncBadge('error'); console.error('Sync error:',e); }
}

function save(){ saveLocal(); }
function saveRecipeToSheet(recipe){ saveLocal(); if(isConnected()) saveRemote('saveRecipe',{recipe}); }
function deleteRecipeFromSheet(id){ saveLocal(); if(isConnected()) saveRemote('deleteRecipe',{id}); }
function saveTagsToSheet(){ saveLocal(); if(isConnected()) saveRemote('saveTags',{tags:DB.tags}); }

function showSyncBadge(status){
  let b=document.getElementById('syncBadge');
  if(!b){const bar=document.querySelector('.logo-txt');if(!bar)return;b=document.createElement('span');
    b.id='syncBadge';bar.appendChild(b);}
  if(status==='ok'){b.className='sync-badge';b.textContent='\u2713 Sync';setTimeout(()=>{if(b.textContent.includes('Sync'))b.textContent='';},2500);}
  else if(status==='error'){b.className='sync-badge error';b.textContent='\u2717 Error sync';}
  else if(status==='loading'){b.className='sync-badge loading';b.textContent='\u21BB Guardando...';}
}

function uid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,7); }
