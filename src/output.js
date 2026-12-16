// The editor uses a fixed design space. Expand the shorter canvas dimension
// instead of stretching faces when the paper ratio changes.
const papers={"4:5":[1800,2250],"1:1":[2000,2000],"16:9":[2560,1440],"9:16":[1440,2560],A4:[1240,1754]};
function paperSize(scale=1){
  return papers[$("paperShape").value].map(n=>Math.round(n*scale));
}
function bgValue(prefix){
  const value=$(prefix+"Bg").value;
  if(value!=="color")return value;
  const hex=$(prefix+"Tint").value.trim();
  return /^#[0-9a-f]{6}$/i.test(hex)?hex:null;
}
function paperContext(c,base){
  const a=c.canvas,scale=Math.min(a.width/1800,a.height/2250);
  if(base){
    c.clearRect(0,0,a.width,a.height);
    const color=a.dataset.part && a.dataset.part!=="all"?"transparent":bgValue("art");
    if(color!=="transparent"){
      c.fillStyle=color==="auto"||!color?base:color;
      c.fillRect(0,0,a.width,a.height);
    }
  }
  c.translate((a.width-1800*scale)/2,(a.height-2250*scale)/2);
  c.scale(scale,scale);
}
function outputInfo(){
  const [w,h]=paperSize(+$("artSize").value);
  $("dimensions").textContent=w+" × "+h+" px";
  $("export").textContent="Guardar "+($("part").value==="all"?"retrato ":"capa ")+$("artFormat").value.toUpperCase();
  $("chartSize").parentElement.hidden=$("chartFormat").value==="svg";
  for(const prefix of ["chart","art"]){
    $(prefix+"TintLabel").hidden=$(prefix+"Bg").value!=="color";
    $(prefix+"Tint").setAttribute("aria-invalid",String(!bgValue(prefix)));
  }
}
function exportChart(){
  const format=$("chartFormat").value,content=$("chartContent").value;
  const scale=format==="svg"?1:+$("chartSize").value;
  const full=content==="all",h=full?590:470;
  const canvas=surface(1200*scale,h*scale),c=canvas.getContext("2d");
  const svg=format==="svg"?[]:null;
  c.scale(scale,scale);
  if(!full)c.translate(0,-73);
  draw(canvas,portraitData.rows,$("mode").selectedIndex,portraitData.title,activeGroup.count,
    {background:bgValue("chart"),content,svg});
  return svg?`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${h}" viewBox="0 ${full?0:73} 1200 ${h}">${svg.join("")}</svg>`:canvas;
}
function exportArt(){
  paintStudio();
  const part=$("part").value,scale=+$("artSize").value;
  if(part==="all" && scale===1)return $("portrait");
  if(part==="photo" && inkTechnique() && !$("overlayPhoto").checked)throw Error("Activa «Incluir foto original» en Capas.");
  if(part==="photo" && !$("opacity").valueAsNumber || part==="text" && !$("textOpacity").valueAsNumber)
    throw Error("Aumenta la opacidad de la capa antes de guardarla.");
  const canvas=surface(...paperSize(scale));
  canvas.dataset.part=part;
  renderPortrait(canvas);
  return canvas;
}

