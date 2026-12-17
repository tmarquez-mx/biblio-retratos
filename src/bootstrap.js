var chromeHandle, menuID, panel, brVersion;

function install() {}
function uninstall() {}

function startup({id, rootURI, version}) {
  brVersion=version;
  const registrar = Components.classes["@mozilla.org/addons/addon-manager-startup;1"]
    .getService(Components.interfaces.amIAddonManagerStartup);
  chromeHandle = registrar.registerChrome(Services.io.newURI(rootURI + "manifest.json"),
    [["content", "biblioretratos", rootURI]]);
  menuID = Zotero.MenuManager.registerMenu({
    pluginID: id, menuID: "biblioretratos-open", target: "main/menubar/tools",
    menus: [{
      menuType: "menuitem",
      icon: "chrome://biblioretratos/content/logo-br.png",
      onShowing(event, ctx) { ctx.menuElem.setAttribute("label", "Biblio-retratos…"); },
      onCommand: openPanel
    }]
  });
}

function openPanel() {
  if (panel && !panel.closed) return panel.focus();
  const win = Zotero.getMainWindow();
  // Available dimensions are already in logical pixels on Retina and Windows.
  const width=Math.min(1160,Math.floor((win.screen.availWidth || 1300)*.95));
  const height=Math.min(760,Math.floor((win.screen.availHeight || 900)*.90));
  panel = win.openDialog("chrome://biblioretratos/content/index.xhtml",
    "biblioretratos", `chrome,centerscreen,resizable,width=${width},height=${height},dialog=no`,
    {readLibrary, save, choosePhoto, personMask, archive, confirmAction, version:brVersion});
}

function confirmAction(message,action) {
  const p=Components.interfaces.nsIPromptService;
  const flags=p.BUTTON_POS_0*p.BUTTON_TITLE_IS_STRING |
    p.BUTTON_POS_1*p.BUTTON_TITLE_IS_STRING | p.BUTTON_POS_1_DEFAULT;
  return Services.prompt.confirmEx(panel,"Biblio-retratos",message,flags,
    action,"Cancelar",null,null,{value:false})===0;
}

async function readLibrary() {
  // Zotero can signal UI readiness before the first library is selected.
  const selected = () => Array.from(Zotero.getActiveZoteroPane()?.getSelectedLibraryIDs() ?? []);
  let ids = selected();
  for (let attempt=0; !ids.length && attempt<20; attempt++) {
    await Zotero.Promise.delay(50);
    ids = selected();
  }
  if (ids.length !== 1) throw Error("Selecciona una sola biblioteca en Zotero.");
  const id = ids[0];
  const library = Zotero.Libraries.get(id);
  await library.waitForDataLoad("item");
  const collections = Zotero.Collections.getByLibrary(id, true).map(c =>
    ({id:c.id, name:c.name, parent:c.parentID}));
  const items = await Zotero.Items.getAll(id, true, false);
  const rows = [];
  for (const item of items) {
    if (!item.isRegularItem() || item.deleted || item.isFeedItem) continue;
    const role = Zotero.CreatorTypes.getPrimaryIDForType(item.itemTypeID);
    const year = item.getField("year");
    const creators=item.getCreators().filter(c=>c.creatorTypeID===role);
    rows.push({
      title:item.getField("title",false,true) || "(Sin título)",
      single:creators.map(c=>!!c.fieldMode),
      automatic:item.getTags().filter(t=>t.type===1).map(t=>t.tag),
      author:creators
        .map(c => [c.lastName,c.firstName].filter(Boolean).join(", ")),
      type:[Zotero.ItemTypes.getLocalizedString(item.itemTypeID)],
      place:[item.getField("place",false,true)],
      published:[Number(year) ? year : ""],
      added:[item.dateAdded ? item.dateAdded.slice(0,4) : ""],
      tag:item.getTags().map(t => t.tag), collections:item.getCollections()
    });
    if (rows.length % 500 === 0) await Zotero.Promise.delay(1);
  }
  return JSON.stringify({id,name:library.name, collections, rows});
}

