/* ============================================================
   CATÁLOGO DE INGREDIENTES Y MARCAS
   DB.catalog guarda una entrada por ingrediente + marca:
     {name, brand, pricePerKg, updatedAt}
   Se completa solo con lo que cargás en las recetas, con la
   pestaña 'ingredients' de la hoja (si el script la envía) y se
   gestiona desde la sección Ingredientes.
   DB.catalogDeleted recuerda lo que quitaste de la lista, para que
   no vuelva salvo que lo uses al guardar una receta.
   ============================================================ */
function norm(s){ return (s||'').toString().normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim(); }
function catKey(name,brand){ return norm(name)+'|'+norm(brand); }

/* trae al catálogo lo que aparece en las recetas (y en la hoja) */
/* revive: claves (ingrediente|marca) que se acaban de usar al guardar una
   receta; si estaban borradas de la lista, vuelven. */
function ensureCatalog(revive){
  if(!Array.isArray(DB.catalog)) DB.catalog=[];
  if(!Array.isArray(DB.catalogDeleted)) DB.catalogDeleted=[];
  const byKey=new Map(DB.catalog.map(e=>[catKey(e.name,e.brand),e]));
  const deleted=new Map(DB.catalogDeleted.map(d=>[d.key,d.ts]));
  (revive||[]).forEach(k=>deleted.delete(k));
  const lines=[];
  DB.recipes.forEach(r=>(r.versions||[]).forEach(v=>(v.ingredients||[]).forEach(i=>lines.push({i,ts:Number(v.ts)||0}))));
  lines.sort((a,b)=>a.ts-b.ts);
  lines.forEach(({i,ts})=>{
    const name=(i.name||'').trim(), brand=(i.brand||'').trim(); if(!name) return;
    const k=catKey(name,brand), price=Number(i.pricePerKg)||0;
    if(deleted.has(k)) return;
    const e=byKey.get(k);
    if(!e){ const n={name,brand,pricePerKg:price,updatedAt:ts}; DB.catalog.push(n); byKey.set(k,n); deleted.delete(k); return; }
    if(ts>(e.updatedAt||0)){ e.name=name; e.brand=brand; if(price>0) e.pricePerKg=price; e.updatedAt=ts; }
    else if(!e.pricePerKg && price>0) e.pricePerKg=price;
  });
  // pestaña 'ingredients' de la hoja: solo suma nombres que no tengas
  (DB.sheetIngredients||[]).forEach(x=>{
    const name=(x.name||'').trim(); if(!name) return;
    if(DB.catalog.some(e=>norm(e.name)===norm(name))) return;
    if(deleted.has(catKey(name,''))) return;
    DB.catalog.push({name,brand:'',pricePerKg:Number(x.pricePerKg)||0,updatedAt:0});
  });
  DB.catalogDeleted=[...deleted].map(([key,ts])=>({key,ts}));
}

/* une dos catálogos (respaldo, otro dispositivo): gana lo más reciente */
function mergeCatalogs(a,b){
  const m=new Map();
  [...(a||[]),...(b||[])].forEach(e=>{ const k=catKey(e.name,e.brand), p=m.get(k);
    if(!p || (e.updatedAt||0)>(p.updatedAt||0)) m.set(k,{...e}); });
  return [...m.values()];
}
function mergeDeleted(a,b){
  const m=new Map(); [...(a||[]),...(b||[])].forEach(d=>{ if(!m.has(d.key)||d.ts>m.get(d.key)) m.set(d.key,d.ts); });
  return [...m].map(([key,ts])=>({key,ts}));
}

/* cuántas recetas (versión actual) usan cada ingrediente + marca */
function catalogUses(){
  const uses=new Map();
  DB.recipes.forEach(r=>{ const v=r.versions[r.currentVersion]; const seen=new Set();
    (v?.ingredients||[]).forEach(i=>{ const k=catKey(i.name,i.brand); if(seen.has(k)) return; seen.add(k); uses.set(k,(uses.get(k)||0)+1); }); });
  return uses;
}

