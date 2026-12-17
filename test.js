const assert=require("node:assert/strict");
const fs=require("node:fs");
const markup=fs.readFileSync(__dirname+"/src/index.xhtml","utf8");
const ids=[...markup.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
const controls=new Set(ids);
assert.equal(controls.size,ids.length,"Hay identificadores repetidos en el panel");
for(const [,refs] of markup.matchAll(/aria-(?:controls|labelledby|describedby)="([^"]+)"/g)){
  for(const ref of refs.split(/\s+/))assert.ok(controls.has(ref),"Falta el destino accesible "+ref);
}
for(const [,file] of markup.matchAll(/<script\b[^>]*src="([^"]+)"/g)){
  assert.ok(fs.existsSync(__dirname+"/src/"+file),"Falta el script "+file);
}
console.log("Identificadores, referencias accesibles y scripts del panel correctos");
const {analyze,csv}=require("./src/analysis");
const data={collections:[{id:1},{id:2,parent:1}],rows:
  [2014,2015,2018,2020,2025,""].map((year,i)=>({
    added:[String(year)],published:["1981"],type:[i%2?"Libro":"Tesis"],
    author:["Sol","Sol","Luna"],place:[""],tag:["=1+1","a,b"],
    collections:i===0?[1,2]:[2]
  }))};
const all=analyze(data,{});
assert.equal(all[0].count,6);
assert.deepEqual(all[0].values.author,[["Luna",6],["Sol",6]]);
assert.equal(all[0].missing.place,6);
assert.equal(analyze(data,{collections:[1],nested:false})[0].count,1);
assert.equal(analyze(data,{collections:[1,2]})[0].count,6);
assert.equal(analyze(data,{collections:[1],types:["Libro"]})[0].count,3);
assert.equal(analyze(data,{from:2015,to:2018})[0].count,2);
assert.deepEqual(analyze(data,{step:10}).map(g=>g.count),[1,3,2]);
assert.deepEqual(analyze(data,{step:5}).map(g=>g.count),[1,1,2,1,1]);
assert.deepEqual(analyze(data,{step:3,from:2014,to:2020}).map(g=>g.label),["2014–2016","2017–2019","2020"]);
assert.equal(analyze(data,{step:1}).length,6);
assert.equal(analyze(data,{from:2030}).length,0);
assert.match(csv(all,"tag"),/"'=1\+1"/);
assert.match(csv(all,"tag"),/"a,b"/);
const {withoutAuthors}=require("./src/analysis");
const filtered=withoutAuthors(analyze(data,{step:5}),new Set(["Sol"]));
assert.ok(filtered.every(g=>g.values.author.length===1 && g.values.author[0][0]==="Luna"));
assert.doesNotMatch(csv(filtered,"author"),/Sol/);
assert.equal(csv(filtered,"type"),csv(analyze(data,{step:5}),"type"));
assert.equal(withoutAuthors(all,new Set(["Sol","Luna"]))[0].values.author.length,0);
assert.equal(all[0].values.author.length,2);
assert.ok(filtered.every(g=>g.missing.author===0 && g.values.author[0][1]===g.count));
console.log("19 comprobaciones correctas");
const {visibleGroups,compareCounts}=require("./src/analysis");
const fixture={collections:[],rows:[
  {...data.rows[0],title:"Libro A",author:["A, B","A, Beatriz","Taller"],single:[false,false,true],tag:["TIC","Tecnología","auto"],automatic:["auto"]},
  {...data.rows[1],title:"Libro B",author:["A, B"],tag:["TIC"]},
  {...data.rows[2],title:"Libro C",author:[],tag:[],published:[""]}
]};
const unchanged=JSON.stringify(fixture);
const rules={author:[["A, B","A, Beatriz"]],tag:[["TIC","Tecnología"]],manual:true,skipSingle:true};
const clean=analyze(fixture,{rules});
assert.deepEqual(clean[0].values.author,[["A, Beatriz",2]]);
assert.deepEqual(clean[0].values.tag,[["Tecnología",2]]);
assert.equal(clean[0].missing.author,1);
assert.equal(clean[0].missing.tag,1);
assert.equal(clean[0].missing.gap,1);
assert.deepEqual(clean[0].values.gap,[["33",1],["34",1]]);
assert.equal(clean[0].incomplete.length,3);
assert.deepEqual(clean[0].titles,["Libro A","Libro B","Libro C"]);
assert.deepEqual(analyze({...fixture,rows:[...fixture.rows].reverse()},{rules})[0].titles,clean[0].titles);
assert.deepEqual(analyze(fixture,{rules:{skipPersonal:true}})[0].values.author,[["Taller",1]]);
assert.equal(visibleGroups(clean,new Set(),3)[0].values.author.length,0);
assert.equal(visibleGroups(clean,new Set(["A, Beatriz"]),1)[0].values.author.length,0);
assert.equal(JSON.stringify(fixture),unchanged);
const comparison=compareCounts({count:10,rows:[["A",2],["B",5]]},{count:20,rows:[["A",4],["C",5]]});
assert.deepEqual(comparison,[["B",5,0,-50],["C",0,5,25],["A",2,4,0]]);
console.log("14 comprobaciones adicionales correctas");
const segment=require("./src/segment.js");
const model=require("node:fs").readFileSync(__dirname+"/src/model/selfie.tflite");
assert.equal(require("node:crypto").createHash("sha256").update(model).digest("hex"),
 "191ac9529ae506ee0beefa6b2c945a172dab9d07d1e802a290a4e4038226658b");
