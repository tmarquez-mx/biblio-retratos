const layerIds=["layerOrder","overlayPhoto","opacity","zoom","dx","dy","photoRotation",
  "textOpacity","textZoom","tx","ty","textRotation"];
const inkTechnique=()=>["type","silhouette","mosaic"].includes($("technique").value);
let originalLayers={};
function setLayers(values={}){
  for(const id of layerIds){
    const el=$(id);
    if(el.type==="checkbox")el.checked=values[id]??false;
    else el.value=values[id]??(id==="layerOrder"?"auto":el.defaultValue);
  }
  syncPickers();
  updateLayers();
}
function updateLayers(){
  $("overlayLabel").hidden=!inkTechnique();
  for(const field of $("layers").querySelectorAll('input[type="range"]')){
    field.disabled=inkTechnique() && !$("overlayPhoto").checked && ["zoom","opacity","photoRotation","dx","dy"].includes(field.id);
    const unit=field.id.endsWith("Rotation")?"°":+field.min<0?"":"%";
    field.previousElementSibling.textContent=field.value+unit;
    field.setAttribute("aria-valuetext",field.value+unit);
  }
}
function stackLayers(c,photoFirst,drawPhoto,drawText,cx=900,cy=1125){
  const part=c.canvas.dataset.part;
  const photoFront=$("layerOrder").value==="auto"?!photoFirst:$("layerOrder").value==="photo";
  function picture(){
    if(part==="text" || (inkTechnique() && !$("overlayPhoto").checked))return;
    c.save();c.globalAlpha=+$("opacity").value/100;
    drawPhoto();c.restore();
  }
  function textLayer(){
    if(part==="photo")return;
    c.save();c.globalAlpha=+$("textOpacity").value/100;
    if($("technique").value==="rings" && hasHeader() && (!part || part==="all")){
      c.beginPath();c.rect(0,164,1800,2086);c.clip();
    }
    // Ink portraits scale their source mask before sampling the letters.
    const scale=inkTechnique()?1:+$("textZoom").value/100;
    c.translate(cx+6*+$("tx").value,cy+8*+$("ty").value);
    c.rotate(+$("textRotation").value*Math.PI/180);
    c.scale(scale,scale);c.translate(-cx,-cy);
    drawText();c.restore();
  }
  if(photoFront){textLayer();picture();}
  else{picture();textLayer();}
}
// Coordinates in a 4:5 print canvas. Photo anchors are center-bottom.
const layouts = [
  {label:"Derecha",photo:[1490,2250,2060],art:[55,365,1000,1470]},
  {label:"Centro",photo:[900,2250,2070],art:[95,1290,1610,900]},
  {label:"Abajo",photo:[900,2250,1310],art:[80,180,1640,930]},
  {label:"Izquierda",photo:[310,2250,2060],art:[745,365,1000,1470]}
];
let photo=null,layout=0,art={},portraitData,photoGeneration=0;

function cloudArt(rows,w,h) {
  const layer=document.createElement("canvas");
  layer.width=w; layer.height=h;
  const c=layer.getContext("2d"), boxes=[];
  c.textAlign="center"; c.textBaseline="middle";
  const colors=inks[$("palette").value];
  for (const [i,[term,n]] of rows.slice(0,15*+$("density").value).entries()) {
    const vertical=$("direction").value==="vertical";
    const size=Math.round((40+127*Math.pow(n/rows[0][1],.68))*Math.min(1,Math.sqrt(18/Math.min(60,rows.length))));
    c.font=size+"px "+$("font").value;
    const length=Math.min((vertical?h:w)*.94,c.measureText(term).width);
    const width=vertical?size*1.14:length+16,height=vertical?length+16:size*1.14;
    for(let j=0;j<3200;j++) {
      const a=j*.22+i*2.4,r=j/5100;
      const x=w*(.5+r*Math.cos(a)), y=h*(.5+r*Math.sin(a));
      if(x<width/2||x>w-width/2||y<height/2||y>h-height/2) continue;
      if(boxes.some(b=>Math.abs(b.x-x)*2<width+b.width && Math.abs(b.y-y)*2<height+b.height)) continue;
      boxes.push({x,y,width,height});
      c.save(); c.translate(x,y);
      if(vertical) c.rotate(-Math.PI/2);
      c.fillStyle=colors[i%colors.length];
      c.fillText(term,0,0,length);
      c.restore();
      break;
    }
  }
  return layer;
}

