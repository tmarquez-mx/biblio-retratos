// Exhibitions reference gallery IDs. They never copy project photos or private notes.
let shows=[],showDraft=null,showIndex=-1,showsRead=false,slideNumber=0,slideTicket=0;
const workTiles=new Map();
function smallPrint(tile){
  const canvas=surface(96,116),c=canvas.getContext("2d");
  const ratio=Math.min(96/tile.width,116/tile.height);
  const w=tile.width*ratio,h=tile.height*ratio;
  c.imageSmoothingQuality="high";
  c.drawImage(tile,(96-w)/2,(116-h)/2,w,h);
  canvas.setAttribute("aria-hidden","true");
  return canvas;
}
function setShow(index){
  showIndex=index;
  showDraft=index<0?{title:"",text:"",ids:[]}:structuredClone(shows[index]);
  $("showTitle").value=showDraft.title;
  $("showText").value=showDraft.text;
  $("showChoice").replaceChildren();option("showChoice","Nueva exposición","-1");
  shows.forEach((s,i)=>option("showChoice",s.title,i));
  $("showChoice").value=String(index);
  $("deleteShow").disabled=index<0;
  $("showStatus").textContent="";
  syncPickers();showOrder();
}
function showOrder(){
  const ids=showDraft.ids;
  $("showStatus").textContent="";
  const ready=ids.length && ids.every(id=>workTiles.has(id));
  $("present").disabled=!ready;
  $("catalog").disabled=!ready;
  $("sequence").replaceChildren();
  $("available").replaceChildren();
  ids.forEach((id,i)=>{
    const row=node("li"),controls=node("div");
    for(const [label,d] of [["Subir",-1],["Bajar",1],["Quitar",0]]){
      const button=action(label,()=>{
        ids.splice(i,1);
        if(d)ids.splice(i+d,0,id);
        showOrder();
      });
      button.disabled=!ids[i+d];controls.append(button);
    }
    const tile=workTiles.get(id),info=node("div"),line=node("div");
    if(tile)line.append(smallPrint(tile.thumb));
    info.append(node("strong",tile?.name||"Obra no disponible"),controls);
    line.append(info);row.append(line);
    $("sequence").append(row);
  });
  const chosen=new Set(ids);
  for(const [id,tile] of workTiles){
    if(chosen.has(id))continue;
    const add=action("",()=>{ids.push(id);showOrder();});
    add.append(smallPrint(tile.thumb),node("span","+ "+tile.name));
    $("available").append(add);
  }
  if(!workTiles.size)$("available").textContent="Guarda una obra en Mis obras para empezar.";
  else if(!$("available").childElementCount)$("available").textContent="Todas las obras están en la exposición.";
}
function checkDraft(){
  if(!showDraft)return true;
  const saved=shows[showIndex]||{title:"",text:"",ids:[]};
  return JSON.stringify(saved)===JSON.stringify(showDraft) || bridge.confirmAction("¿Descartar los cambios sin guardar de esta exposición?","Descartar cambios");
}
async function openShows(){
  showWall();saveBox(false);shelfMessage("");
  $("shows").hidden=false;
  $("personalBtn").setAttribute("aria-pressed","false");
  $("showsBtn").setAttribute("aria-pressed","true");
  $("wall").hidden=$("workCount").hidden=$("saveDialog").hidden=true;
  if(!showsRead){
    if($("shows").inert)return;
    $("shows").inert=true;
    const stored=JSON.parse(await bridge.archive("shows"));
    if(!Array.isArray(stored) || stored.some(item=>typeof item?.title!=="string" || typeof item.text!=="string" || !Array.isArray(item.ids)))
      throw Error("No se pudo leer el índice de exposiciones. Las obras siguen en Mis obras.");
    shows=stored;
    showsRead=true;
    setShow(shows.length?0:-1);
    $("shows").inert=false;
  }else showOrder();
}
function showSnapshot(){
  const s=structuredClone(showDraft);
  s.title=s.title.trim();
  if(!s.title)throw Error("Escribe un título para la exposición.");
  if(!s.ids.length || s.ids.some(id=>!workTiles.has(id)))throw Error("Añade al menos una obra y quita las que ya no estén disponibles.");
  return s;
}
async function storeShow(remove){
  const next=shows.slice();
  let index=showIndex;
  if(remove){
    if(index<0 || !bridge.confirmAction("¿Eliminar esta exposición? Las obras seguirán en la galería.","Eliminar exposición"))return;
    next.splice(index,1);index=-1;
  }else{
    if(index<0)index=next.length;
    next[index]=showSnapshot();
  }
  $("shows").inert=true;
  try{
    await bridge.archive("saveShows","",JSON.stringify(next));
    shows=next;setShow(index);
    $("showStatus").textContent=remove?"Exposición eliminada.":"Exposición guardada en este perfil.";
  }finally{$("shows").inert=false;}
}
async function slide(i){
  if(i<0 || i>showDraft.ids.length)return;
  const ticket=++slideTicket;
  const work=i?await getWork(showDraft.ids[i-1]):null;
  if(ticket!==slideTicket)return;
  slideNumber=i;
  $("slideImage").hidden=!work;
  if(work){
    $("slideImage").src=work.png;$("slideImage").alt=work.name;
  }
  $("slideTitle").textContent=work?work.name:showDraft.title;
  $("slideText").textContent=work?fields[work.snapshot.key]+" · "+work.settings.period:showDraft.text;
  $("slidePos").textContent=i?i+" / "+showDraft.ids.length:"Portada";
  $("showPrev").disabled=!i;$("showNext").disabled=i===showDraft.ids.length;
}
async function* catalogPages(show){
  const page=surface(1240,1754),c=page.getContext("2d");
  function base(index){
    c.fillStyle="#fff";c.fillRect(0,0,1240,1754);
    c.fillStyle="#4f9ca3";c.fillRect(88,80,116,12);
    c.fillStyle="#111";c.font="bold 24px Arial";
    c.fillText("BIBLIO-RETRATOS",88,1665);
    c.fillText(index?String(index).padStart(2,"0"):"EXPOSICIÓN",970,1665);
  }
  function wrap(text,y,height){
    for(const line of text.split("\n")){
      let row="";
      for(const word of line.split(/\s+/)){
        if(row && c.measureText(row+" "+word).width>1060){c.fillText(row,88,y,1060);y+=height;row="";}
        row+=(row?" ":"")+word;
      }
      c.fillText(row,88,y,1060);y+=height;
    }
    return y;
  }
  base(0);
  c.font="bold 70px Arial";
  const start=wrap(show.title,240,82)+45;
  c.font="34px Georgia";
  if(wrap(show.text,start,46)>1650)throw Error("El texto curatorial supera la portada. Reduce las líneas o los saltos de párrafo.");
  yield page;
  for(const [i,id] of show.ids.entries()){
    const work=await getWork(id),image=new Image();
    image.src=work.png;await image.decode();
    base(i+1);
    const k=Math.min(1064/image.width,1240/image.height);
    c.drawImage(image,620-image.width*k/2,765-image.height*k/2,image.width*k,image.height*k);
    c.font="bold 44px Arial";c.fillText(work.name,88,1485,1060);
    c.font="28px Arial";c.fillText(fields[work.snapshot.key]+" · "+work.settings.period,88,1540,1060);
    $("showStatus").textContent="Preparando obra "+(i+1)+" de "+show.ids.length;
    yield page;
  }
}
function initShows(){
  $("showsBtn").onclick=()=>safeShelf(async()=>{
    try{await openShows();}
    catch(e){$("shows").inert=false;showWall();throw e;}
  });
  $("showTitle").oninput=()=>{$("showStatus").textContent="";showDraft.title=$("showTitle").value;};
  $("showText").oninput=()=>{$("showStatus").textContent="";showDraft.text=$("showText").value;};
  $("showChoice").onchange=()=>{
    if(checkDraft())setShow(+$("showChoice").value);
    else{$("showChoice").value=String(showIndex);syncPickers();}
  };
  $("newShow").onclick=()=>{if(checkDraft()){setShow(-1);$("showTitle").focus();}};
  $("saveShow").onclick=()=>safeShelf(()=>storeShow(false));
  $("deleteShow").onclick=()=>safeShelf(()=>storeShow(true));
  $("catalog").onclick=()=>safeShelf(async()=>{
    const show=showSnapshot();
    $("shows").inert=true;
    try{
      const pdf=await printPDF(null,true,catalogPages(show),show.ids.length+1);
      $("showStatus").textContent=await bridge.save("pdf",pdf)?"Catálogo guardado.":"Guardado cancelado.";
    }finally{$("shows").inert=false;}
  });
  const dialog=$("projection");
  let expanded=false;
  $("present").onclick=()=>safeShelf(async()=>{
    showSnapshot();await slide(0);dialog.showModal();
    expanded=!window.fullScreen;
    if(expanded)window.fullScreen=true;
  });
  dialog.onclose=()=>{slideTicket++;$("slideImage").removeAttribute("src");if(expanded)window.fullScreen=false;};
  $("exitShow").onclick=()=>dialog.close();
  async function advance(direction){
    try{await slide(slideNumber+direction);}
    catch{dialog.close();shelfMessage("No se pudo abrir la obra. Revisa el orden de exposición.");}
  }
  $("showPrev").onclick=()=>advance(-1);
  $("showNext").onclick=()=>advance(1);
  dialog.onkeydown=e=>{
    if(e.key==="Escape"){e.preventDefault();dialog.close();}
    if(e.key==="ArrowLeft")$("showPrev").click();
    if(e.key==="ArrowRight")$("showNext").click();
  };
}
