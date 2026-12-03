/* ============================================================
   RECIPE DETAIL  +  escalado
   ============================================================ */
function curRecipe(){ return DB.recipes.find(r=>r.id===state.recipeId); }

function viewRecipe(){
  const r=curRecipe();
  if(!r) return `<div class="view"><p>Receta no encontrada.</p></div>`;
  const v=r.versions[r.currentVersion];
  const acc=accentFor(r.tag);

  const verOpts=r.versions.map((ver,i)=>
    `<option value="${i}" ${i===r.currentVersion?'selected':''}>${ver.label} · ${new Date(ver.ts).toLocaleDateString('es-AR')}</option>`).join('');

  // factor de escala
  const factor=currentFactor(r);
  const locked=state.anchorIdx!=null;
  const hasCost=v.ingredients.some(i=>i.pricePerKg>0);

  const rows=v.ingredients.map((ing,idx)=>{
    const g=ing.grams*factor;
    const anchored=state.anchorIdx===idx;
    const lineCost=ing.pricePerKg>0 ? g/1000*ing.pricePerKg : null;
    return `<tr class="${anchored?'anchored':''}">
      <td>
        <div class="ing-name">${esc(ing.name)}</div>
        ${ing.brand?`<div class="ing-brand">${esc(ing.brand)}</div>`:''}
        <div class="ing-orig">base ${fmt(ing.grams)} g</div>
      </td>
      <td class="num">
        <span class="wcell">
          <input class="winput" type="number" inputmode="decimal" step="any" value="${fmt(g)}" data-idx="${idx}" ${state.anchorIdx!=null&&!anchored?'readonly tabindex="-1"':''}
                 onfocus="this.select()" oninput="onWeightInput(${idx}, this.value)">
          <span class="unit">g</span>
        </span>
      </td>
      ${hasCost?`<td class="cost">${lineCost!=null?ARS.format(lineCost):'—'}</td>`:''}
      <td style="width:40px">
        <button class="anchor-btn ${anchored?'on':''}" title="${anchored?'Ingrediente fijado':'Fijar este ingrediente'}" onclick="toggleAnchor(${idx})">
          <svg viewBox="0 0 24 24" fill="${anchored?'currentColor':'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="3"/><path d="M12 22V8M5 12H2a10 10 0 0 0 20 0h-3"/></svg>
        </button>
      </td>
    </tr>`;
  }).join('');

  // totals
  let total=0; v.ingredients.forEach(i=>{ if(i.pricePerKg>0) total+=i.grams*factor/1000*i.pricePerKg; });
  const servingsNow = r.servings ? r.servings*factor : null;

  const totalGrams = v.ingredients.reduce((s,i)=>s+i.grams*factor, 0);

  const costFoot = hasCost ? `
    <tfoot>
      <tr>
        <td class="lbl">Peso total mezcla</td>
        <td class="num"><span class="tot-g" style="font-family:'JetBrains Mono',monospace;font-weight:700;font-size:1.1rem;color:var(--crust)">${fmt(totalGrams)} g</span></td>
        <td></td><td></td>
      </tr>
      <tr>
        <td class="lbl">Costo total</td><td></td>
        <td class="tot">${ARS.format(total)}</td><td></td>
      </tr>
    </tfoot>` :
    `<tfoot>
      <tr>
        <td class="lbl">Peso total mezcla</td>
        <td class="num"><span class="tot-g" style="font-family:'JetBrains Mono',monospace;font-weight:700;font-size:1.1rem;color:var(--crust)">${fmt(totalGrams)} g</span></td>
        <td></td>
      </tr>
    </tfoot>`;

  const perServ = (hasCost && servingsNow)
    ? `<div class="per-serv">Peso mezcla por porción · <b style="color:var(--crust)">${fmt(totalGrams/servingsNow)} g</b> &nbsp;·&nbsp; Costo por porción · <b>${ARS.format(total/servingsNow)}</b> (${fmt(servingsNow)} porciones)</div>`
    : (servingsNow
        ? `<div class="per-serv">Peso mezcla por porción · <b style="color:var(--crust)">${fmt(totalGrams/servingsNow)} g</b> (${fmt(servingsNow)} porciones)</div>`
        : '');

  return `<div class="view">
    <a class="back" onclick="go('home')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>Todas las recetas</a>

    <div class="rhead">
      <div>
        <span class="tag" style="color:${acc}">${esc(r.tag||'sin categoría')}</span>
        <h2>${esc(r.name)}</h2>
        ${r.desc?`<p class="desc">${esc(r.desc)}</p>`:''}
      </div>
      <div class="rh-actions">
        <button class="btn" onclick="editRecipe()" title="Editar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 4H4v16h16v-7M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z"/></svg><span class="lbl">Editar</span></button>
        <button class="btn" onclick="duplicateRecipe()" title="Duplicar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg><span class="lbl">Duplicar</span></button>
        <button class="btn ghost" onclick="askDelete()" title="Eliminar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg><span class="lbl">Eliminar</span></button>
      </div>
    </div>

    ${r.versions.length>1?`<div class="ver-row">
      <label>Versión</label>
      <select class="ver" onchange="switchVersion(this.value)">${verOpts}</select>
    </div>`:''}

    <div class="scale-panel">
      <div class="sp-head">
        <div>
          <div class="ttl">Escalar receta</div>
          <div class="sub">${scaleSubtitle(v)}</div>
        </div>
        <div class="sp-controls">
          <div class="mini-field">
            <span>Multiplicador</span>
            <input type="number" inputmode="decimal" step="any" min="0" value="${fmt(factor)}" id="multInput" ${locked?'readonly tabindex="-1"':''} onfocus="this.select()" oninput="onMultInput(this.value)">
          </div>
          ${r.servings?`<div class="mini-field">
            <span>Porciones</span>
            <input type="number" inputmode="decimal" step="any" min="0" value="${fmt(servingsNow)}" id="servInput" ${locked?'readonly tabindex="-1"':''} onfocus="this.select()" oninput="onServInput(this.value)">
          </div>`:''}
          <button class="reset-btn" onclick="resetScale()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5"/></svg>Original</button>
        </div>
      </div>
      <table>
        <thead><tr>
          <th>Ingrediente</th>
          <th class="num">Cantidad</th>
          ${hasCost?'<th class="num">Costo</th>':''}
          <th></th>
        </tr></thead>
        <tbody>${rows}</tbody>
        ${costFoot}
      </table>
      ${perServ}
    </div>

    ${v.notes?`<div class="notes-card">
      <h4><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>Preparación</h4>
      <div class="body">${esc(v.notes)}</div>
    </div>`:''}
    <footer>Consejo: tocá el ⚓ junto a un ingrediente y escribí cuánto tenés disponible.</footer>
  </div>`;
}