const blank=segment(model.buffer.slice(model.byteOffset,model.byteOffset+model.length),new Uint8Array(256*256*4).fill(255));
assert.equal(blank.length,256*256);
assert.ok(blank.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
assert.ok(blank.filter(v=>v>.5).length<blank.length*.01);
console.log("Modelo local y detección sin persona correctos");

// Chart output uses the same geometry for the canvas and editable SVG.
const sandbox={};
require("node:vm").runInNewContext(require("node:fs").readFileSync(__dirname+"/src/chart.js","utf8"),sandbox);
function vector(mode,content,background="transparent"){
  const svg=[];
  const ctx={fillRect(){},fillText(){},measureText(){return {width:120};},
    beginPath(){},moveTo(){},arc(){},closePath(){},fill(){},stroke(){}};
  sandbox.draw({getContext:()=>ctx},mode===3?[["2001",2],["2002",1]]:[["A & <B>",2],["C",1]],
    mode,"Prueba",3,{content,background,svg});
  return svg.join("");
}
for(const mode of [0,1,2,3]){
  assert.match(vector(mode,"all"),/Prueba/);
  assert.doesNotMatch(vector(mode,"body"),/Prueba|Biblio-retratos|height="590"/);
  assert.match(vector(mode,"body","#4F9CA3"),/height="590"/);
  assert.equal(vector(mode,"art").includes("<text"),mode===1);
}
assert.match(vector(1,"art"),/A &amp; &lt;B&gt;/);
assert.match(vector(2,"art"),/<path/);
assert.doesNotMatch(vector(2,"art"),/stroke="white"/);
console.log("Exportación de las cuatro gráficas y escape SVG correctos");

const extra={layerIds:[],fields:{author:"Autoría"},Blob};
async function testArchive(){
  const work={name:"Prueba",png:"data:image/png;base64,AA==",settings:{values:{}},snapshot:{key:"author",rows:[]}};
  const records={valid:JSON.stringify(work),broken:"{",partial:JSON.stringify({...work,snapshot:null})};
  const gallery={fields:extra.fields,bridge:{archive:async(_,id)=>records[id]}};
  require("node:vm").runInNewContext(fs.readFileSync(__dirname+"/src/shelf.js","utf8"),gallery);
  await assert.rejects(gallery.getWork("broken"),{name:"SyntaxError"});
  await assert.rejects(gallery.getWork("partial"),/incompleta/);
  assert.equal((await gallery.getWork("valid")).name,work.name);
  console.log("Lectura de obras válidas, incompletas y con JSON dañado comprobada");
}
testArchive().catch(e=>{console.error(e);process.exitCode=1;});
for(const file of ["research","timeline"]){
  require("node:vm").runInNewContext(require("node:fs").readFileSync(__dirname+"/src/"+file+".js","utf8"),extra);
}
const older={start:2018,label:"2018",values:{author:[["Uno",1]]},count:1};
const recent={start:2020,label:"2020",values:{author:[["Dos",3]],tag:[["Arte",1]]},count:4,missing:{author:1}};
const prompts=extra.reflectionQuestions(recent,"author",[older,recent]).join(" ");
for(const word of ["Dos","3 de 4","2018","Arte","Falta el dato"])assert.ok(prompts.includes(word));
assert.equal(extra.reflectionQuestions(null,"author",[]).length,1);
assert.match(extra.representation({technique:"mosaic"},true),/títulos/);
const gif=extra.gifWriter(2,1,2);
gif.frame([255,255,255,255,0,0,0,255]);
gif.frame([0,0,0,255,255,255,255,255]);
gif.finish().then(buffer=>{
  const bytes=Buffer.from(buffer);
  assert.equal(bytes.subarray(0,6).toString(),"GIF89a");
  assert.equal(bytes.readUInt16LE(6),2);
  assert.equal(bytes.at(-1),59);
  assert.equal(bytes.toString("hex").split("21f90404c800").length,3);
  console.log("Preguntas, metodología y estructura GIF correctas");
}).catch(e=>{console.error(e);process.exitCode=1;});

async function testLibraryStartup(){
  const source=fs.readFileSync(__dirname+"/src/bootstrap.js","utf8");
  for(const [readyAfter,ids,expectedWaits] of [
    [0,[3],0],[4,[3],4],[20,[3],20],[21,[3],20],[0,[],20],[0,[3,4],0]
  ]){
    let waits=0,reads=0;
    const context={Zotero:{
      getActiveZoteroPane:()=>({getSelectedLibraryIDs:()=>waits<readyAfter?[]:ids}),
      Promise:{delay:async ms=>{assert.equal(ms,50);waits++;assert.ok(waits<=20);}},
      Libraries:{get:id=>{
        reads++;
        assert.equal(id,3);
        return {name:"Prueba",waitForDataLoad:async()=>{}};
      }},
      Collections:{getByLibrary:()=>[]},Items:{getAll:async()=>[]}
    }};
    require("node:vm").runInNewContext(source,context);
    const valid=ids.length===1 && readyAfter<=20;
    if(valid)assert.equal(JSON.parse(await context.readLibrary()).id,3);
    else await assert.rejects(context.readLibrary(),/Selecciona una sola biblioteca/);
    assert.equal(waits,expectedWaits);
    assert.equal(reads,valid?1:0);
  }
  console.log("Seis escenarios de selección al iniciar Zotero correctos");
}
testLibraryStartup().catch(e=>{console.error(e);process.exitCode=1;});

// Regression checks for the display layer, independent of a live Zotero profile.
const vm=require("node:vm");
const runFile=(name,context)=>vm.runInNewContext(fs.readFileSync(__dirname+"/src/"+name+".js","utf8"),context);
const manifest=require("./src/manifest.json");
const config=manifest.applications.zotero;
assert.equal(config.update_url,"https://raw.githubusercontent.com/tmarquez-mx/biblio-retratos/main/updates.json");
const release=require("./updates.json").addons[config.id].updates[0];
assert.equal(release.update_link,"https://github.com/tmarquez-mx/biblio-retratos/releases/download/zotero-v"+release.version+"/Biblio-retratos-"+release.version+".xpi");
assert.match(release.update_hash,/^sha256:[0-9a-f]{64}$/);
assert.equal(release.applications.zotero.strict_max_version,config.strict_max_version);
assert.match(sandbox.periodSummary({count:3,values:{author:[["Ana",2],["Juan",1]]},missing:{author:1}},"author"),
  /3 referencias · 2 nombres distintos · 3 ocurrencias visibles · 1 referencia sin dato en origen/);
assert.match(vector(1,"art","#111111"),/fill="#ffffff"/);
assert.doesNotMatch(vector(1,"art","white"),/fill="#(?:d3d3d3|b7b7b7|a0a0a0|888888)"/);
let options,dialog;
const bootstrap={
  Zotero:{getMainWindow:()=>({screen:{availWidth:1024,availHeight:720},
    openDialog:(_url,_name,flags)=>{options=flags;}})},
  Components:{interfaces:{nsIPromptService:{BUTTON_POS_0:1,BUTTON_POS_1:256,BUTTON_TITLE_IS_STRING:127,BUTTON_POS_1_DEFAULT:16777216}}},
  Services:{prompt:{confirmEx(...args){dialog=args;return 1;}}}
};
runFile("bootstrap",bootstrap);
bootstrap.openPanel();
assert.match(options,/width=972,height=648/);
assert.equal(bootstrap.confirmAction("¿Eliminar?","Eliminar"),false);
assert.equal(dialog[1],"Biblio-retratos");
assert.equal(dialog[5],"Cancelar");
assert.ok(dialog[3]&16777216);
assert.equal(bootstrap.pngName("BR-Fotografia-sin-fondo"),"BR-Fotografia-sin-fondo.png");
assert.equal(bootstrap.pngName("Año: 01.png"),"Año_ 01.png");
const bg={};
runFile("background",bg);
const mask=new Float32Array(256*256);
mask[255]=.3;mask[256]=1;mask[257]=.99;
bg.refineEdges(mask,new Uint8ClampedArray(mask.length*4));
assert.ok(mask[255]<.10);
assert.equal(mask[256],1);
assert.ok(mask[257]>.98);
console.log("Actualizaciones, recuentos visibles, contraste, ventana, confirmación y máscara correctos");
