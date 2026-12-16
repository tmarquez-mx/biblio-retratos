// GIF89a with a fixed cube plus 40 grays to keep monochrome lettering legible.
// Compress and release each frame before drawing the next one.
function gifWriter(w,h,seconds){
  const word=n=>[n&255,n>>8],palette=[];
  for(let i=0;i<216;i++)palette.push(Math.floor(i/36)*51,Math.floor(i/6)%6*51,i%6*51);
  for(let i=0;i<40;i++){const v=Math.round(i*255/39);palette.push(v,v,v);}
  let byteCount=0;
  const parts=["GIF89a",Uint8Array.of(...word(w),...word(h),247,0,0,...palette,33,255,11),
    "NETSCAPE2.0",Uint8Array.of(3,1,0,0,0)];
  function frame(data){
    const out=new Uint8Array(w*h*2+64);
    let size=0,bits=0,acc=0,width=9,next=258,prev;
    const dict=new Map();
    function emit(code){
      acc|=code<<bits;bits+=width;
      while(bits>=8){out[size++]=acc&255;acc>>>=8;bits-=8;}
    }
    emit(256);
    for(let i=0;i<data.length;i+=4){
      const r=data[i],g=data[i+1],b=data[i+2];
      const pixel=Math.max(r,g,b)-Math.min(r,g,b)<12?216+Math.round((r+g+b)*13/255):
        Math.round(r/51)*36+Math.round(g/51)*6+Math.round(b/51);
      if(prev===undefined){prev=pixel;continue;}
      const key=prev*256+pixel,found=dict.get(key);
      if(found!==undefined){prev=found;continue;}
      emit(prev);
      if(next===1<<width && width<12)width++;
      if(next<4096)dict.set(key,next++);
      else{emit(256);dict.clear();next=258;width=9;}
      prev=pixel;
    }
    emit(prev);
    if(next===1<<width && width<12)width++;
    emit(257);
    if(bits)out[size++]=acc;
    const block=new Uint8Array(size+Math.ceil(size/255)+1);
    for(let i=0,j=0;i<size;i+=255){
      const n=Math.min(255,size-i);
      block[j++]=n;block.set(out.subarray(i,i+n),j);j+=n;
    }
    byteCount+=block.length;
    if(byteCount>64*1024*1024)throw Error("La animación supera 64 MB. Agrupa por intervalos mayores o limita los años.");
    parts.push(Uint8Array.of(33,249,4,4,...word(seconds*100),0,0,44,0,0,0,0,...word(w),...word(h),0,8),block);
  }
  return {frame,finish:()=>new Blob([...parts,Uint8Array.of(59)]).arrayBuffer()};
}
function periodPicture(g,w,h){
  const pic=surface(w,h),rows=g.values[activeKey];
  if(rows.length){
    const title=fields[activeKey]+" · "+g.label;
    let chart;
    if(needsChart()){
      chart=surface(1200,590);
      draw(chart,rows,$("mode").selectedIndex,title,g.count);
    }
    if($("technique").value==="classic")compose(pic,layout,false,{rows,key:activeKey,title},chart,{});
    else paintTechnique(pic,g,chart);
  }
  return pic;
}
let filmTimer=0,filmGeneration=0,filmPosition=0;
function stopFilm(reset=true){
  clearTimeout(filmTimer);filmTimer=0;filmGeneration++;
  $("play").textContent="Reproducir";
  $("play").disabled=$("saveGif").disabled=$("seconds").disabled=false;
  $("stopGif").hidden=true;
  if(reset){
    filmPosition=0;$("frame").hidden=true;$("filmStatus").textContent="";
  }
}
function renderFrame(g){
  const [pw,ph]=paperSize(),scale=640/Math.max(pw,ph);
  const w=Math.round(pw*scale),h=Math.round(ph*scale);
  const canvas=$("frame");
  canvas.width=w;canvas.height=h+56;canvas.hidden=false;
  const c=canvas.getContext("2d");
  c.fillStyle="#fff";c.fillRect(0,0,w,h);
  const pic=periodPicture(g,w,h);
  c.drawImage(pic,0,0);
  c.textAlign="center";
  if(!g.values[activeKey].length){
    c.fillStyle="#222";c.font="20px Arial";c.fillText("Sin valores visibles",w/2,h/2);
  }
  c.fillStyle="#111";c.fillRect(0,h,w,56);
  c.fillStyle="white";c.font="bold 20px Arial";
  c.fillText(g.label+" · "+quantity(g.count,"referencia"),w/2,h+35,w-20);
  return canvas;
}
async function runFilm(save){
  if(filmTimer && !save){stopFilm(false);return;}
  stopFilm(save);
  const ticket=filmGeneration,frames=groups.filter(g=>g.start);
  const status=$("filmStatus"),seconds=+$("seconds").value;
  if(!$("seconds").validity.valid || !seconds){status.textContent="Elige de 1 a 10 segundos.";return;}
  if(frames.length<2){status.textContent="Se necesitan dos periodos con fecha.";return;}
  const tick=i=>{
    status.textContent=(save?"Preparando GIF · ":"")+(i+1)+" de "+frames.length+(frames.length<groups.length?" · Se omiten registros sin fecha.":"");
    return renderFrame(frames[i]);
  };
  if(!save){
    $("play").textContent="Pausar";
    const next=()=>{
      if(ticket!==filmGeneration)return;
      try{tick(filmPosition);filmPosition=(filmPosition+1)%frames.length;filmTimer=setTimeout(next,seconds*1000);}
      catch(e){stopFilm();status.textContent=e.message;}
    };
    next();return;
  }
  $("play").disabled=$("saveGif").disabled=$("seconds").disabled=true;
  $("stopGif").hidden=false;
  try{
    let gif;
    for(const i of frames.keys()){
      await new Promise(resolve=>setTimeout(resolve,16));
      if(ticket!==filmGeneration)return;
      const canvas=tick(i),{width,height}=canvas;
      gif??=gifWriter(width,height,seconds);
      gif.frame(canvas.getContext("2d").getImageData(0,0,width,height).data);
    }
    const bytes=await gif.finish();
    if(ticket!==filmGeneration)return;
    $("stopGif").hidden=true;
    const saved=await bridge.save("gif",bytes,true);
    if(ticket===filmGeneration)status.textContent=saved?"GIF guardado.":"Guardado cancelado.";
  }catch(e){if(ticket===filmGeneration)status.textContent=e.message;}
  finally{if(ticket===filmGeneration)stopFilm(false);}
}
function initFilm(){
  $("play").onclick=()=>runFilm(false);
  $("saveGif").onclick=()=>runFilm(true);
  $("stopGif").onclick=()=>stopFilm();
  $("timeline").ontoggle=()=>{if(!$("timeline").open)stopFilm();};
}
