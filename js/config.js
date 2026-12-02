/* ============================================================
   GramChef — escalado de recetas por peso (gramos) + costos
   Persistencia: localStorage (clave gramchef_data) y, si hay
   una URL de Apps Script configurada, Google Sheets.
   ============================================================ */

const KEY='gramchef_data';
const API_KEY='gramchef_api_url';
const PENDING_KEY='gramchef_pending';   // cambios que la hoja todavía no confirmó
const BACKUP_KEY='gramchef_backup';     // copia automática antes de conectar o restaurar
const ARS=new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS',maximumFractionDigits:0});

/* ---- API config ---- */
function getApiUrl(){ return localStorage.getItem(API_KEY)||''; }
function setApiUrl(url){ localStorage.setItem(API_KEY,url.trim()); }
function isConnected(){ return !!getApiUrl(); }
