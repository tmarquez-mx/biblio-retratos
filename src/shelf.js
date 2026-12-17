let projectParent=null,savingWork=false;
function resetPaper(){
  $("paperShape").value="4:5";$("artBg").value="auto";$("artTint").value="#4F9CA3";
  $("part").value="all";$("artFormat").value="png";$("artSize").value="1";
}
function projectPhoto(){
  const src=originalPhoto;
  const scale=Math.min(1,2600/Math.max(src.width,src.height));
  const canvas=surface(Math.max(1,Math.round(src.width*scale)),Math.max(1,Math.round(src.height*scale)));
  canvas.getContext("2d").drawImage(src,0,0,canvas.width,canvas.height);
  const png=canvas.toDataURL("image/png");
  canvas.width=0;
  if(!png.startsWith("data:image/png;base64,"))throw Error("No se pudo conservar la fotografía.");
  return png;
}
let chosenWorks=new Map(),listing=0,workIds=[],viewGeneration=0;
const marked=new Set();
let returnTo=null;
function saveBox(open){
  $("withPhoto").checked=false;
  $("projectHelp").hidden=$("projectLabel").hidden=$("keepPortrait").disabled;
  $("saveBox").hidden=!open;
  $("saveDialog").textContent=open?"Cerrar formulario":"+ Guardar composición";
  $("saveDialog").setAttribute("aria-expanded",String(open));
  if(open)$("workName").focus();
}
function showWall(){
  $("shows").hidden=true;
  $("showsBtn").setAttribute("aria-pressed","false");
  demoRoom(false);
  viewGeneration++;
  $("wall").hidden=false;
  $("viewer").hidden=true;
  $("saveDialog").hidden=false;
  $("pair").replaceChildren();
  $("pairStats").replaceChildren();
  chosenWorks.clear();
  updateMarks();
}
function updateMarks(){
  $("compareWorks").disabled=marked.size!==2;
  $("selectionInfo").textContent=marked.size ? marked.size+" de 2 seleccionadas" : "Marca dos obras para comparar";
  for(const box of $("savedList").querySelectorAll("input")){
    box.checked=marked.has(box.value);
    box.disabled=!box.checked && marked.size===2;
  }
}
async function displayWorks(ids,from){
  if(!ids.length)return;
  const ticket=++viewGeneration;
  const works=await Promise.all(ids.map(getWork));
  if(ticket!==viewGeneration)return;
  if(from)returnTo=from;
  chosenWorks=new Map(ids.map((id,i)=>[id,works[i]]));
  saveBox(false);
  shelfMessage("");
  $("wall").hidden=true;
  $("viewer").hidden=false;
  $("saveDialog").hidden=true;
  showPair();
  $("backWall").focus({preventScroll:true});
  $("shelf").scrollIntoView({block:"start"});
}
function moveWork(direction){
  const index=workIds.indexOf(chosenWorks.keys().next().value);
  const id=workIds[index+direction];
  if(chosenWorks.size===1 && id)safeShelf(()=>displayWorks([id]));
}

