/* ============================================================
   HOME
   ============================================================ */
const ACCENTS={'masas':'#A8542B','cremas':'#6E7B5B','sin gluten':'#C2632D','navidad':'#8B3F1D'};
function accentFor(tag){ return ACCENTS[tag]|| '#A8542B'; }

function recipeCost(r){
  const v=r.versions[r.currentVersion];
  let total=0,any=false;
  v.ingredients.forEach(i=>{ if(i.pricePerKg>0){any=true; total+=i.grams/1000*i.pricePerKg;} });
  return any?total:null;
}

function viewHome(){
  const q=state.search.toLowerCase();
  let list=DB.recipes.filter(r=>{
    const okTag = state.filter==='todas' || r.tag===state.filter;
    const okQ = !q || r.name.toLowerCase().includes(q) || (r.tag||'').includes(q) ||
                r.versions[r.currentVersion].ingredients.some(i=>i.name.toLowerCase().includes(q)||(i.brand||'').toLowerCase().includes(q));
    return okTag && okQ;
  });

  const chips=['todas',...DB.tags].map(t=>
    `<button class="chip ${state.filter===t?'on':''}" onclick="setFilter(${jsArg(t)})">${esc(t)}</button>`).join('');

  let cards;
  if(list.length===0){
    cards=`<div class="empty">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 11h18M5 11a7 7 0 0 1 14 0M5 11v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>
      <h3>Todavía no hay nada en el horno</h3>
      <p>${DB.recipes.length===0?'Creá tu primera receta para empezar a escalar por gramos.':'Ninguna receta coincide con tu búsqueda.'}</p>
    </div>`;
  } else {
    cards=`<div class="grid">`+list.map(r=>{
      const v=r.versions[r.currentVersion];
      const cost=recipeCost(r);
      const acc=accentFor(r.tag);
      return `<div class="rc" style="--accent:${acc}" onclick="go('recipe','${r.id}')">
        ${r.versions.length>1?`<span class="ver-badge">${r.versions.length} versiones</span>`:''}
        <span class="tag">${esc(r.tag||'sin categoría')}</span>
        <h3>${esc(r.name)}</h3>
        <div class="meta">
          <span class="ing-count">${v.ingredients.length} ingredientes</span>
          ${cost!=null?`<span class="cost">${ARS.format(cost)}</span>`:''}
        </div>
      </div>`;
    }).join('')+`</div>`;
  }

  return `<div class="view">
    <div class="hero">
      <h1>Una receta. <em>Cualquier</em> cantidad.</h1>
      <p>Fijá el ingrediente que tenés y GramChef recalcula el resto al instante, manteniendo la proporción exacta.</p>
    </div>
    <div class="toolbar">
      <div class="search">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
        <input id="searchInput" placeholder="Buscar recetas o ingredientes…" value="${esc(state.search)}" oninput="onSearch(this.value)">
      </div>
    </div>
    <div class="chips">${chips}</div>
    ${cards}
    <button class="fab" onclick="newRecipe()">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
      Nueva receta
    </button>
    <footer>GramChef · ${isConnected()?'sincronizado con Google Sheets':'los datos viven en este navegador'}</footer>
  </div>`;
}

function setFilter(t){ state.filter=t; render(); }
function onSearch(v){ state.search=v; const list=document.querySelector('.grid')?document.querySelector('.grid').parentElement:null;
  // re-render only the cards area to preserve focus
  const app=document.getElementById('app'); const focusVal=v;
  app.innerHTML=viewHome(); postRender();
  const inp=document.getElementById('searchInput'); if(inp){inp.focus();inp.setSelectionRange(focusVal.length,focusVal.length);}
}
