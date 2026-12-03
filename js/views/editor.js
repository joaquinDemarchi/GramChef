/* ============================================================
   EDITOR
   ============================================================ */
let draft=null; // receta en edición

function newRecipe(){
  draft={ id:null, name:'', tag:'', desc:'', servings:8,
    ingredients:[{name:'',brand:'',grams:'',pricePerKg:''}], notes:'', _tags:[] };
  state.view='edit'; state.recipeId=null;
  window.scrollTo({top:0,behavior:'smooth'}); render();
}

function editRecipe(){
  const r=curRecipe(); const v=r.versions[r.currentVersion];
  draft={ id:r.id, name:r.name, tag:r.tag, desc:r.desc, servings:r.servings,
    ingredients:v.ingredients.map(i=>({name:i.name,brand:i.brand||'',grams:i.grams,pricePerKg:i.pricePerKg||''})),
    notes:v.notes, _tags: r.tag?[r.tag]:[] };
  state.view='edit'; window.scrollTo({top:0,behavior:'smooth'}); render();
}

function duplicateRecipe(){
  const r=curRecipe(); const v=r.versions[r.currentVersion];
  const copy={ id:uid(), name:r.name+' (copia)', tag:r.tag, desc:r.desc, servings:r.servings,
    currentVersion:0, versions:[{label:'v1',ts:Date.now(),
      ingredients:v.ingredients.map(i=>({...i})), notes:v.notes}]};
  DB.recipes.unshift(copy); saveRecipeToSheet(copy);
  state.recipeId=copy.id; go('recipe',copy.id); toast('Receta duplicada');
}

function viewEdit(){
  const isNew=!draft.id;
  const tagPills=(draft._tags||[]).map(t=>
    `<span class="tag-pill">${esc(t)}<button onclick="removeTag(${jsArg(t)})">×</button></span>`).join('');
  const suggs=DB.tags.filter(t=>!(draft._tags||[]).includes(t)).map(t=>
    `<button onclick="addTag(${jsArg(t)})">+ ${esc(t)}</button>`).join('');

  const ingRows=draft.ingredients.map((ing,i)=>`
    <div class="ier" draggable="true" data-i="${i}">
      <span class="drag" title="Arrastrar para reordenar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="18" r="1"/></svg></span>
      <div class="combo-host iname-wrap"><input class="iname" data-combo="ing" data-i="${i}" autocomplete="off" placeholder="Ingrediente" value="${esc(ing.name)}" oninput="updIng(${i},'name',this.value)"></div>
      <div class="combo-host ibrand-wrap"><input class="ibrand" data-combo="brand" data-i="${i}" autocomplete="off" placeholder="Marca (opcional)" value="${esc(ing.brand||'')}" oninput="updIng(${i},'brand',this.value)"></div>
      <div class="ifields">
        <div class="field-wrap"><input class="inum" type="number" inputmode="decimal" step="any" placeholder="0" value="${ing.grams}" oninput="updIng(${i},'grams',this.value)" onfocus="this.select()"><span class="suffix">g</span></div>
        <div class="field-wrap cost"><span class="pre">$</span><input class="iprice" type="number" inputmode="decimal" step="any" placeholder="por kg" value="${ing.pricePerKg}" oninput="updIng(${i},'pricePerKg',this.value)" onfocus="this.select()" title="Precio por kilo (opcional)"><span class="suffix">/kg</span></div>
      </div>
      <button class="rm" onclick="rmIng(${i})" title="Quitar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
    </div>`).join('');

  return `<div class="view">
    <a class="back" onclick="cancelEdit()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>${isNew?'Cancelar':'Volver'}</a>

    <div class="ed-card">
      <div class="ed-ttl">${isNew?'Nueva receta':'Editar receta'}</div>
      <div class="field">
        <label>Nombre</label>
        <input type="text" id="dName" placeholder="Ej: Bizcochuelo clásico" value="${esc(draft.name)}" oninput="draft.name=this.value">
      </div>
      <div class="row2">
        <div class="field">
          <label>Categoría / etiqueta</label>
          <div class="tag-box">
            ${tagPills}
            <input type="text" id="tagInput" placeholder="${(draft._tags||[]).length?'':'Escribí y Enter'}" onkeydown="tagKey(event)">
          </div>
          ${suggs?`<div class="tag-sugg">${suggs}</div>`:''}
        </div>
        <div class="field">
          <label>Porciones que rinde</label>
          <input type="number" step="any" min="0" id="dServ" placeholder="8" value="${draft.servings}" oninput="draft.servings=parseFloat(this.value)||0">
        </div>
      </div>
      <div class="field">
        <label>Descripción <span style="text-transform:none;font-weight:400">(opcional)</span></label>
        <input type="text" placeholder="Una línea sobre la receta" value="${esc(draft.desc)}" oninput="draft.desc=this.value">
      </div>
    </div>

    <div class="ed-card">
      <div class="ing-editor-head"><div class="ttl">Ingredientes</div></div>
      <div class="ed-hint"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>Elegí un ingrediente de la lista o escribí uno nuevo: el precio se completa con el último que usaste. La marca y el precio por kilo son opcionales.</div>
      <div class="ing-rows" id="ingRows">${ingRows}</div>
      <button class="add-ing" onclick="addIng()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>Agregar ingrediente</button>
    </div>

    <div class="ed-card">
      <div class="field" style="margin:0">
        <label>Preparación / notas</label>
        <textarea placeholder="Pasos, temperaturas, tiempos…" oninput="draft.notes=this.value">${esc(draft.notes)}</textarea>
      </div>
    </div>

    <div class="ed-actions">
      <button class="btn primary" onclick="saveRecipe()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/></svg>Guardar receta</button>
      <button class="btn" onclick="cancelEdit()">Cancelar</button>
    </div>
    <footer></footer>
  </div>`;
}

