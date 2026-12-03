/* ============================================================
   INGREDIENTES Y MARCAS — gestión del catálogo
   - Cambiar un precio actualiza la versión actual de las recetas
     que usan ese ingrediente + marca.
   - Renombrar cambia el nombre en todas las recetas.
   - Borrar solo lo quita de la lista; las recetas no cambian.
   ============================================================ */
let ingUI={ tab:'ing', q:'' };

const ICON_EDIT='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 4H4v16h16v-7M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>';
const ICON_DEL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>';
const ICON_PLUS='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';

function openIngredients(){ ingUI.q=''; ensureCatalog(); go('ingredients'); }

function viewIngredients(){
  const cat=buildCatalog();
  const q=norm(ingUI.q);
  const tabs=`<div class="seg">
      <button class="${ingUI.tab==='ing'?'on':''}" onclick="ingTab('ing')">Ingredientes</button>
      <button class="${ingUI.tab==='brand'?'on':''}" onclick="ingTab('brand')">Marcas</button>
    </div>`;
  const body=ingUI.tab==='ing'?ingredientsList(cat,q):brandsList(cat,q);
  return `<div class="view">
    <a class="back" onclick="go('home')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>Todas las recetas</a>
    <div class="rhead">
      <div>
        <h2>Ingredientes y marcas</h2>
        <p class="desc">Los precios que cambies acá se aplican a las recetas que los usan. Lo que cargues en una receta aparece acá solo.</p>
      </div>
      ${ingUI.tab==='ing'?`<button class="btn primary" onclick="askNewIngredient()">${ICON_PLUS}Nuevo ingrediente</button>`:''}
    </div>
    ${tabs}
    <div class="toolbar">
      <div class="search">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
        <input id="ingSearch" placeholder="${ingUI.tab==='ing'?'Buscar ingrediente o marca…':'Buscar marca…'}" value="${esc(ingUI.q)}" oninput="ingSearch(this.value)">
      </div>
    </div>
    <div id="ingBody">${body}</div>
  </div>`;
}

function ingredientsList(cat,q){
  const groups=new Map();
  cat.forEach(e=>{ const k=norm(e.name); if(!groups.has(k)) groups.set(k,{name:e.name,items:[]}); groups.get(k).items.push(e); });
  let list=[...groups.values()];
  if(q) list=list.filter(g=>norm(g.name).includes(q)||g.items.some(e=>norm(e.brand).includes(q)));
  list.sort((a,b)=>a.name.localeCompare(b.name,'es'));
  if(!list.length) return emptyBox(cat.length?'Ningún ingrediente coincide con tu búsqueda.':'Todavía no hay ingredientes. Creá uno o cargalos en una receta.');
  return `<div class="cat-list">`+list.map(g=>{
    g.items.sort((a,b)=>(a.brand?1:0)-(b.brand?1:0)||a.brand.localeCompare(b.brand,'es'));
    const total=g.items.reduce((s,e)=>s+e.uses,0);
    return `<div class="cat-card">
      <div class="cat-head">
        <div><div class="cat-name">${esc(g.name)}</div>
          <div class="cat-sub">${total?`en ${total} receta${total===1?'':'s'}`:'sin usar en recetas'}</div></div>
        <div class="cat-acts">
          <button class="anchor-btn" title="Renombrar" onclick="askRenameIngredient(${jsArg(g.name)})">${ICON_EDIT}</button>
        </div>
      </div>
      ${g.items.map(e=>catRow(e)).join('')}
      <button class="cat-add" onclick="askNewIngredient(${jsArg(g.name)})">${ICON_PLUS}Agregar marca</button>
    </div>`;
  }).join('')+`</div>`;
}

function catRow(e){
  return `<div class="cat-row">
    <div class="cat-brand">${e.brand?esc(e.brand):'<span class="muted">Sin marca</span>'}
      ${e.uses?`<small>${e.uses} receta${e.uses===1?'':'s'}</small>`:''}</div>
    <div class="field-wrap cost"><span class="pre">$</span>
      <input class="iprice" type="number" inputmode="decimal" step="any" min="0" placeholder="por kg" value="${e.pricePerKg||''}"
        onfocus="this.select()" onchange="changePrice(${jsArg(e.name)},${jsArg(e.brand)},this.value)"><span class="suffix">/kg</span></div>
    <button class="anchor-btn" title="Quitar de la lista" onclick="askDeleteEntry(${jsArg(e.name)},${jsArg(e.brand)})">${ICON_DEL}</button>
  </div>`;
}

