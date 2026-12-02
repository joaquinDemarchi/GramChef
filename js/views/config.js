function viewLoading(){
  return '<div class="view"><div class="loading-screen"><div class="spinner"></div><p>Cargando recetas desde Google Sheets\u2026</p></div></div>';
}

function viewConfig(){
  const current=getApiUrl();
  return '<div class="view">'+
    '<div class="config-card">'+
    '<h2>Conectar a Google Sheets</h2>'+
    '<p class="sub">Para guardar en la nube y compartir con tu familia, conect\u00e1 GramChef a tu Google Sheet.</p>'+
    '<div class="steps">'+
    '<b>1.</b> Abr\u00ed tu Google Sheet de GramChef<br>'+
    '<b>2.</b> Extensiones \u2192 Apps Script<br>'+
    '<b>3.</b> Peg\u00e1 el c\u00f3digo del script y guard\u00e1<br>'+
    '<b>4.</b> Implementar \u2192 Nueva implementaci\u00f3n \u2192 App web<br>'+
    '<b>5.</b> Ejecutar como: Yo \u00b7 Acceso: Cualquier persona<br>'+
    '<b>6.</b> Copi\u00e1 la URL y pegala ac\u00e1 abajo<br>'+
    '</div>'+
    '<div class="field">'+
    '<label>URL del Apps Script</label>'+
    '<input id="apiUrlInput" type="text" placeholder="https://script.google.com/macros/s/..." value="'+esc(current)+'">'+
    '</div>'+
    '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">'+
    '<button class="btn primary" onclick="connectApi()">Conectar y sincronizar</button>'+
    '<button class="btn" onclick="skipConfig()">Usar sin conexi\u00f3n</button>'+
    '</div>'+
    '</div></div>';
}

async function connectApi(){
  const url=document.getElementById("apiUrlInput").value.trim();
  if(!url){toast("Peg\u00e1 la URL del Apps Script");return;}
  setApiUrl(url);
  state.view="loading"; render();
  try{
    const remote=await loadRemote();
    if(remote && remote.recipes.length>0){
      DB=remote; saveLocal();
      toast("Conectado \u2014 "+DB.recipes.length+" receta(s) cargadas");
    } else {
      const local=loadLocal();
      if(local.recipes.length>0){
        DB=local;
        await saveRemote("saveAll",{data:DB});
        toast("Datos locales migrados a la Sheet");
      } else {
        DB={recipes:[],tags:["masas","cremas","sin gluten","navidad"]};
        saveLocal();
        toast("Conectado \u2014 cre\u00e1 tu primera receta");
      }
    }
  }catch(e){
    toast("Error: "+e.message);
    setApiUrl("");
  }
  state.view="home"; render();
}

function skipConfig(){ DB=loadLocal(); state.view="home"; render(); }