/* edición de ingredientes */
function updIng(i,field,val){
  const ing=draft.ingredients[i];
  if(field==='name'||field==='brand') ing[field]=val;
  else { ing[field]= val===''?'':parseFloat(val); if(field==='pricePerKg') ing._autoPrice=false; }
}
function addIng(){
  draft.ingredients.push({name:'',brand:'',grams:'',pricePerKg:''});
  rerenderEditKeepFocus();
  // foco directo en el nombre del nuevo ingrediente
  const rows=document.querySelectorAll('.ier .iname');
  rows[rows.length-1]?.focus();
}
function rmIng(i){ draft.ingredients.splice(i,1); if(draft.ingredients.length===0) draft.ingredients.push({name:'',brand:'',grams:'',pricePerKg:''}); rerenderEditKeepFocus(); }
function rerenderEditKeepFocus(){ const app=document.getElementById('app'); app.innerHTML=viewEdit(); postRender(); }

/* tags */
function tagKey(e){
  if(e.key==='Enter'){ e.preventDefault(); const v=e.target.value.trim(); if(v) addTag(v); e.target.value=''; }
}
function addTag(t){
  draft._tags=[t]; // una categoría principal por receta (simple)
  if(!DB.tags.includes(t)){ DB.tags.push(t); saveTagsToSheet(); }
  rerenderEditKeepFocus();
}
function removeTag(t){ draft._tags=(draft._tags||[]).filter(x=>x!==t); rerenderEditKeepFocus(); }

/* guardar */
function saveRecipe(){
  draft.name=(draft.name||'').trim();
  if(!draft.name){ toast('Ponele un nombre a la receta'); document.getElementById('dName')?.focus(); return; }
  const ings=draft.ingredients
    .filter(i=>(i.name||'').trim()!=='' )
    .map(i=>{ const o={name:i.name.trim(), grams:parseFloat(i.grams)||0, pricePerKg:parseFloat(i.pricePerKg)||0};
      const b=(i.brand||'').trim(); if(b) o.brand=b; return o; });
  if(ings.length===0){ toast('Agregá al menos un ingrediente'); return; }

  const tag=(draft._tags&&draft._tags[0])||'';
  if(tag && !DB.tags.includes(tag)) DB.tags.push(tag);

  if(!draft.id){
    // nueva
    const r={ id:uid(), name:draft.name, tag, desc:(draft.desc||'').trim(), servings:draft.servings||0,
      currentVersion:0, versions:[{label:'v1',ts:Date.now(),ingredients:ings,notes:(draft.notes||'').trim()}]};
    DB.recipes.unshift(r); ensureCatalog(ings.map(i=>catKey(i.name,i.brand))); saveRecipeToSheet(r); saveTagsToSheet();
    go('recipe',r.id); toast('Receta creada');
  } else {
    // existente → preguntar sobreescribir o nueva versión
    pendingSave={ id:draft.id, tag, ings, name:draft.name, desc:(draft.desc||'').trim(),
      servings:draft.servings||0, notes:(draft.notes||'').trim() };
    openVersionModal();
  }
}

let pendingSave=null;
function openVersionModal(){
  const r=DB.recipes.find(x=>x.id===pendingSave.id);
  showModal(`
    <h3>Guardar cambios</h3>
    <p>Esta receta tiene ${r.versions.length} versión${r.versions.length>1?'es':''}. ¿Cómo querés guardar?</p>
    <div class="acts">
      <button class="btn" onclick="commitSave(false)">Sobreescribir actual</button>
      <button class="btn primary" onclick="commitSave(true)">Guardar como nueva versión</button>
    </div>`);
}
function commitSave(asNew){
  closeModal();
  const r=DB.recipes.find(x=>x.id===pendingSave.id);
  r.name=pendingSave.name; r.tag=pendingSave.tag; r.desc=pendingSave.desc; r.servings=pendingSave.servings;
  const verData={ ingredients:pendingSave.ings, notes:pendingSave.notes };
  if(asNew){
    const label='v'+(r.versions.length+1);
    r.versions.push({label,ts:Date.now(),...verData});
    r.currentVersion=r.versions.length-1;
  } else {
    r.versions[r.currentVersion]={...r.versions[r.currentVersion],...verData,ts:Date.now()};
  }
  ensureCatalog(pendingSave.ings.map(i=>catKey(i.name,i.brand))); saveRecipeToSheet(r); saveTagsToSheet(); pendingSave=null;
  go('recipe',r.id); toast(asNew?'Nueva versión guardada':'Cambios guardados');
}

function cancelEdit(){
  if(draft && draft.id) go('recipe',draft.id);
  else go('home');
}

/* eliminar */
function askDelete(){
  const r=curRecipe();
  showModal(`
    <h3>Eliminar receta</h3>
    <p>Se va a borrar <b>${esc(r.name)}</b> y todas sus versiones. Esta acción no se puede deshacer.</p>
    <div class="acts">
      <button class="btn" onclick="closeModal()">Conservar</button>
      <button class="btn ghost" style="color:var(--warn);border-color:var(--warn)" onclick="doDelete()">Eliminar</button>
    </div>`);
}
function doDelete(){
  closeModal();
  const delId=state.recipeId;
  DB.recipes=DB.recipes.filter(r=>r.id!==delId);
  deleteRecipeFromSheet(delId); go('home'); toast('Receta eliminada');
}
