let originalPhoto=null,cutPhoto=null;
async function decodePhoto(file){
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();
    img.src=url;
    try { await img.decode(); }
    catch { throw Error("Comprueba que sea un archivo JPG, PNG o WebP válido."); }
    return img;
  }finally{URL.revokeObjectURL(url);}
}

// Refine uncertain boundaries on the small mask, keeping confident hair and skin.
function refineEdges(mask,rgba){
  const original=mask.slice();
  for(let i=0;i<mask.length;i++){
    const p=original[i];
    if(p<=.05 || p>=.96)continue;
    let sum=p*2,weight=2;
    for(const j of [i-256,i+256,i-1,i+1]){
      if(j<0 || j>=mask.length || Math.abs(i%256-j%256)>1)continue;
      const diff=Math.abs(rgba[4*i]-rgba[4*j])+Math.abs(rgba[4*i+1]-rgba[4*j+1])+
        Math.abs(rgba[4*i+2]-rgba[4*j+2]);
      const w=1/(1+diff*diff/3600);
      sum+=original[j]*w;weight+=w;
    }
    // Dampen weak halos while retaining a soft transition.
    const v=sum/weight;
    mask[i]=v<.5 ? v*(.45+1.1*v) : v;
  }
}

async function isolate(img){
  // Rasterize first for EXIF orientation and to keep source metadata private.
  const scale=Math.min(1,2600/Math.max(img.width,img.height));
  const w=Math.max(1,Math.round(img.width*scale)),h=Math.max(1,Math.round(img.height*scale));
  const result=surface(w,h),ctx=result.getContext("2d",{willReadFrequently:true});
  ctx.drawImage(img,0,0,w,h);
  const mask=surface(256,256),m=mask.getContext("2d",{willReadFrequently:true});
  m.imageSmoothingQuality="high";
  m.drawImage(img,0,0,256,256);
  const small=m.getImageData(0,0,256,256);
  const confidence=await bridge.personMask(small.data);
  refineEdges(confidence,small.data);
  for(let i=0;i<confidence.length;i++){
    small.data[4*i]=confidence[i]*255;
    small.data[4*i+3]=255;
  }
  m.putImageData(small,0,0);
  const pixels=ctx.getImageData(0,0,w,h);
  ctx.clearRect(0,0,w,h);
  ctx.drawImage(mask,0,0,w,h);
  const matte=ctx.getImageData(0,0,w,h).data;
  let inside=0;
  for(let i=0;i<matte.length;i+=4){
    const alpha=Math.max(0,Math.min(1,(matte[i]-12)/237));
    if(alpha>.5)inside++;
    pixels.data[i+3]*=alpha;
  }
  if(inside<w*h*.01 || inside>w*h*.998)throw Error("No se distinguió una persona del fondo.");
  ctx.putImageData(pixels,0,0);
  return result;
}
function backgroundDescription(){
  if(!originalPhoto)return "";
  if(cutPhoto && photo===cutPhoto)return "Fondo retirado en este equipo";
  return photoHasAlpha()?"Transparencia de origen":"Fondo original";
}
async function applyBackground(){
  stopFilm();
  $("photoStatus").textContent="";
  if(!originalPhoto)return;
  const generation=++photoGeneration;
  const input=originalPhoto;
  const toggle=$("autoCut");
  photo=input;
  alphaImage=null;
  $("backgroundStatus").textContent="";
  if(toggle.checked && !photoHasAlpha() && !cutPhoto){
    $("backgroundStatus").textContent="Separando la persona del fondo en este equipo…";
    $("studio").hidden=$("tech").hidden=$("series").hidden=$("makeSeries").hidden=true;
    $("keepPortrait").disabled=true;
    try{
      const result=await isolate(input);
      if(generation!==photoGeneration)return;
      cutPhoto=result;
    }catch{
      if(generation!==photoGeneration)return;
      toggle.checked=false;
      $("backgroundStatus").textContent="No se pudo separar el fondo. Se conserva la foto original. Puedes usar un PNG transparente.";
    }
  }
  photo=toggle.checked && cutPhoto ? cutPhoto : input;
  alphaImage=null;art={};
  $("tech").hidden=$("studio").hidden=$("remove").disabled=false;
  if(toggle.checked || !$("backgroundStatus").textContent)
    $("backgroundStatus").textContent=backgroundDescription()+".";
  $("saveCut").hidden=!cutPhoto || !toggle.checked;
  paintStudio();
}
function initBackground(){
  $("autoCut").onchange=applyBackground;
  $("saveCut").onclick=async()=>{
    if(!cutPhoto)return;
    $("photoStatus").textContent="";
    try{
      const saved=await bridge.save("png",cutPhoto.toDataURL().split(",")[1],true,"BR-Fotografia-sin-fondo");
      $("backgroundStatus").textContent=saved?"Recorte PNG guardado.":"Guardado cancelado.";
    }catch{$("backgroundStatus").textContent="No se pudo guardar el recorte. Revisa la carpeta de destino.";}
  };
}
