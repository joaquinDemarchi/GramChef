/* ============================================================
   GramChef — escalado de recetas por peso (gramos) + costos
   Persistencia: localStorage  ·  clave: gramchef_data
   Estructura pensada para migrar luego a Google Sheets sin
   tocar la UI (solo reemplazar load()/save()).
   ============================================================ */

const KEY='gramchef_data';
const API_KEY='gramchef_api_url';
const ARS=new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS',maximumFractionDigits:0});

/* ---- API config ---- */
function getApiUrl(){ return localStorage.getItem(API_KEY)||''; }
function setApiUrl(url){ localStorage.setItem(API_KEY,url.trim()); }
function isConnected(){ return !!getApiUrl(); }
