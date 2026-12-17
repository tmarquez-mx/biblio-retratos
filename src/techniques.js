// All portrait surfaces use a 1800 × 2250 design space.
const inks={
  mono:["#111111","#484848","#666666","#282828","#555555"],
  sea:["#073d46","#087a75","#bd552f","#28628b","#62835a"],
  ink:["#121b23","#343d45","#596065","#212a32","#566578"],
  berry:["#421539","#88295f","#b47421","#693264","#b65653"]
};
const tips={
  rise:"Prueba la orientación diagonal y desplaza la foto a una esquina. Los valores más frecuentes aparecen primero.",
  split:"La mitad derecha muestra los primeros valores de la consulta. Centra un ojo cerca del corte y usa texto horizontal.",
  rings:"Los términos se repiten en círculos. La densidad ajusta el número de anillos. Prueba una foto sin fondo.",
  classic:"Usa la gráfica elegida. La tipografía, la orientación y la densidad se aplican a las nubes.",
  type:"Aumenta la definición para reforzar los rasgos o redúcela para distinguir mejor cada palabra. En cero se usa la trama original.",
  double:"La gráfica y la fotografía comparten el mismo espacio. Ajusta la opacidad para equilibrarlas.",
  silhouette:"Activa el recorte automático o utiliza un PNG transparente. Con fondo solo se atenúan los píxeles casi blancos.",
  fracture:"Cada franja representa un periodo, con sus valores más frecuentes. Se muestran hasta cinco periodos a partir de la selección, completando con anteriores al final.",
  stars:"Los valores más frecuentes orbitan alrededor de la foto. El tamaño del punto representa la frecuencia.",
  mosaic:"Los títulos de las obras del periodo forman las teselas. Se repiten para cubrir la imagen, independientemente de la frecuencia mínima de los términos."
};
function surface(w,h){
  const a=node("canvas");a.width=w;a.height=h;return a;
}
function fractureStart(){return Math.max(0,Math.min(+$("period").value,groups.length-5));}
function photoLayer(mask=false,extraX=0,extraY=0){
  const a=surface(1800+2*extraX,2250+2*extraY),c=a.getContext("2d");
  c.translate(extraX,extraY);
  const ratio=Math.min(1800/photo.width,2090/photo.height)*+$(mask?"textZoom":"zoom").value/100;
  const w=photo.width*ratio,h=photo.height*ratio;
  const cx=900+(mask?0:15*+$("dx").value),cy=1205+(mask?0:19*+$("dy").value);
  if(!mask && +$("photoRotation").value){
    c.translate(cx,cy);c.rotate(+$("photoRotation").value*Math.PI/180);c.translate(-cx,-cy);
  }
  c.drawImage(photo,cx-w/2,cy-h/2,w,h);
  return a;
}
function wordsFor(g){
  let list=g.values[activeKey];
  if(activeKey==="author" && $("short").checked)list=list.map(([n,v])=>[n.split(",")[0]||n,v]);
  return list;
}
function angle(){
  return {horizontal:0,vertical:-Math.PI/2,diagonal:-Math.PI/6}[$("direction").value];
}
function inkLayer(photoCanvas,g,kind,colors,density){
  const a=surface(1800,2250),c=a.getContext("2d");
  const mosaic=kind==="mosaic",mask=kind==="silhouette";
  const size=kind==="type" ? 38-density*2.6+Math.max(0,4-density)*14 : (mosaic?62:65)-density*4;
  const list=mosaic?g.titles.map(t=>[t,1]):wordsFor(g);
  if(!list.length)return a;
  // Lay out complete words, then sample the photograph independently at
  // every glyph pixel. No photograph is painted under a typographic portrait.
  const detail=kind==="type"?+$("definition").value/100:0;
  const samples=list.slice(0,mosaic?list.length:350);
  function lettering(ctx,pt,pitch,stroke){
    ctx.save();
    ctx.translate(900,1125);ctx.rotate(angle());
    ctx.font="bold "+pt+"px "+$("font").value;
    ctx.textBaseline="middle";
    ctx.lineJoin="round";
    ctx.lineWidth=stroke||1;
    let j=0;
    const widths=samples.map(([s])=>Math.min(ctx.measureText(s).width,mosaic?480:580));
    for(let y=-1600;y<1600;y+=pitch){
      const stagger=(Math.round(y/pitch)*73)%211;
      for(let x=-2070+stagger;x<1500;){
        const i=j++%samples.length;
        const width=widths[i];
        ctx.strokeStyle=ctx.fillStyle=colors[i%colors.length];
        if(stroke)ctx.strokeText(samples[i][0],x,y,width);
        ctx.fillText(samples[i][0],x,y,width);
        x+=width+pt*.32;
      }
    }
    ctx.restore();
  }
  lettering(c,size,size*(mosaic?1.05:.92)-detail*size*.115,detail*size*.042);
  let micro,blur;
  if(detail){
    // A second, smaller type size adds ink in the shadows. The low-pass
    // reference controls local contrast only; neither raster is composited.
    const helper=surface(1800,2250).getContext("2d",{willReadFrequently:true});
    const pt=Math.max(7.5,size*.43);
    lettering(helper,pt,pt*.82,pt*.045);
    micro=helper.getImageData(0,0,1800,2250).data;
    helper.clearRect(0,0,1800,2250);
    helper.filter="blur(24px)";
    helper.drawImage(photoCanvas,0,0);
    blur=helper.getImageData(0,0,1800,2250).data;
  }
  const pixels=c.getImageData(0,0,1800,2250),out=pixels.data;
  const source=photoCanvas.getContext("2d").getImageData(0,0,1800,2250).data;
  const ink=colors[0].slice(1).match(/../g).map(n=>parseInt(n,16));
  // Inside opaque image bounds, avoid using the canvas margins as a mask.
  const hasAlpha=photoHasAlpha();
  // Robust black and white points keep high-key portraits legible.
  const histogram=new Uint32Array(256);
  let total=0;
  for(let i=0;i<source.length;i+=52){
    if(source[i+3]<128)continue;
    histogram[Math.round(.2126*source[i]+.7152*source[i+1]+.0722*source[i+2])]++;
    total++;
  }
  function percentile(q){
    let sum=0;
    for(let i=0;i<256;i++){sum+=histogram[i];if(sum>total*q)return i/255;}
    return 1;
  }
  const low=percentile(.035),high=percentile(.975),spread=high-low;
  const tones=Array.from({length:256},(_,n)=>{
    const light=n/255;
    const normalized=spread>.09 ? Math.min(1,Math.max(0,(light-low)/spread)):light;
    return Math.min(1,Math.pow(1-normalized,.68)*1.14+.07*(1-light));
  });
  for(let i=0;i<out.length;i+=4){
    if(!source[i+3] || (!out[i+3] && !micro?.[i+3])){out[i+3]=0;continue;}
    const light=(.2126*source[i]+.7152*source[i+1]+.0722*source[i+2])/255;
    const coverage=source[i+3]/255;
    if(detail){
      const base=(.2126*blur[i]+.7152*blur[i+1]+.0722*blur[i+2])/255;
      const luma=spread>.09?(light-low)/spread:light;
      const level=Math.max(0,Math.min(1,.5+(.5-luma)*1.32+(base-light)*1.35));
      const weight=tones[Math.round(255*light)]*(1-detail)+level*detail;
      const primary=out[i+3]/255*weight;
      const accent=micro[i+3]/255*detail*level*level;
      out[i+3]=255*coverage*(primary+(1-primary)*accent);
      for(let k=0;k<3;k++){
        const pigment=out[i+k]*.38*(1-weight)+ink[k]*weight;
        out[i+k]=pigment*(1-.54*detail);
      }
    }else if(mask){
      out[i+3]*=coverage*(hasAlpha?1:Math.min(1,Math.max(0,(.96-light)*12)));
    }else{
      const tone=tones[Math.round(255*light)];
      out[i+3]*=coverage*tone;
      for(let k=0;k<3;k++)out[i+k]=mosaic?source[i+k]*.24+ink[k]*.76:ink[k]*tone+out[i+k]*(1-tone)*.75;
    }
  }
  c.putImageData(pixels,0,0);
  return a;
}
let alphaImage=null,alphaValue=false;
function photoHasAlpha(){
  if(alphaImage===photo)return alphaValue;
  alphaImage=photo;
  const c=surface(64,64).getContext("2d");
  c.drawImage(photo,0,0,64,64);
  alphaValue=c.getImageData(0,0,64,64).data.some((v,i)=>i%4===3 && v<32);
  return alphaValue;
}
// Poster layouts share the studio's photo layer and ranked terms.
function poster(c,picture,list,kind,colors,density){
  const font=$("font").value;
  c.textBaseline="middle";
  if(kind==="rise"){
    stackLayers(c,false,picture,()=>{
      c.translate(1050,925);
      c.rotate(angle());
      c.textAlign="center";
      const rows=list.slice(0,6+density*2);
      const pitch=1440/Math.max(7,rows.length);
      rows.forEach(([term,n],i)=>{
        const size=pitch*(.64+.34*Math.sqrt(n/rows[0][1]));
        c.font=(i<3?"bold ":"")+size+"px "+font;
        c.fillStyle=colors[i%colors.length];
        c.fillText(term,i%2?90:-90,(i-(rows.length-1)/2)*pitch,1100);
      });
    },1050,925);
  }else if(kind==="split"){
    stackLayers(c,true,()=>{
      c.filter="grayscale(1) contrast(1.12)";
      picture();
    },()=>{
      c.fillStyle=colors[0];c.fillRect(900,0,900,2250);
      c.translate(1350,1180);
      c.rotate(angle());
      const rows=list.slice(0,3+density);
      const pitch=1970/Math.max(4,rows.length);
      c.textAlign="left";
      rows.forEach(([term],i)=>{
        c.font="bold "+pitch*.96+"px "+font;
        c.fillStyle=i%3===1?"#fff":i%3===2?"#ece5d6":($("palette").value==="sea"?"#ff996b":"#f2cb81");
        c.fillText(term,-407,(i-(rows.length-1)/2)*pitch,810);
      });
    },1350,1180);
  }else{
    const top=hasHeader()?164:0;
    const cy=(2250+top)/2;
    stackLayers(c,false,picture,()=>{
      // Fit the outer baseline and its glyphs before applying user layer transforms.
      const fit=(Math.min(900,2250-cy)-42)/1160;
      c.translate(900,cy);
      c.scale(fit,fit);
      c.rotate(angle());
      c.fillStyle=colors[2];c.beginPath();c.arc(0,0,576,0,2*Math.PI);c.fill();
      // Measure a complete line for each circle so the closing gap matches the others.
      const rings=2+Math.floor(density/2),pitch=505/rings;
      let index=0;
      for(let ring=0;ring<rings;ring++){
        const r=610+pitch*(ring+.5);
        c.font=(ring%2?"":"bold ")+pitch*.80+"px "+font;
        c.fillStyle=ring%2?"#fff": "#f7d89d";
        let line="";
        do{line+=list[index++%list.length][0]+"  ·  ";}while(c.measureText(line).width<2*Math.PI*r);
        const letters=Array.from(line),widths=letters.map(ch=>c.measureText(ch).width);
        const scale=2*Math.PI*r/widths.reduce((a,b)=>a+b,0);
        c.save();c.rotate(ring*.72);
        letters.forEach((ch,i)=>{
          const step=widths[i]*scale/r;
          c.rotate(step/2);c.save();c.translate(0,-r);c.scale(scale,1);
          c.fillText(ch,-widths[i]/2,0);c.restore();c.rotate(step/2);
        });
        c.restore();
      }
    },900,cy);
  }
}