/* factor actual según anclaje / multiplicador / porciones */
function currentFactor(r){
  return state.mult || 1;
}

/* ⚓ fija un ingrediente: su cantidad pasa a ser la única que define la escala
   (el resto de los pesos, el multiplicador y las porciones quedan en solo lectura) */
function toggleAnchor(idx){
  state.anchorIdx = (state.anchorIdx===idx)?null:idx;
  render();
  if(state.anchorIdx!=null){
    const inp=document.querySelector(`.winput[data-idx="${idx}"]`);
    if(inp){ inp.focus(); inp.select(); }
  }
}

function scaleSubtitle(v){
  return state.anchorIdx!=null
    ? `Fijado en <b>${esc(v.ingredients[state.anchorIdx].name)}</b> · escribí cuánto tenés (tocá ⚓ de nuevo para soltar)`
    : 'Editá cualquier peso, usá el multiplicador o tocá ⚓ para fijar un ingrediente';
}

function onWeightInput(idx, val){
  const r=curRecipe(); const v=r.versions[r.currentVersion];
  const base=v.ingredients[idx].grams;
  const target=parseFloat(val);
  if(!isFinite(target)||base<=0){ return; }
  if(state.anchorIdx!=null && state.anchorIdx!==idx) return;
  state.mult=target/base;
  syncScaleUI(idx);
}

function onMultInput(val){
  const m=parseFloat(val);
  if(!isFinite(m)||state.anchorIdx!=null) return;
  state.mult=m;
  syncScaleUI(null);
}

function onServInput(val){
  const r=curRecipe(); const s=parseFloat(val);
  if(!isFinite(s)||!r.servings||state.anchorIdx!=null){ return; }
  state.servingsTarget=s;
  state.mult=s/r.servings;
  syncScaleUI(null);
}

/* actualiza los números sin perder foco del input que se está editando */
function syncScaleUI(editingIdx){
  const r=curRecipe(); const v=r.versions[r.currentVersion];
  const factor=state.mult||1;
  let total=0;
  document.querySelectorAll('.winput').forEach(inp=>{
    const i=+inp.dataset.idx;
    const g=v.ingredients[i].grams*factor;
    if(i!==editingIdx){ inp.value=fmt(g); flash(inp); }
  });
  // costos por línea
  const costCells=document.querySelectorAll('td.cost');
  let ci=0;
  v.ingredients.forEach(ing=>{
    if(ing.pricePerKg>0){
      const g=ing.grams*factor; const c=g/1000*ing.pricePerKg;
      if(costCells[ci]){ costCells[ci].textContent=ARS.format(c); }
      total+=c; ci++;
    } else if(costCells[ci]) { /* placeholder */ }
  });
  // peso total mezcla
  const totG=document.querySelector('.tot-g');
  if(totG){ const tg=v.ingredients.reduce((s,i)=>s+i.grams*factor,0); totG.textContent=fmt(tg)+' g'; flash(totG); }
  // costo total
  const totCell=document.querySelector('tfoot .tot');
  if(totCell){ totCell.textContent=ARS.format(total); flash(totCell); }
  // multiplicador
  const mi=document.getElementById('multInput'); if(mi && document.activeElement!==mi) mi.value=fmt(factor);
  // porciones
  const si=document.getElementById('servInput');
  if(si && document.activeElement!==si && r.servings){ si.value=fmt(r.servings*factor); }
  // por porción — actualiza todos los <b> del bloque .per-serv
  const psAll=document.querySelectorAll('.per-serv b');
  if(psAll.length && r.servings){
    const sv=r.servings*factor;
    const tg=v.ingredients.reduce((s,i)=>s+i.grams*factor,0);
    if(psAll[0]) psAll[0].textContent=fmt(tg/sv)+' g';
    if(psAll[1]) psAll[1].textContent=ARS.format(total/sv);
  }
  // resaltar fila anclada
  document.querySelectorAll('tbody tr').forEach((tr,i)=>tr.classList.toggle('anchored',state.anchorIdx===i));
  // subtítulo
  const sub=document.querySelector('.sp-head .sub');
  if(sub){ sub.innerHTML = scaleSubtitle(v); }
}

function flash(el){ el.classList.remove('num-flash'); void el.offsetWidth; el.classList.add('num-flash'); }

function resetScale(){ state.mult=1; state.anchorIdx=null; state.servingsTarget=null; render(); }

function switchVersion(i){ const r=curRecipe(); r.currentVersion=+i; saveRecipeToSheet(r); resetScale(); }
