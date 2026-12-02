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

function seed(){
  return {
    recipes:[
      {
        id:uid(), name:'Bizcochuelo clásico', tag:'masas', desc:'La base de todo. Esponjoso y simple.',
        servings:8, currentVersion:0,
        versions:[{
          label:'v1', ts:Date.now(),
          ingredients:[
            {name:'Harina 0000', grams:200, pricePerKg:1200},
            {name:'Azúcar', grams:200, pricePerKg:1500},
            {name:'Huevo', grams:165, pricePerKg:3800},
            {name:'Manteca', grams:80, pricePerKg:9000},
          ],
          notes:'Batir huevos con azúcar a blanco. Incorporar harina tamizada en forma envolvente. Horno 180°C, 35 min.'
        }]
      },
      {
        id:uid(), name:'Crema pastelera', tag:'cremas', desc:'Para rellenar todo lo que se te ocurra.',
        servings:4, currentVersion:0,
        versions:[{
          label:'v1', ts:Date.now(),
          ingredients:[
            {name:'Leche', grams:500, pricePerKg:1300},
            {name:'Azúcar', grams:125, pricePerKg:1500},
            {name:'Yema', grams:90, pricePerKg:4200},
            {name:'Almidón de maíz', grams:45, pricePerKg:2600},
          ],
          notes:'Calentar leche. Blanquear yemas con azúcar y almidón. Unir y cocinar hasta espesar sin parar de revolver.'
        }]
      }
    ],
    tags:['masas','cremas','sin gluten','navidad']
  };
}
function uid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,7); }