function preparePortrait(rows,key,title) {
  portraitData={rows,key,title};
  art={};
  $("series").hidden=true;
  if(photo && $("composer").open) paintStudio();
}
function compose(canvas,i,preview,info=portraitData,chart=$("plot"),cache=art) {
  const c=canvas.getContext("2d"), p=layouts[i];
  c.save();
  paperContext(c,"white");
  let [x,y,w,h]=p.art;
  const [anchor,bottom,high]=p.photo;
  const side=i===0 || i===3;
  // Keep the whole source in the initial side frame. Zoom and drag remain unrestricted.
  const fit=Math.min(high/photo.height,(side?1080:1800)/photo.width);
  const inset=photo.width*fit/2;
  const cx=Math.max(inset,Math.min(1800-inset,anchor));
  if(side){
    w=Math.floor(Math.min(w,1800-2*inset-90));
    if(i===3)x=1800-55-w;
  }
  const ratio=fit*(preview?1:+$("zoom").value/100);
  const pw=photo.width*ratio,ph=photo.height*ratio;
  const drawPhoto=()=>{
    c.save();
    const px=cx+(preview?0:+$("dx").value*15),py=bottom-ph/2+(preview?0:+$("dy").value*20);
    c.translate(px,py);c.rotate(+$("photoRotation").value*Math.PI/180);
    c.drawImage(photo,-pw/2,-ph/2,pw,ph);
    c.restore();
  };
  const drawArt=()=>{
    c.save();
    if ($("direction").value==="diagonal") {
      c.translate(x+w/2,y+h/2);c.rotate(angle());c.translate(-x-w/2,-y-h/2);
    }
    if ($("mode").selectedIndex===1) {
      const cacheKey=w+"x"+h;
      if(!cache[cacheKey]) {
        let rows=info.rows;
        if(info.key==="author" && $("short").checked)
          rows=rows.map(([name,n])=>[name.split(",")[0],n]);
        cache[cacheKey]=cloudArt(rows,w,h);
      }
      c.drawImage(cache[cacheKey],x,y);
    } else {

      const height=w*470/1200;
      c.drawImage(chart,0,73,1200,470,x,y+(h-height)/2,w,height);
    }
    c.restore();
  };
  stackLayers(c,i!==2,()=>{
    drawPhoto();
    if(canvas.dataset.part!=="photo" && bgValue("art")!=="transparent" && i===1 && $("layerOrder").value==="auto" && +$("textOpacity").value>0) {
      c.globalAlpha*=+$("textOpacity").value/100;
      const fade=c.createLinearGradient(0,1150,0,2200);
      fade.addColorStop(0,"rgba(255,255,255,0)");
      fade.addColorStop(.36,"rgba(255,255,255,.88)");
      fade.addColorStop(1,"rgba(255,255,255,.98)");
      c.fillStyle=fade;
      c.fillRect(0,1150,1800,1100);
    }
  },drawArt,x+w/2,y+h/2);
  signature(c,info.title);
  c.restore();
}
function hasHeader(){
  return $("legend").checked || !!$("signature").value.trim();
}
function signature(c,title) {
  if(c.canvas.dataset.part && c.canvas.dataset.part!=="all")return;
  const name=$("signature").value.trim();
  if(hasHeader()) {
    if(bgValue("art")!=="transparent"){c.fillStyle="rgba(255,255,255,.92)";c.fillRect(0,0,1800,164);}
    c.textAlign="center"; c.fillStyle="#151515";
    if(name) { c.font="62px Georgia"; c.fillText(name,900,78,1680); }
    if($("legend").checked) {
      c.font="33px system-ui";
      c.fillText("Biblio-retratos   /   "+title,900,name?139:97,1680);
    }
  }
}
// Word clouds are drawn directly at the portrait size.
function needsChart(){
  return $("mode").selectedIndex!==1 && ["classic","double"].includes($("technique").value);
}
function renderPortrait(canvas){
  let chart=$("plot");
  if(needsChart() && (canvas.dataset.part==="text" || bgValue("art")==="transparent")){
    chart=surface(1200,590);
    draw(chart,portraitData.rows,$("mode").selectedIndex,portraitData.title,activeGroup.count,{background:"transparent"});
  }
  if($("technique").value==="classic")compose(canvas,layout,false,portraitData,chart);
  else paintTechnique(canvas,activeGroup,chart);
}
function paintStudio() {
  stopFilm();
  if(!photo || !portraitData || !activeGroup || $("results").hidden) return;
  updateLayers();
  const kind=$("technique").value,classic=kind==="classic";
  $("gallery").hidden=$("layoutLabel").hidden=!classic;
  $("shortLabel").hidden=activeKey!=="author" || kind==="mosaic" || (classic && $("mode").selectedIndex!==1);
  $("hint").textContent=tips[kind];
  $("detailLabel").hidden=kind!=="type";
  const blocked=(kind==="fracture" && groups.length<2) || (kind==="mosaic" && !activeGroup.titles.length);
  $("portrait").hidden=$("export").disabled=blocked;
  $("series").hidden=true;
  $("makeSeries").hidden=groups.length<2 || kind==="fracture" || blocked;
  if(blocked)$("hint").textContent=kind==="fracture"?"Elige una agrupación con al menos dos periodos.":"Este periodo no tiene títulos disponibles.";
  else if(classic){
    for(const [i,button] of [...$("gallery").children].entries()) {
      button.setAttribute("aria-pressed",String(layout===i));
      compose(button.firstChild,i,true);
    }
  }
  if(!blocked){
    const [w,h]=paperSize(),canvas=$("portrait");
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
    renderPortrait(canvas);
  }
  outputInfo();updateEditor(blocked);
  availability();
  $("record").textContent=cardText(undefined,!blocked);
}
function centerPhoto() {
  setLayers(originalLayers);
  paintStudio();
}
async function choose() {
  const generation=photoGeneration;
  let img;
  try {
    const file=await bridge.choosePhoto();
    if(!file)return;
    img=await decodePhoto(file);
  } catch(e) {
    if(generation!==photoGeneration)return;
    $("backgroundStatus").textContent="";
    const reason=/^(Comprueba que|Selecciona una imagen|Elige una imagen)/.test(e.message)
      ? e.message : "Comprueba el formato y el acceso al archivo.";
    $("photoStatus").textContent="No se pudo cargar la foto. "+reason+
      (originalPhoto?" Se conserva la foto anterior.":"");
    return;
  }
  if(generation!==photoGeneration)return;
  projectParent=null;
  $("withPhoto").checked=false;
  originalPhoto=img;
  startEdits();
  cutPhoto=null;
  $("saveCut").hidden=true;
  $("remove").disabled=false;
  await applyBackground();
}
function clearPhoto() {
  stopFilm();
  expandEditor(false);
  projectParent=null;
  revisions=[];revision=-1;
  $("textControls").open=$("photoControls").open=false;
  $("withPhoto").checked=false;
  $("exportMsg").textContent="";
  originalLayers={};
  setLayers();
  photoGeneration++;
  originalPhoto=cutPhoto=null;
  $("backgroundStatus").textContent="";
  $("saveCut").hidden=true;
  photo=null; alphaImage=null; art={};
  $("series").hidden=$("makeSeries").hidden=true;
  $("strip").width=0;
  availability();
  $("record").textContent=cardText();
  $("signature").value="";
  $("tech").hidden=$("studio").hidden=$("remove").disabled=true;
  $("photoStatus").textContent="";
  for(const canvas of $("studio").querySelectorAll("canvas")) canvas.width=canvas.width;
}
function initStudio() {
  initBackground();
  initTech();
  $("makeSeries").onclick=()=>{page=0;$("series").hidden=false;showPage();};
  layouts.forEach(({label},i)=>{
    const button=document.createElement("button");
    const thumb=document.createElement("canvas");
    thumb.width=120; thumb.height=150;
    button.append(thumb,label);
    button.onclick=()=>{layout=i;centerPhoto();};
    $("gallery").append(button);
  });
  $("composer").ontoggle=()=>{if($("composer").open)paintStudio();else stopFilm();};
  $("choose").onclick=choose;
  $("remove").onclick=clearPhoto;
  $("center").onclick=centerPhoto;
  $("overlayPhoto").onchange=()=>{
    if(!$("overlayPhoto").checked)$("layerOrder").value="auto";
    syncPickers();paintStudio();
  };
  $("layerOrder").onchange=()=>{
    syncPickers();
    if(inkTechnique() && $("layerOrder").value!=="auto")$("overlayPhoto").checked=true;
    paintStudio();
  };
  let pending;
  $("controls").oninput=e=>{
    if(e.target.closest("#output"))return;
    updateLayers();
    if(e.target.id==="short") art={};
    cancelAnimationFrame(pending);
    pending=requestAnimationFrame(()=>{pending=null;paintStudio();});
  };
  initOutput();
  initEditor();
}
