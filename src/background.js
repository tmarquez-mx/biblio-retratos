let originalPhoto=null,cutPhoto=null;
async function decodePhoto(file){
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();
    img.src=url;
    await img.decode();
    return img;
  }finally{URL.revokeObjectURL(url);}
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
    }catch(e){
      if(generation!==photoGeneration)return;
      toggle.checked=false;
      $("backgroundStatus").textContent="Se conserva la foto original. "+e.message+" Puedes usar un PNG transparente.";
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
    try{
      const saved=await bridge.save("png",cutPhoto.toDataURL().split(",")[1],true);
      if(saved)$("backgroundStatus").textContent="Recorte PNG guardado.";
    }catch(e){$("backgroundStatus").textContent=e.message;}
  };
}