function brandsList(cat,q){
  const m=new Map();
  cat.forEach(e=>{ if(!e.brand) return; const k=norm(e.brand);
    if(!m.has(k)) m.set(k,{name:e.brand,ings:[],uses:0});
    const b=m.get(k); b.ings.push(e.name); b.uses+=e.uses; });
  let list=[...m.values()];
  if(q) list=list.filter(b=>norm(b.name).includes(q));
  list.sort((a,b)=>a.name.localeCompare(b.name,'es'));
  if(!list.length) return emptyBox(m.size?'Ninguna marca coincide con tu búsqueda.':'Todavía no hay marcas. Se agregan al cargar un ingrediente con marca.');
  return `<div class="cat-list">`+list.map(b=>`<div class="cat-card">
      <div class="cat-head">
        <div><div class="cat-name">${esc(b.name)}</div>
          <div class="cat-sub">${esc(b.ings.join(', '))}</div></div>
        <div class="cat-acts">
          <button class="anchor-btn" title="Renombrar" onclick="askRenameBrand(${jsArg(b.name)})">${ICON_EDIT}</button>
          <button class="anchor-btn" title="Quitar de la lista" onclick="askDeleteBrand(${jsArg(b.name)})">${ICON_DEL}</button>
        </div>
      </div>
    </div>`).join('')+`</div>`;
}

function emptyBox(msg){ return `<div class="empty"><h3>Nada por acá</h3><p>${esc(msg)}</p></div>`; }

function ingTab(t){ ingUI.tab=t; ingUI.q=''; render(); }
function ingSearch(v){
  ingUI.q=v; const b=document.getElementById('ingBody');
  if(b) b.innerHTML=ingUI.tab==='ing'?ingredientsList(buildCatalog(),norm(v)):brandsList(buildCatalog(),norm(v));
}
function rerenderIngredients(){ const y=window.scrollY; render(); window.scrollTo(0,y); }

/* ---------- acciones ---------- */
function findEntry(name,brand){ return DB.catalog.find(e=>catKey(e.name,e.brand)===catKey(name,brand)); }
function bumpVersion(r){ const v=r.versions[r.currentVersion]; if(v) v.ts=Date.now(); }
function persistRecipes(list){ saveLocal(); list.forEach(r=>saveRecipeToSheet(r)); }

/* precio: catálogo + versión actual de las recetas que lo usan */
function changePrice(name,brand,val){
  const p=val===''?0:parseFloat(val);
  if(!isFinite(p)||p<0){ toast('Precio no válido'); return; }
  const e=findEntry(name,brand); if(!e) return;
  if((Number(e.pricePerKg)||0)===p) return;
  e.pricePerKg=p; e.updatedAt=Date.now();
  const k=catKey(name,brand), changed=[];
  DB.recipes.forEach(r=>{ const v=r.versions[r.currentVersion]; let hit=false;
    (v?.ingredients||[]).forEach(i=>{ if(catKey(i.name,i.brand)===k){ i.pricePerKg=p; hit=true; } });
    if(hit){ bumpVersion(r); changed.push(r); } });
  persistRecipes(changed);
  toast(changed.length?`Precio actualizado en ${changed.length} receta${changed.length===1?'':'s'}`:'Precio guardado');
  rerenderIngredients();
}

/* nuevo ingrediente (o nueva marca de uno existente) */
function askNewIngredient(name){
  const fixed=typeof name==='string';
  showModal(`
    <h3>${fixed?'Nueva marca de '+esc(name):'Nuevo ingrediente'}</h3>
    <div class="field"><label>Ingrediente</label>
      <input type="text" id="niName" value="${fixed?esc(name):''}" ${fixed?'readonly':''} placeholder="Ej: Harina 0000"></div>
    <div class="field"><label>Marca <span style="text-transform:none;font-weight:400">(opcional)</span></label>
      <input type="text" id="niBrand" placeholder="Ej: Blancaflor" list="brandOpts">
      <datalist id="brandOpts">${allBrands().map(b=>`<option value="${esc(b)}">`).join('')}</datalist></div>
    <div class="field"><label>Precio por kilo <span style="text-transform:none;font-weight:400">(opcional)</span></label>
      <input type="number" id="niPrice" inputmode="decimal" step="any" min="0" placeholder="$ por kg"></div>
    <div class="acts">
      <button class="btn" onclick="closeModal()">Cancelar</button>
      <button class="btn primary" onclick="saveNewIngredient()">Agregar</button>
    </div>`);
  focusIfIdle(fixed?'niBrand':'niName');
}
/* pone el cursor en un campo del modal, salvo que ya estés escribiendo en otro */
function focusIfIdle(id,select){
  setTimeout(()=>{ const a=document.activeElement; if(a && a.closest && a.closest('.modal') && a.matches('input,textarea')) return;
    const el=document.getElementById(id); el?.focus(); if(select) el?.select(); },60);
}
function allBrands(){ const m=new Map(); DB.catalog.forEach(e=>{ if(e.brand) m.set(norm(e.brand),e.brand); }); return [...m.values()].sort((a,b)=>a.localeCompare(b,'es')); }
function saveNewIngredient(){
  const name=(document.getElementById('niName').value||'').trim();
  let brand=(document.getElementById('niBrand').value||'').trim();
  const price=parseFloat(document.getElementById('niPrice').value)||0;
  if(!name){ toast('Escribí el nombre del ingrediente'); return; }
  // reutilizar cómo ya está escrita la marca / el ingrediente
  const sameBrand=DB.catalog.find(e=>e.brand && norm(e.brand)===norm(brand)); if(sameBrand) brand=sameBrand.brand;
  const sameName=DB.catalog.find(e=>norm(e.name)===norm(name));
  const finalName=sameName?sameName.name:name;
  if(findEntry(finalName,brand)){ toast('Ya está en la lista'); return; }
  DB.catalog.push({name:finalName,brand,pricePerKg:price,updatedAt:Date.now()});
  DB.catalogDeleted=(DB.catalogDeleted||[]).filter(d=>d.key!==catKey(finalName,brand));
  saveLocal(); closeModal(); toast('Agregado'); rerenderIngredients();
}