/* vista para las listas desplegables del editor */
function buildCatalog(){
  if(!Array.isArray(DB.catalog)) ensureCatalog();
  const uses=catalogUses();
  return DB.catalog.map(e=>({name:e.name,brand:e.brand||'',pricePerKg:Number(e.pricePerKg)||0,ts:e.updatedAt||0,uses:uses.get(catKey(e.name,e.brand))||0}));
}

/* nombres únicos, los más usados primero */
function ingredientNames(cat){
  const by=new Map();
  cat.forEach(e=>{ const k=norm(e.name); const p=by.get(k);
    if(!p) by.set(k,{name:e.name,uses:e.uses,ts:e.ts,entry:e});
    else{ p.uses+=e.uses; if(e.ts>p.ts){ p.ts=e.ts; p.entry=e; p.name=e.name; } } });
  return [...by.values()].sort((a,b)=>b.uses-a.uses||b.ts-a.ts);
}

/* marcas: primero las usadas con este ingrediente */
function brandList(cat, ingName){
  const n=norm(ingName); const mine=new Map(), others=new Map();
  cat.forEach(e=>{ if(!e.brand) return; const k=norm(e.brand);
    const target=(n && norm(e.name)===n)?mine:others;
    const p=target.get(k); if(!p) target.set(k,{name:e.brand,uses:e.uses,entry:target===mine?e:null}); else p.uses+=e.uses; });
  const a=[...mine.values()].sort((x,y)=>y.uses-x.uses);
  const b=[...others.values()].filter(o=>!mine.has(norm(o.name))).sort((x,y)=>y.uses-x.uses);
  return [...a,...b];
}

/* precio recordado para ingrediente (+ marca, si hay) */
function lookupPrice(cat, name, brand){
  const n=norm(name), b=norm(brand);
  const exact=cat.find(e=>norm(e.name)===n && norm(e.brand)===b && e.pricePerKg>0);
  if(exact) return exact.pricePerKg;
  if(b) return 0; // marca nueva: no inventar precio
  const any=cat.filter(e=>norm(e.name)===n && e.pricePerKg>0).sort((x,y)=>y.ts-x.ts)[0];
  return any?any.pricePerKg:0;
}

/* ============================================================
   LISTA DESPLEGABLE (combobox)
   Inputs con data-combo="ing" | "brand" y data-i="<índice>".
   Se puede elegir de la lista o escribir algo nuevo.
   ============================================================ */
const combo={ el:null, input:null, items:[], active:-1 };

function comboOptions(input){
  const kind=input.dataset.combo, i=+input.dataset.i, q=norm(input.value);
  const cat=buildCatalog();
  if(kind==='ing'){
    return ingredientNames(cat)
      .filter(x=>!q || norm(x.name).includes(q))
      .filter(x=>x.name!==input.value.trim())
      .slice(0,8)
      .map(x=>({value:x.name, hint:[x.entry.brand, x.entry.pricePerKg>0?ARS.format(x.entry.pricePerKg)+'/kg':''].filter(Boolean).join(' · ')}));
  }
  const ingName=draft?.ingredients[i]?.name||'';
  return brandList(cat, ingName)
    .filter(x=>!q || norm(x.name).includes(q))
    .filter(x=>x.name!==input.value.trim())
    .slice(0,8)
    .map(x=>({value:x.name, hint:x.entry?'ya usada con '+ingName:''}));
}

