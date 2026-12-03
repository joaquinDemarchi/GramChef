/* ---- estado de navegación ---- */
let state={ view:'home', filter:'todas', search:'', recipeId:null, anchorIdx:null, mult:1, servingsTarget:null };

/* ============================================================
   ROUTING
   ============================================================ */
function go(view, recipeId){
  state.view=view;
  if(recipeId!==undefined) state.recipeId=recipeId;
  if(view==='recipe'){ state.anchorIdx=null; state.mult=1; state.servingsTarget=null; }
  window.scrollTo({top:0,behavior:'smooth'});
  render();
}

function render(){
  const app=document.getElementById('app');
  if(state.view==='loading') app.innerHTML=viewLoading();
  else if(state.view==='config') app.innerHTML=viewConfig();
  else if(state.view==='home') app.innerHTML=viewHome();
  else if(state.view==='recipe') app.innerHTML=viewRecipe();
  else if(state.view==='edit') app.innerHTML=viewEdit();
  else if(state.view==='ingredients') app.innerHTML=viewIngredients();
  postRender();
}

/* ---- drag & drop reordenar ingredientes ---- */
function postRender(){
  if(state.view==='edit'){
    let dragI=null;
    document.querySelectorAll('.ier').forEach(row=>{
      row.addEventListener('dragstart',e=>{ dragI=+row.dataset.i; row.classList.add('dragging'); });
      row.addEventListener('dragend',()=>{ row.classList.remove('dragging'); document.querySelectorAll('.ier').forEach(r=>r.classList.remove('dragover')); });
      row.addEventListener('dragover',e=>{ e.preventDefault(); row.classList.add('dragover'); });
      row.addEventListener('dragleave',()=>row.classList.remove('dragover'));
      row.addEventListener('drop',e=>{
        e.preventDefault();
        const dropI=+row.dataset.i;
        if(dragI===null||dragI===dropI) return;
        const [moved]=draft.ingredients.splice(dragI,1);
        draft.ingredients.splice(dropI,0,moved);
        rerenderEditKeepFocus();
      });
    });
  }
}
