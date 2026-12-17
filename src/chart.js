function quantity(n,one,many=one+"s") {
  return n+" "+(n===1?one:many);
}
const units={
  author:["nombre distinto","nombres distintos"],place:["lugar distinto","lugares distintos"],
  published:["año distinto","años distintos"],added:["año distinto","años distintos"],
  tag:["palabra clave distinta","palabras clave distintas"],gap:["intervalo distinto","intervalos distintos"],
  type:["tipo de elemento","tipos de elemento"]
};

function periodSummary(g,key){
  const rows=g.values[key], mentions=rows.reduce((sum,[,n])=>sum+n,0);
  return [
    quantity(g.count,"referencia"),
    quantity(rows.length,...units[key]),
    quantity(mentions,"ocurrencia visible","ocurrencias visibles"),
    quantity(g.missing[key],"referencia")+" sin dato en origen"
  ].join(" · ");
}

function draw(canvas,rows,mode,title,count,{background="white",content="all",svg=null}={}) {
  const c=canvas.getContext("2d");
  const palette=["#121212","#4f9ca3","#424242","#bccdcd","#18585e","#969696","#313b3c","#dbdbdb","#666666"];
  const cloud=["#111111","#21646a","#393939","#595959","#134b51","#666666"];
  let contrast;
  if(/^#[0-9a-f]{6}$/i.test(background)){
    const [r,g,b]=background.slice(1).match(/../g).map(hex=>{
      const v=parseInt(hex,16)/255;
      return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
    });
    const light=.2126*r+.7152*g+.0722*b;
    if(light<.78)contrast=light<.18?"#ffffff":"#000000";
  }
  function rect(x,y,w,h){
    c.fillRect(x,y,w,h);
    svg?.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c.fillStyle}"/>`);
  }
  if(background!=="transparent"){c.fillStyle=background;rect(0,0,1200,590);}
  const shapes=content==="art" && mode!==1;
  c.textBaseline="middle";
  function label(text,x,y,size=23,color="#161616",width=1100) {
    if(shapes)return;
    color=contrast||color;
    c.font=size+"px system-ui";
    c.fillStyle=color;
    c.fillText(text,x,y,width);
    if(svg){
      const fit=c.measureText(text).width>width?` textLength="${width}" lengthAdjust="spacingAndGlyphs"`:"";
      const safe=String(text).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
      svg.push(`<text x="${x}" y="${y}" font-family="system-ui, sans-serif" font-size="${size}" fill="${color}" dominant-baseline="central"${fit}>${safe}</text>`);
    }
  }
  if(content==="all")label(title,24,39,32);
  if(content==="all")label(quantity(count,"referencia"),925,39,23,"#505050",245);
  let shown=0;
  if(mode===0) {
    for(const [name,n] of rows.slice(0,10)) {
      const y=105+shown*45,w=620*n/rows[0][1];
      label(name,24,y,23,"#151515",390);
      c.fillStyle=contrast||(shown?"#464646":"#080808");
      rect(435,y-13,Math.max(2,w),26);
      label(n,450+w,y,22);
      shown++;
    }
  } else if(mode===1) {
    const boxes=[];
    for(const [name,n] of rows.slice(0,100)) {
      let size=19+60*Math.sqrt(n/rows[0][1]);
      c.font=size+"px system-ui";
      const w=Math.min(900,c.measureText(name).width)+12,h=size*1.24;
      for(let k=0;k<4500;k++) {
        const x=600+Math.cos(k*.19)*k*.16,y=308+Math.sin(k*.19)*k*.08;
        if(x-w/2<12 || x+w/2>1188 || y-h/2<74 || y+h/2>543) continue;
        if(boxes.some(b=>Math.abs(b.x-x)*2<w+b.w && Math.abs(b.y-y)*2<h+b.h)) continue;
        boxes.push({x,y,w,h});
        label(name,x-w/2+6,y,size,cloud[shown++%cloud.length],w-12);
        break;
      }
    }
  } else if(mode===2) {
    const total=rows.reduce((s,r)=>s+r[1],0);
    const list=rows.slice(0,8);
    if(rows.length>8) list.push(["Resto de valores",total-list.reduce((s,r)=>s+r[1],0)]);
    let angle=-Math.PI/2;
    list.forEach(([name,n],i)=>{
      const end=angle+n/total*2*Math.PI;
      c.fillStyle=palette[i];
      const cx=shapes?600:280;
      c.beginPath();c.moveTo(cx,310);c.arc(cx,310,217,angle,end);c.closePath();c.fill();
      if(background==="white"){c.strokeStyle="white";c.lineWidth=2;c.stroke();}
      if(svg){
        const point=a=>(cx+217*Math.cos(a))+" "+(310+217*Math.sin(a));
        const shape=list.length===1?`circle cx="${cx}" cy="310" r="217"`:
          `path d="M${cx} 310 L${point(angle)} A217 217 0 ${end-angle>Math.PI?1:0} 1 ${point(end)} Z"`;
        svg.push(`<${shape} fill="${c.fillStyle}" stroke="${background==="white"?"white":"none"}" stroke-width="2"/>`);
      }
      if(!shapes)rect(560,111+i*46,22,22);
      label(name,600,122+i*46,22,"#161616",408);
      label((100*n/total).toFixed(1)+" %",1040,122+i*46);
      angle=end;
    });
    shown=Math.min(rows.length,8);
  } else {
    const ordered=[...rows].sort((a,b)=>a[0]-b[0]);
    const first=+ordered[0][0],last=+ordered.at(-1)[0],max=rows[0][1];
    const X=y=>first===last?600:100+1010*(y-first)/(last-first);
    for(const n of new Set([0,Math.round(max/2),max])) {
      const y=475-375*n/max;
      c.fillStyle="#dddddd"; if(!shapes)rect(90,y,1040,2); label(n,8,y,20,"#161616",75);
    }
    const ticks=Math.min(10,last-first);
    for(let i=0;i<=ticks;i++) {
      const year=first+Math.round((last-first)*i/(ticks||1));
      label(year,X(year)-22,511,21);
    }
    for(const [year,n] of ordered) {
      const w=Math.min(42,Math.max(2,820/(last-first+1)));
      c.fillStyle=contrast||"#171717"; rect(X(year)-w/2,475-375*n/max,w,375*n/max);
    }
    shown=rows.length;
  }
  const note=mode===2?"Porcentaje de menciones"+(rows.length>8?" · 8 valores y resto":""):
    shown+" de "+quantity(rows.length,"valor","valores");
  if(content==="all")label("Biblio-retratos    /    "+note,24,563,20,"#525252");
}