function comboOpen(input){
  combo.input=input; combo.items=comboOptions(input); combo.active=-1;
  if(!combo.items.length){ comboClose(); return; }
  if(!combo.el){ combo.el=document.createElement('div'); combo.el.className='combo-list'; combo.el.setAttribute('role','listbox'); }
  combo.el.innerHTML=combo.items.map((it,k)=>
    `<div class="combo-opt" role="option" data-k="${k}"><span>${esc(it.value)}</span>${it.hint?`<small>${esc(it.hint)}</small>`:''}</div>`).join('');
  const host=input.closest('.combo-host')||input.parentElement;
  if(combo.el.parentElement!==host) host.appendChild(combo.el);
  // que el teclado del celu no tape la lista
  setTimeout(()=>combo.el?.scrollIntoView({block:'nearest',behavior:'smooth'}),250);
}
function comboClose(){ if(combo.el) combo.el.remove(); combo.input=null; combo.items=[]; combo.active=-1; }
function comboHighlight(){ combo.el?.querySelectorAll('.combo-opt').forEach((o,k)=>o.classList.toggle('on',k===combo.active)); }

function comboPick(k){
  const it=combo.items[k], input=combo.input; if(!it||!input) return;
  const i=+input.dataset.i, kind=input.dataset.combo;
  input.value=it.value;
  comboClose();
  if(kind==='ing'){ updIng(i,'name',it.value); fillFromCatalog(i,true); focusRowField(i,'.inum'); }
  else { updIng(i,'brand',it.value); fillFromCatalog(i,false); focusRowField(i,'.inum'); }
}

/* completa marca/precio vacíos (o puestos automáticamente) con lo recordado */
function fillFromCatalog(i, fromName){
  const ing=draft.ingredients[i]; if(!ing) return;
  const cat=buildCatalog();
  if(fromName && !ing.brand){
    const best=ingredientNames(cat).find(x=>norm(x.name)===norm(ing.name));
    if(best && best.entry.brand){ ing.brand=best.entry.brand; setRowValue(i,'.ibrand',ing.brand); }
  }
  if(ing.pricePerKg==='' || ing.pricePerKg==null || ing._autoPrice){
    const p=lookupPrice(cat, ing.name, ing.brand);
    if(p>0){ ing.pricePerKg=p; ing._autoPrice=true; setRowValue(i,'.iprice',p,true); }
  }
}
function rowEl(i){ return document.querySelector(`.ier[data-i="${i}"]`); }
function setRowValue(i,sel,val,flashIt){ const el=rowEl(i)?.querySelector(sel); if(el){ el.value=val; if(flashIt) flash(el); } }
function focusRowField(i,sel){ const el=rowEl(i)?.querySelector(sel); if(el && !el.value){ el.focus(); } }

/* eventos delegados: sirven aunque el editor se vuelva a dibujar */
document.addEventListener('focusin',e=>{ const t=e.target; if(t.matches && t.matches('input[data-combo]')) comboOpen(t); });
document.addEventListener('input',e=>{ const t=e.target; if(t.matches && t.matches('input[data-combo]')) comboOpen(t); });
document.addEventListener('focusout',e=>{
  const t=e.target; if(!(t.matches && t.matches('input[data-combo]'))) return;
  setTimeout(()=>{ if(combo.input===t && document.activeElement!==t) comboClose(); },150);
  // si escribió exactamente un ingrediente conocido, completar precio igual
  const i=+t.dataset.i; if(draft && draft.ingredients[i] && t.value.trim()) fillFromCatalog(i, t.dataset.combo==='ing');
});
document.addEventListener('keydown',e=>{
  if(!combo.input || e.target!==combo.input || !combo.items.length) return;
  if(e.key==='ArrowDown'){ e.preventDefault(); combo.active=(combo.active+1)%combo.items.length; comboHighlight(); }
  else if(e.key==='ArrowUp'){ e.preventDefault(); combo.active=(combo.active-1+combo.items.length)%combo.items.length; comboHighlight(); }
  else if(e.key==='Enter' && combo.active>=0){ e.preventDefault(); comboPick(combo.active); }
  else if(e.key==='Escape'){ comboClose(); }
});
/* pointerdown en vez de click: elige antes de que el input pierda el foco */
document.addEventListener('pointerdown',e=>{
  const o=e.target.closest && e.target.closest('.combo-opt'); if(!o) return;
  e.preventDefault(); comboPick(+o.dataset.k);
});