/* renombrar ingrediente: catálogo + todas las recetas (todas las versiones) */
function askRenameIngredient(name){ askRename('Renombrar ingrediente',name,'renameIngredient'); }
function askRenameBrand(name){ askRename('Renombrar marca',name,'renameBrand'); }
function askRename(title,current,fn){
  const n=countRecipes(fn==='renameIngredient'?(i=>norm(i.name)===norm(current)):(i=>norm(i.brand)===norm(current)));
  showModal(`
    <h3>${title}</h3>
    <p>${n?`Se va a cambiar en <b>${n} receta${n===1?'':'s'}</b>.`:'No se usa en ninguna receta.'}</p>
    <div class="field"><input type="text" id="rnInput" value="${esc(current)}"></div>
    <div class="acts">
      <button class="btn" onclick="closeModal()">Cancelar</button>
      <button class="btn primary" onclick="${fn}(${jsArg(current)},document.getElementById('rnInput').value)">Guardar</button>
    </div>`);
  focusIfIdle('rnInput',true);
}
function countRecipes(match){
  return DB.recipes.filter(r=>r.versions.some(v=>(v.ingredients||[]).some(match))).length;
}
function renameEverywhere(match, apply){
  const changed=[];
  DB.recipes.forEach(r=>{ let hit=false;
    r.versions.forEach(v=>(v.ingredients||[]).forEach(i=>{ if(match(i)){ apply(i); hit=true; } }));
    if(hit){ bumpVersion(r); changed.push(r); } });
  return changed;
}
/* si al renombrar quedan dos entradas iguales, se juntan (gana la más reciente) */
function dedupeCatalog(){ DB.catalog=mergeCatalogs(DB.catalog,[]); }

function renameIngredient(oldName,newName){
  newName=(newName||'').trim(); if(!newName){ toast('El nombre no puede quedar vacío'); return; }
  closeModal(); if(newName===oldName) return;
  const o=norm(oldName);
  DB.catalog.forEach(e=>{ if(norm(e.name)===o){ e.name=newName; e.updatedAt=Date.now(); } });
  const changed=renameEverywhere(i=>norm(i.name)===o, i=>{ i.name=newName; });
  dedupeCatalog(); persistRecipes(changed);
  toast(`Renombrado${changed.length?` en ${changed.length} receta${changed.length===1?'':'s'}`:''}`);
  rerenderIngredients();
}
function renameBrand(oldName,newName){
  newName=(newName||'').trim(); if(!newName){ toast('El nombre no puede quedar vacío'); return; }
  closeModal(); if(newName===oldName) return;
  const o=norm(oldName);
  DB.catalog.forEach(e=>{ if(norm(e.brand)===o){ e.brand=newName; e.updatedAt=Date.now(); } });
  const changed=renameEverywhere(i=>norm(i.brand)===o, i=>{ i.brand=newName; });
  dedupeCatalog(); persistRecipes(changed);
  toast(`Marca renombrada${changed.length?` en ${changed.length} receta${changed.length===1?'':'s'}`:''}`);
  rerenderIngredients();
}

/* borrar: solo de la lista */
function askDeleteEntry(name,brand){
  const label=esc(name)+(brand?' · '+esc(brand):'');
  showModal(`
    <h3>Quitar de la lista</h3>
    <p>Se quita <b>${label}</b> de la lista de sugerencias. Las recetas que lo usan no cambian.</p>
    <div class="acts">
      <button class="btn" onclick="closeModal()">Conservar</button>
      <button class="btn ghost" style="color:var(--warn);border-color:var(--warn)" onclick="deleteEntries(e=>catKey(e.name,e.brand)===${jsArg(catKey(name,brand))})">Quitar</button>
    </div>`);
}
function askDeleteBrand(brand){
  showModal(`
    <h3>Quitar marca</h3>
    <p>Se quita <b>${esc(brand)}</b> y sus precios de la lista de sugerencias. Las recetas que la usan no cambian.</p>
    <div class="acts">
      <button class="btn" onclick="closeModal()">Conservar</button>
      <button class="btn ghost" style="color:var(--warn);border-color:var(--warn)" onclick="deleteEntries(e=>norm(e.brand)===${jsArg(norm(brand))})">Quitar</button>
    </div>`);
}
function deleteEntries(match){
  closeModal();
  const now=Date.now(); const gone=DB.catalog.filter(match);
  DB.catalog=DB.catalog.filter(e=>!match(e));
  DB.catalogDeleted=mergeDeleted(DB.catalogDeleted,gone.map(e=>({key:catKey(e.name,e.brand),ts:now})));
  saveLocal(); toast('Quitado de la lista'); rerenderIngredients();
}