async function choosePhoto() {
  const {FilePicker} = ChromeUtils.importESModule("chrome://zotero/content/modules/filePicker.mjs");
  const fp = new FilePicker();
  fp.init(panel, "Elegir fotografía", fp.modeOpen);
  fp.appendFilter("Fotografías", "*.png; *.jpg; *.jpeg; *.webp");
  if (await fp.show() !== fp.returnOK) return null;
  const path = fp.file;
  const ext = path.split(".").pop().toLowerCase();
  if (!["png","jpg","jpeg","webp"].includes(ext)) throw Error("Selecciona una imagen PNG, JPG o WebP.");
  if ((await IOUtils.stat(path)).size > 32*1024*1024) throw Error("Elige una imagen de hasta 32 MB.");
  const bytes = await IOUtils.read(path);
  return new panel.Blob([bytes], {type:"image/"+(ext==="jpg"?"jpeg":ext)});
}

function pngName(name) {
  let stem=String(name).trim().replace(/\.png$/i,"").replace(/[<>:"/\\|?*\x00-\x1f]/g,"_");
  stem=Array.from(stem).slice(0,60).join("").replace(/[. ]+$/,"");
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(stem)) stem="_"+stem;
  return (stem || "Biblio-retratos")+".png";
}

async function save(format, content, portrait=false, name="") {
  const {FilePicker} = ChromeUtils.importESModule("chrome://zotero/content/modules/filePicker.mjs");
  const fp = new FilePicker();
  fp.init(panel, "Guardar Biblio-retratos", fp.modeSave);
  const stem=portrait ? "BR-Retrato" : ["png","svg","pdf"].includes(format) ? "BR-Grafica" : "Biblio-retratos";
  fp.defaultString = name && format==="png" ? pngName(name) : stem+"."+format;
  fp.defaultExtension = format;
  fp.appendFilter(format.toUpperCase(), "*." + format);
  if (await fp.show() === fp.returnCancel) return false;
  const bytes = ["gif","pdf"].includes(format) ? new Uint8Array(content) : format === "png" ? Uint8Array.from(atob(content), c => c.charCodeAt(0))
    : new TextEncoder().encode(content);
  await IOUtils.write(fp.file, bytes);
  return true;
}

function onMainWindowUnload() {
  if (panel?.closed) panel=null;
}

function shutdown(data, reason) {
  if (reason === APP_SHUTDOWN) return;
  if (panel && !panel.closed) panel.close();
  if (menuID) Zotero.MenuManager.unregisterMenu(menuID);
  chromeHandle?.destruct();
}

// Each explicit save creates a private, independent record in this Zotero profile.
async function archive(action,id="",content="") {
  const dir=PathUtils.join(PathUtils.profileDir,"biblio-retratos");
  await IOUtils.makeDirectory(dir,{permissions:0o700});
  const shows=PathUtils.join(dir,"exposiciones.json");
  if(action==="shows")return await IOUtils.exists(shows)?IOUtils.readUTF8(shows):"[]";
  if(action==="saveShows")return IOUtils.writeUTF8(shows,content,{tmpPath:shows+".tmp"});
  const valid=/^[0-9]{13}-[a-f0-9-]{36}\.json$/;
  if(action==="list") return JSON.stringify((await IOUtils.getChildren(dir))
    .map(path=>PathUtils.filename(path)).filter(name=>valid.test(name)).sort().reverse());
  if(action==="create") id=Date.now()+"-"+crypto.randomUUID()+".json";
  if(!valid.test(id)) throw Error("Identificador de galería no válido");
  const file=PathUtils.join(dir,id);
  if(action==="read") return IOUtils.readUTF8(file);
  if(action==="delete") return IOUtils.remove(file);
  if(action==="create" || action==="rename") {
    await IOUtils.writeUTF8(file,content,{tmpPath:file+".tmp",mode:action==="create"?"create":"overwrite"});
    return id;
  }
  throw Error("Acción desconocida");
}

async function personMask(rgba) {
  const base="chrome://biblioretratos/content/";
  const bytes=await new Promise((resolve,reject)=>{
    const req=new XMLHttpRequest();
    req.open("GET",base+"model/selfie.tflite");
    req.responseType="arraybuffer";
    req.onload=()=>resolve(req.response);
    req.onerror=()=>reject(Error("No se encontró el modelo local."));
    req.send();
  });
  const worker=new ChromeWorker(base+"segment.js");
  let timeout;
  try {
    return await new Promise((resolve,reject)=>{
      timeout=setTimeout(()=>reject(Error("Se agotó el tiempo de recorte.")),20000);
      worker.onmessage=e=>resolve(e.data);
      worker.onerror=e=>reject(Error(e.message||"No se pudo calcular el recorte."));
      worker.postMessage({bytes,rgba:new Uint8Array(rgba)},[bytes]);
    });
  } finally {
    clearTimeout(timeout);
    worker.terminate();
  }
}