// Single exports preserve alpha. Catalogs encode one opaque page at a time.
async function printPDF(canvas,a4,pages=null,count=1){
  const {width:w,height:h}=canvas||{width:1240,height:1754};
  const width=a4?595.28:(w>h?841.89:595.28),height=a4?841.89:width*h/w;
  const encoder=new TextEncoder(),chunks=[],offsets=[0];
  let length=0;
  function write(value){
    const bytes=typeof value==="string"?encoder.encode(value):value;
    chunks.push(bytes);length+=bytes.length;
  }
  function object(body,bytes){
    offsets.push(length);write((offsets.length-1)+" 0 obj\n<< "+body);
    if(bytes){write(" /Length "+bytes.length+" >>\nstream\n");write(bytes);write("\nendstream");}
    else write(" >>");
    write("\nendobj\n");
  }
  async function imageObject(bytes,space,mask){
    let filter="";
    if(typeof CompressionStream==="function"){
      const stream=new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate"));
      bytes=new Uint8Array(await new Response(stream).arrayBuffer());
      filter="/Filter /FlateDecode";
    }
    object(`/Type /XObject /Subtype /Image /Width ${w} /Height ${h} /BitsPerComponent 8 /ColorSpace /Device${space} ${filter} ${mask?"/SMask 6 0 R":""}`,bytes);
  }
  write("%PDF-1.4\n");
  object("/Type /Catalog /Pages 2 0 R");
  const refs=Array.from({length:count},(_,i)=>(3+i*3)+" 0 R");
  object("/Type /Pages /Count "+count+" /Kids ["+refs.join(" ")+"]");
  for await(const sheet of pages||[canvas]){
    const id=offsets.length;
    object(`/Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /XObject << /I ${id+2} 0 R >> >> /Contents ${id+1} 0 R`);
    object("",encoder.encode(`q ${width} 0 0 ${height} 0 0 cm /I Do Q`));
    if(pages){
      const jpg=await new Promise(resolve=>sheet.toBlob(resolve,"image/jpeg",.94));
      if(!jpg)throw Error("No se pudo preparar la página.");
      object(`/Type /XObject /Subtype /Image /Width ${w} /Height ${h} /BitsPerComponent 8 /ColorSpace /DeviceRGB /Filter /DCTDecode`,new Uint8Array(await jpg.arrayBuffer()));
      continue;
    }
    const ctx=canvas.getContext("2d"),rgb=new Uint8Array(w*h*3),alpha=new Uint8Array(w*h);
    let transparent=false;
    for(let y=0;y<h;y+=128){
      const data=ctx.getImageData(0,y,w,Math.min(128,h-y)).data;
      for(let i=0,j=y*w;i<data.length;i+=4,j++){
        rgb[j*3]=data[i];rgb[j*3+1]=data[i+1];rgb[j*3+2]=data[i+2];
        alpha[j]=data[i+3];if(alpha[j]<255)transparent=true;
      }
    }
    await imageObject(rgb,"RGB",transparent);
    if(transparent)await imageObject(alpha,"Gray",false);
  }
  const xref=length;
  write("xref\n0 "+offsets.length+"\n0000000000 65535 f \n");
  for(const n of offsets.slice(1))write(String(n).padStart(10,"0")+" 00000 n \n");
  write(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks).arrayBuffer();
}
async function saveOutput(portrait){
  const prefix=portrait?"art":"chart",format=$(prefix+"Format").value;
  const msg=$(portrait?"exportMsg":"chartNote"),button=$(portrait?"export":"saveChart");
  if(button.disabled)return;
  try{
    if(!bgValue(prefix))throw Error("Escribe un color de seis cifras, por ejemplo #4F9CA3.");
    const image=portrait?exportArt():exportChart();
    button.disabled=true;
    msg.textContent="Preparando archivo…";
    const content=format==="svg"?image:format==="pdf"?await printPDF(image,portrait && $("paperShape").value==="A4"):image.toDataURL("image/png").split(",")[1];
    if(!content)throw Error("Prueba una resolución menor.");
    msg.textContent=await bridge.save(format,content,portrait)?"Archivo guardado.":"Guardado cancelado.";
  }catch(e){msg.textContent=e.message;}
  finally{button.disabled=portrait && $("portrait").hidden;}
}
function initOutput(){
  $("png").onclick=()=>{
    $("chartOptions").hidden=!$("chartOptions").hidden;
    $("png").setAttribute("aria-expanded",String(!$("chartOptions").hidden));
    if(!$("chartOptions").hidden)$("chartFormat-toggle").focus();
  };
  for(const id of ["chartFormat","chartContent","chartBg","chartSize","artSize","artBg","paperShape","artFormat","part"]){
    $(id).onchange=()=>{
      syncPickers();outputInfo();
      $(id.startsWith("chart")?"chartNote":"exportMsg").textContent="";
      if(id==="artBg"||id==="paperShape")paintStudio();
    };
  }
  $("chartTint").oninput=outputInfo;
  $("saveChart").onclick=()=>saveOutput(false);
  $("export").onclick=()=>saveOutput(true);
  outputInfo();
}