function availability(){
  $("keepPlot").disabled=savingWork || !activeGroup || !activeGroup.values[activeKey].length;
  $("keepPortrait").disabled=$("keepPlot").disabled || !photo || $("studio").hidden ||
    ($("technique").value==="fracture" && groups.length<2) ||
    ($("technique").value==="mosaic" && !activeGroup?.titles.length);
}
function shelfMessage(text){$("shelfStatus").textContent=text;}
async function safeShelf(fn){
  try{await fn();}catch(e){shelfMessage("No se pudo completar la operación. "+e.message);}
}
async function getWork(id){
  const work=JSON.parse(await bridge.archive("read",id));
  if(typeof work?.name!=="string" || !work.png?.startsWith("data:image/png;base64,") ||
    !work.settings?.values || !Array.isArray(work.snapshot?.rows) || !Object.hasOwn(fields,work.snapshot.key))
    throw Error("La obra está incompleta o su formato no es compatible.");
  return work;
}
async function keep(portrait){
  const name=$("workName").value.trim();
  if(!name){shelfMessage("Escribe un nombre para la composición.");$("workName").focus();return;}
  if(savingWork)return;
  if(portrait && !bgValue("art"))throw Error("Revisa el color de fondo en Lienzo y fondo.");
  if(portrait)paintStudio();
  availability();
  if($(portrait?"keepPortrait":"keepPlot").disabled)return;
  const date=new Date().toISOString();
  const record={name,date,portrait,settings:settings(),card:fullCard(date,portrait),
    reflection:$("reflection").value,snapshot:snapshot(),
    png:$(portrait?"portrait":"plot").toDataURL("image/png")};
  if(portrait && $("withPhoto").checked){
    record.source=projectPhoto();
    record.previous=projectParent;
  }
  if(!record.png.startsWith("data:image/png;base64,"))throw Error("No se pudo generar la imagen.");
  const generation=photoGeneration;
  const ticket=viewGeneration;
  savingWork=true;availability();
  try{
    const id=await bridge.archive("create","",JSON.stringify(record));
    if(record.source && generation===photoGeneration)projectParent=id;
    if(ticket===viewGeneration && !$("shelf").hidden){
      showWall();saveBox(false);
      $("workName").value="";
      shelfMessage(record.source?"Proyecto editable guardado en este perfil.":"Composición guardada en este perfil.");
    }
    if(!$("shelf").hidden)await listWorks();
  }finally{savingWork=false;availability();}
}
async function reapply(work,id,edit=false){
  const state=work.settings;
  if(!["types","collections","aliases","excluded"].every(key=>Array.isArray(state[key])) ||
    !layouts[state.layout] || !Object.hasOwn(fields,state.values.field))
    throw Error("Revisa la ficha de la obra. No se pudieron recuperar sus ajustes.");
  if(state.library!==data.id)throw Error("Selecciona la biblioteca original y actualiza la consulta.");
  for(const key of ["types","collections"]){
    const available=new Set([...$(key).querySelectorAll("input")].map(b=>b.value));
    if(state[key].some(id=>!available.has(id)))throw Error("Ya no está disponible un filtro de la consulta guardada.");
  }
  if((photo || $("reflection").value.trim()) &&
      !bridge.confirmAction("¿Reemplazar la consulta, la foto en memoria y la reflexión actuales? Las composiciones guardadas se conservarán.","Reemplazar"))return;
  let image;
  if(edit){
    if(!work.source?.startsWith("data:image/png;base64,"))throw Error("Foto de proyecto no válida.");
    const ticket=viewGeneration;
    image=new Image();image.src=work.source;await image.decode();
    if(ticket!==viewGeneration || $("shelf").hidden)return;
  }
  clearPhoto();
  resetPaper();
  setLayers();
  for(const key of ["types","collections"])
    for(const box of $(key).querySelectorAll("input"))box.checked=state[key].includes(box.value);
  $("search").value="";search();
  resetAuthors();
  for(const name of state.excluded)excludedAuthors.add(name);
  aliases=structuredClone(state.aliases);renderRules();
  for(const id of settingsIds){
    if(state.values[id]===undefined)continue;
    if($(id).type==="checkbox")$(id).checked=state.values[id];
    else $(id).value=state.values[id];
  }
  if(inkTechnique() && state.values.textZoom===undefined){
    $("textZoom").value=$("zoom").value;
    $("textOpacity").value=$("opacity").value;
  }
  layout=state.layout;
  $("reflection").value=work.reflection;
  query();
  const idx=groups.findIndex(g=>g.label===state.period);
  if(idx>=0)$("period").selectedIndex=idx;
  render();
  $("composer").open=work.portrait;
  if(edit){
    projectParent=id;
    originalPhoto=image;
    startEdits();
    await applyBackground();
    if(originalPhoto!==image)return;
  }
  toggleView("shelf",false);$("resultsBtn").focus();
  $("status").textContent=((!groups.length?"La consulta ya no tiene resultados. Revisa los filtros. ":idx<0?"El periodo ya no existe. Se muestra el primero disponible. ":"Consulta recalculada con los registros actuales. ")+(work.portrait && !edit?"Elige de nuevo la foto para editar.":""));
  if(edit && !$("results").hidden)$("composer").scrollIntoView({block:"start"});
}
async function downloadWork(work){
  const prefix="data:image/png;base64,";
  if(!work.png?.startsWith(prefix))throw Error("Imagen no válida.");
  const saved=await bridge.save("png",work.png.slice(prefix.length),work.portrait,work.name);
  shelfMessage(saved ? "Se guardó una copia de «"+work.name+"» en PNG." : "Descarga cancelada.");
}
function showPair(){
  const single=chosenWorks.size===1;
  const index=workIds.indexOf(chosenWorks.keys().next().value);
  $("position").textContent=single?(index+1)+" / "+workIds.length:"Comparación";
  $("prevWork").hidden=$("nextWork").hidden=!single;
  $("prevWork").disabled=index<=0;
  $("nextWork").disabled=index>=workIds.length-1;
  $("pair").classList.toggle("single",single);
  $("pair").replaceChildren();$("pairStats").replaceChildren();
  for(const [id,work] of chosenWorks){
    const article=node("article"),image=node("img"),details=node("details");
    image.alt=work.name;
    image.src=work.png;
    details.append(node("summary","Ficha guardada"),node("pre",work.card));
    const caption=node("div");
    caption.append(node("h3",work.name),node("p",work.snapshot.label),details,
      ...(work.source?[action("Editar proyecto",()=>safeShelf(()=>reapply(work,id,true)))]:[]),
      ...(single && work.previous && workIds.includes(work.previous)?[action("Versión anterior",()=>safeShelf(()=>displayWorks([work.previous])))]:[]),
      action("Recuperar consulta",()=>safeShelf(()=>reapply(work,id))),
      action("Bajar PNG",()=>safeShelf(()=>downloadWork(work))),
      action("Ficha TXT",()=>safeShelf(()=>bridge.save("txt",work.card))),
      action("Renombrar",()=>safeShelf(async()=>{
        const name=window.prompt("Nuevo nombre",work.name)?.trim();
        if(!name)return;
        const updated={...work,name};
        await bridge.archive("rename",id,JSON.stringify(updated));
        chosenWorks.set(id,updated);await listWorks();
      })),
      action("Eliminar",()=>safeShelf(async()=>{
        if(!bridge.confirmAction("¿Eliminar de este perfil la composición «"+work.name+"» y su ficha?","Eliminar obra"))return;
        await bridge.archive("delete",id);marked.delete(id);showWall();await listWorks();
      })));
    article.append(image,caption);
    $("pair").append(article);
  }
  if(chosenWorks.size!==2)return;
  const [a,b]=[...chosenWorks.values()].map(w=>w.snapshot);
  if(a.key!==b.key){$("pairStats").textContent="Los campos son distintos. Puedes comparar las imágenes y sus fichas.";return;}
  const table=node("table"),head=node("tr");
  for(const text of [fields[a.key],"Izquierda","Derecha","Cambio (puntos porcentuales)"])head.append(node("th",text));
  table.append(head);
  for(const [term,x,y,d] of compareCounts(a,b).slice(0,30)){
    const row=node("tr");
    for(const val of [term,x,y,d.toFixed(2)])row.append(node("td",val));
    table.append(row);
  }
  $("pairStats").append(node("p","Hasta 30 cambios, ordenados por magnitud."),table);
}
async function listWorks(){
  const generation=++listing;
  const ids=JSON.parse(await bridge.archive("list"));
  if(generation!==listing)return;
  workIds=ids;workTiles.clear();
  const unreadable=new Set();
  for(const id of marked)if(!ids.includes(id))marked.delete(id);
  $("workCount").textContent=String(ids.length).padStart(2,"0");
  $("savedList").replaceChildren();
  $("galleryTools").hidden=!ids.length;
  if(!ids.length){
    const empty=node("div");
    empty.append(node("h3","Tu primera obra"),node("p","Crea un retrato o elige una gráfica en Visualización. Después pulsa + Guardar composición para conservarla aquí."),
      action("Ir a Visualización",()=>toggleView("shelf",false)));
    $("savedList").append(empty);
  }
  if(!$("viewer").hidden)showPair();
  updateMarks();
  for(const [i,id] of ids.entries()){
    try{
      const work=chosenWorks.get(id)||await getWork(id);
      if(generation!==listing)return;
      const thumb=await thumbnail(work);
      if(generation!==listing)return;
      workTiles.set(id,{name:work.name,thumb});
      addEntry(id,work.name,work.date,work.snapshot.key,work.settings.period,thumb,workTiles.size,!!work.source);
    }catch{
      if(generation!==listing)return;
      unreadable.add(id);
      $("savedList").append(node("p","No se pudo abrir la obra "+(i+1)+". Las demás siguen disponibles."));
    }
  }
  if(unreadable.size){
    workIds=ids.filter(id=>!unreadable.has(id));
    for(const id of unreadable)marked.delete(id);
    $("workCount").textContent=String(workIds.length).padStart(2,"0");
    $("galleryTools").hidden=!workIds.length;
    updateMarks();
  }
  if(!$("shows").hidden && showDraft)showOrder();
}
async function thumbnail(work){
  const image=new Image();
  image.src=work.png;
  await image.decode();
  const scale=Math.min(1,680/Math.max(image.width,image.height));
  const canvas=surface(Math.round(image.width*scale),Math.round(image.height*scale));
  const c=canvas.getContext("2d");
  c.imageSmoothingQuality="high";
  c.drawImage(image,0,0,canvas.width,canvas.height);
  return canvas;
}
function addEntry(id,name,date,key,period,thumb,number,editable){
  const entry=node("article"),label=node("label"),box=node("input");
  const open=()=>safeShelf(()=>displayWorks([id],preview));
  const preview=action("",open);
  preview.className="preview";
  preview.setAttribute("aria-label","Ver "+name);
  preview.append(thumb);
  const caption=node("div");
  caption.append(node("span",String(number).padStart(2,"0")),node("h3",name));
  const meta=node("p",[editable && "Proyecto editable",fields[key],period,new Date(date).toLocaleDateString("es-MX",{day:"2-digit",month:"short",year:"numeric"})].filter(Boolean).join("  ·  "));
  box.type="checkbox";box.value=id;box.checked=marked.has(id);
  box.disabled=!box.checked && marked.size===2;
  box.setAttribute("aria-label","Comparar "+name);
  label.append(box,"Comparar");
  box.onchange=()=>{
    if(!box.checked)marked.delete(id);
    else if(marked.size<2)marked.add(id);
    updateMarks();
  };
  const buttons=node("footer");
  const download=action("Bajar",()=>safeShelf(async()=>downloadWork(await getWork(id))));
  download.title="Guardar una copia en PNG";
  download.setAttribute("aria-label","Bajar «"+name+"» en PNG");
  buttons.append(label,action("Ver",open),download);
  entry.append(preview,caption,meta,buttons);
  $("savedList").append(entry);
}
function initShelf(){
  initDemos();initShows();
  $("saveDialog").onclick=()=>saveBox($("saveBox").hidden);
  $("compareWorks").onclick=()=>safeShelf(()=>displayWorks([...marked],$("compareWorks")));
  $("backWall").onclick=()=>{
    showWall();
    (returnTo?.isConnected?returnTo:$("saveDialog")).focus();
  };
  $("prevWork").onclick=()=>moveWork(-1);
  $("nextWork").onclick=()=>moveWork(1);
  document.addEventListener("keydown",e=>{
    if($("shelf").hidden || $("viewer").hidden || !$("guide").hidden || e.target.matches("input,textarea") || e.altKey || e.metaKey || e.ctrlKey)return;
    if(e.key==="Escape")$("backWall").click();
    else if(e.key==="ArrowLeft" || e.key==="ArrowRight")moveWork(e.key==="ArrowLeft"?-1:1);
    else return;
    e.preventDefault();
  });
  $("keepPlot").onclick=()=>safeShelf(()=>keep(false));
  $("keepPortrait").onclick=()=>safeShelf(()=>keep(true));
  $("toShelf").onclick=()=>{
    toggleView("shelf",true);
    $("workName").value=$("signature").value;
    saveBox(true);
  };
}
