/* ============================================================
   CATÁLOGO DE INGREDIENTES Y MARCAS
   Se arma solo a partir de lo que ya cargaste en tus recetas
   (todas las versiones) y, si la hoja lo envía, de su pestaña
   'ingredients'. Para cada ingrediente + marca recuerda el último
   precio por kilo que usaste.
   ============================================================ */
function norm(s){ return (s||'').toString().normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim(); }

function buildCatalog(){
  const map=new Map(); // clave: nombre|marca
  const add=(name,brand,price,ts)=>{
    name=(name||'').trim(); brand=(brand||'').trim();
    if(!name) return;
    const k=norm(name)+'|'+norm(brand);
    const prev=map.get(k);
    if(!prev){ map.set(k,{name,brand,pricePerKg:price>0?price:0,ts,uses:1}); return; }
    prev.uses++;
    if(ts>=prev.ts){ prev.name=name; prev.brand=brand; prev.ts=ts; if(price>0) prev.pricePerKg=price; }
    else if(!prev.pricePerKg && price>0) prev.pricePerKg=price;
  };
  (DB.catalog||[]).forEach(c=>add(c.name,c.brand,Number(c.pricePerKg)||0,0));
  DB.recipes.forEach(r=>(r.versions||[]).forEach(v=>{
    const ts=Number(v.ts)||0;
    (v.ingredients||[]).forEach(i=>add(i.name,i.brand,Number(i.pricePerKg)||0,ts));
  }));
  return [...map.values()];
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