function paintTechnique(canvas,g,chart){
  const kind=$("technique").value,colors=inks[$("palette").value],density=+$("density").value;
  const c=canvas.getContext("2d");
  // The fixed circular and strip masks use the original 4:5 coordinates.
  const fixed=kind==="stars" || kind==="fracture";
  const scale=Math.min(canvas.width/1800,canvas.height/2250);
  const padX=fixed?0:Math.max(0,Math.ceil(canvas.width/scale/2-900));
  const padY=fixed?0:Math.max(0,Math.ceil(canvas.height/scale/2-1125));
  let source;
  const picture=()=>c.drawImage(source??=photoLayer(false,padX,padY),-padX,-padY);
  c.save();
  const base=kind==="split"?colors[2]:kind==="rings"?colors[0]:
    kind==="stars"?($("palette").value==="mono"?"#f7f7f7":"#f1f5f1"):"white";
  paperContext(c,base);

  if(["rise","split","rings"].includes(kind)){
    const list=wordsFor(g);
    if(list.length)poster(c,picture,list,kind,colors,density);
  }else if(["type","silhouette","mosaic"].includes(kind)){
    stackLayers(c,true,picture,()=>{
      if(!c.globalAlpha)return;
      // Moving the photo or rotating the lettering does not change the ink mask.
      // preparePortrait and applyBackground clear art when the data or photo changes.
      const key=[kind,activeKey,density,$("definition").value,$("short").checked,
        $("textZoom").value,$("font").value,$("direction").value,$("palette").value].join("|");
      if(art.mask?.group!==g || art.mask.key!==key){
        art.mask={group:g,key,image:inkLayer(photoLayer(true),g,kind,colors,density)};
      }
      c.drawImage(art.mask.image,0,0);
    });
  }else if(kind==="double"){
    stackLayers(c,true,picture,()=>{
      c.translate(900,1180);c.rotate(angle());
      if($("mode").selectedIndex===1){
        if($("layerOrder").value==="auto"){c.globalAlpha*=.9;c.globalCompositeOperation="multiply";}
        c.drawImage(cloudArt(wordsFor(g),1680,1850),-840,-925);
      }else{
        if($("layerOrder").value==="auto")c.globalAlpha*=.76;
        c.drawImage(chart,0,73,1200,470,-870,-341,1740,682);
      }
    },900,1180);
  }else if(kind==="stars"){
    stackLayers(c,true,()=>{
      c.beginPath();c.arc(900,1170,475,0,Math.PI*2);c.clip();
      c.drawImage(source??=photoLayer(),90,540,1620,2025);
    },()=>{
      const stars=wordsFor(g).slice(0,6+density*2);
      c.textAlign="center";
      c.strokeStyle=colors[1];c.lineWidth=2;
      c.beginPath();c.ellipse(900,1170,650,800,0,0,Math.PI*2);c.stroke();
      for(const [i,[name,n]] of stars.entries()){
        const a=2*Math.PI*i/stars.length-Math.PI/2;
        const u=900+650*Math.cos(a),v=1170+800*Math.sin(a);
        c.fillStyle=colors[i%colors.length];c.beginPath();c.arc(u,v,10+30*Math.sqrt(n/stars[0][1]),0,Math.PI*2);c.fill();
        c.save();c.translate(u,v+79);c.rotate(angle());
        c.font="bold 39px "+$("font").value;c.lineWidth=10;c.strokeStyle=$("palette").value==="mono"?"#f7f7f7":"#f1f5f1";
        c.strokeText(name,0,0,355);c.fillText(name,0,0,355);c.restore();
      }
    },900,1170);
  }else if(kind==="fracture"){
    const start=fractureStart(),periods=groups.slice(start,start+5),w=1800/periods.length;
    function strips(draw){
      for(let i=0;i<periods.length;i++){
        c.save();c.translate(i*w,0);
        c.beginPath();c.rect(0,0,w-6,2250);c.clip();
        c.fillStyle=colors[i%colors.length];
        draw(i);
        c.restore();
      }
    }
    stackLayers(c,true,()=>strips(i=>{
      c.drawImage(source??=photoLayer(),-i*w,(i%2?1:-1)*38);
      c.globalAlpha*=.18;c.fillRect(0,0,w,2250);
    }),()=>strips(i=>{
      const part=periods[i];
      c.globalAlpha*=.94;c.fillRect(0,1590,w,660);c.fillStyle="white";c.textAlign="center";
      c.font="bold 46px "+$("font").value;c.fillText(part.label,w/2,1670,w-32);
      c.translate(w/2,1935);c.rotate(angle());
      const terms=wordsFor(part).slice(0,density+1);
      c.font="34px "+$("font").value;
      terms.forEach(([t,n],j)=>c.fillText(t+" · "+n,0,-175+j*420/terms.length,w-36));
    }),900,1920);
  }
  c.restore();
  c.save();paperContext(c);
  const label=kind==="fracture"?fields[activeKey]+" · Trayectoria":(kind==="mosaic"?"Títulos":fields[activeKey])+" · "+g.label;
  signature(c,label);c.restore();
}
let page=0;
function showPage(){
  const count=Math.ceil(groups.length/4);
  page=Math.min(Math.max(page,0),count-1);
  const batch=groups.slice(page*4,page*4+4);
  const strip=$("strip");
  strip.width=600*batch.length;strip.height=820;
  const c=strip.getContext("2d");
  c.fillStyle="#151515";c.fillRect(0,0,strip.width,820);
  batch.forEach((g,i)=>{
    const rows=g.values[activeKey];
    if(rows.length)c.drawImage(periodPicture(g,600,750),i*600,0);
    c.fillStyle="white";c.textAlign="center";c.font="27px system-ui";
    c.fillText(g.label+(rows.length?"":" · Sin valores"),i*600+300,794);
  });
  $("pageInfo").textContent="Página "+(page+1)+" de "+count;
  $("previousPage").disabled=page===0;$("nextPage").disabled=page===count-1;
}
function initTech(){
  initFilm();
  for(const id of ["technique","font","palette","direction","density"])$(id).onchange=()=>{
    if(id==="technique"){
      originalLayers={};
      if(inkTechnique() && $("layerOrder").value!=="auto")$("overlayPhoto").checked=true;
    }
    syncPickers();art={};paintStudio();
  };
  $("previousPage").onclick=()=>{page--;showPage();};
  $("nextPage").onclick=()=>{page++;showPage();};
  $("seriesSave").onclick=async()=>{
    try{await bridge.save("png",$("strip").toDataURL().split(",")[1],true,"BR-Serie");}
    catch(e){$("photoStatus").textContent=e.message;}
  };
}
