/* ============================================================
   MODAL / TOAST / utils
   ============================================================ */
function showModal(html){
  const o=document.createElement('div');
  o.className='overlay'; o.id='overlay';
  o.innerHTML=`<div class="modal">${html}</div>`;
  o.addEventListener('click',e=>{ if(e.target===o) closeModal(); });
  document.body.appendChild(o);
}
function closeModal(){ const o=document.getElementById('overlay'); if(o) o.remove(); }

function toast(msg){
  const wrap=document.getElementById('toasts');
  const t=document.createElement('div');
  t.className='toast';
  t.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M20 6 9 17l-5-5"/></svg>${esc(msg)}`;
  wrap.appendChild(t);
  setTimeout(()=>{ t.style.transition='opacity .3s,transform .3s'; t.style.opacity='0'; t.style.transform='translateY(8px)'; setTimeout(()=>t.remove(),300); },1900);
}

function esc(s){ return (s==null?'':String(s)).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
/* texto seguro para usar como argumento dentro de onclick="..." */
function jsArg(s){ return esc(JSON.stringify(String(s==null?'':s))); }
function fmt(n){ if(n==null||!isFinite(n)) return ''; const r=Math.round(n*10)/10; return Number.isInteger(r)?String(r):r.toFixed(1).replace(/\.0$/,''); }

/* ---- tema ---- */
function toggleTheme(){
  const cur=document.documentElement.getAttribute('data-theme');
  const next=cur==='dark'?'light':'dark';
  document.documentElement.setAttribute('data-theme',next);
  localStorage.setItem('gramchef_theme',next);
  setThemeIcon(next);
}
function setThemeIcon(t){
  const b=document.getElementById('themeBtn');
  b.innerHTML = t==='dark'
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>`;
}
