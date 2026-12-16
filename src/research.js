let aliases=[],reference=null,activeGroup,activeKey,delta=[],diffOffset=0;
const settingsIds=["from","to","step","years","nested","minimum","skipSingle","skipPersonal","manual","field","mode","signature","legend","short","technique","direction","density","font","palette","autoCut","definition","paperShape","artBg","artTint",...layerIds];
function node(tag,text) {
  const n=document.createElement(tag);
  if(text!==undefined)n.textContent=text;
  return n;
}
function action(text,fn) {
  const b=node("button",text);
  b.onclick=fn;
  return b;
}
function controlValues(ids){
  const values={};
  for(const id of ids){
    const field=$(id);
    values[id]=field.type==="checkbox"?field.checked:field.value;
  }
  return values;
}
function settings(){
  return {values:controlValues(settingsIds),aliases,excluded:[...excludedAuthors],layout,types:selected("types"),
    collections:selected("collections"),period:activeGroup?.label,library:data.id};
}
function rules(){
  const pairs=kind=>aliases.filter(a=>a.kind===kind).flatMap(a=>a.names.map(n=>[n,a.target]));
  return {author:pairs("author"),tag:pairs("tag"),skipSingle:$("skipSingle").checked,
    skipPersonal:$("skipPersonal").checked,manual:$("manual").checked};
}
function resetRules(){
  aliases=[];
  $("minimum").value=1;
  for(const id of ["skipSingle","skipPersonal","manual"])$(id).checked=false;
  $("kind").value="author";
  renderRules();
}
function renderRules(){
  $("rules").replaceChildren();
  for(const rule of aliases){
    const line=node("div",fields[rule.kind]+" · "+rule.names.join(" / ")+" → "+rule.target+" ");
    line.append(action("Deshacer",()=>{
      aliases=aliases.filter(a=>a!==rule);
      renderRules();query();
    }));
    $("rules").append(line);
  }
  $("findVariant").value=$("canonical").value=$("mergeStatus").textContent="";
  variantNames.clear();variantList.load([]);
  if($("clean").open)variants();
}
function variants(){
  const key=$("kind").value;
  const terms=[...new Set(data.rows.flatMap(r=>r[key]).map(v=>v.trim()).filter(Boolean))].sort(new Intl.Collator("es").compare);
  variantList.load(terms.map(t=>[t,t]));
}
function merge(){
  const names=[...variantNames],kind=$("kind").value,target=$("canonical").value.trim();
  const conflicts=aliases.some(a=>a.kind===kind && (variantNames.has(a.target)||a.names.some(n=>variantNames.has(n)||n===target)));
  if(!names.length || !target || conflicts){
    $("mergeStatus").textContent=conflicts?"Deshaz la agrupación anterior para cambiar sus variantes.":"Marca variantes y escribe el nombre común.";
    return;
  }
  if(kind==="author" && (excludedAuthors.has(target)||names.some(n=>excludedAuthors.has(n)))){
    $("mergeStatus").textContent="Vuelve a incluir esos nombres en Autoría antes de agruparlos.";return;
  }
  aliases.push({kind,names,target});
  renderRules();query();
}
function collectionNames(){
  return [...$("collections").querySelectorAll("input:checked")].map(b=>b.parentNode.textContent.trim()).join(", ")||"Toda la biblioteca";
}
function snapshot(){
  return {key:activeKey,rows:activeGroup.values[activeKey],count:activeGroup.count,
    label:[data.name,collectionNames(),selected("types").join(", ")||"Todos los tipos",activeGroup.label].join(" · ")};
}
function moreDifferences(){
  const fragment=document.createDocumentFragment();
  for(const [name,a,b,diff] of delta.slice(diffOffset,diffOffset+100)){
    const tr=node("tr");
    for(const value of [name,a,b,diff.toLocaleString("es-MX",{maximumFractionDigits:2,signDisplay:"exceptZero"})])tr.append(node("td",value));
    fragment.append(tr);
  }
  $("diff").append(fragment);
  diffOffset=Math.min(delta.length,diffOffset+100);
  $("moreDiff").textContent=diffOffset+" de "+delta.length+" valores. Cambio = 100 × (frecuencia B / registros B − frecuencia A / registros A).";
  $("nextDiff").hidden=diffOffset>=delta.length;
}
function comparison(){
  $("pin").disabled=!activeGroup;
  $("unpin").disabled=!reference;
  $("diff").replaceChildren();
  $("nextDiff").hidden=true;
  $("moreDiff").textContent="";
  const a=reference,b=activeGroup && snapshot();
  $("diffInfo").textContent=a?"A · "+a.label+" ("+a.count+")":"Selecciona una consulta para empezar.";
  if(!a || !b)return;
  if(a.key!==b.key){$("diffInfo").textContent+=" · Vuelve al campo "+fields[a.key]+" para comparar.";return;}
  delta=compareCounts(a,b);diffOffset=0;
  const both=delta.filter(([,x,y])=>x&&y).length;
  $("diffInfo").textContent+="\nB · "+b.label+" ("+b.count+")\n"+both+" compartidos · "+(a.rows.length-both)+" solo en A · "+(b.rows.length-both)+" solo en B";
  moreDifferences();
}
function reflectionQuestions(g,key,periods){
  const rows=g?.values[key];
  if(!rows?.length)return ["¿Qué cambiarías en los filtros o en los metadatos para explorar este campo?"];
  const [term,n]=rows[0],questions=[
    "«"+term+"» aparece en "+n+" de "+g.count+" registros de "+g.label+". ¿Qué lugar ocupa en tu investigación?",
    "¿Qué lecturas importantes para tu trabajo quedan fuera de esta selección?"
  ];
  const before=periods.slice(0,periods.indexOf(g)).reverse().find(p=>p.start && p.values[key].length);
  if(before && g.start){
    const previous=new Map(before.values[key]).get(term);
    questions.push((previous?"En "+before.label+", «"+term+"» aparece en "+previous+" de "+before.count+" registros.":
      "En "+before.label+", «"+term+"» no figura entre los valores visibles con estos filtros.")+
      " ¿Qué cambia o se mantiene en "+g.label+"?");
  }
  if(g.missing[key])questions.push("Falta el dato de "+fields[key].toLowerCase()+" en "+g.missing[key]+" registros. ¿Cómo podría afectar tu interpretación?");
  const tags=g.values.tag?.slice(0,3).map(([term])=>term);
  if(tags?.length)questions.push("¿Cómo se relacionan las etiquetas «"+tags.join("», «")+"» con tu pregunta de investigación?");
  if(key==="author" || key==="tag")questions.push("¿Qué corrientes o perspectivas reconoces en estos "+(key==="author"?"nombres":"términos")+"? ¿Cuáles quieres explorar?");
  return questions;
}
function representation(v,portrait){
  const graph={
    "Barras":"Hasta 10 valores ordenados por frecuencia. La longitud es proporcional al recuento.",
    "Nube de palabras":"El tamaño depende de la frecuencia. El espacio limita las palabras visibles.",
    "Circular":"Porcentajes sobre el total de menciones visibles. Se agrupan los valores posteriores al octavo.",
    "Línea de tiempo":"Posición por año o intervalo y altura por frecuencia."
  }[v.mode];
  if(!portrait || ["classic","double"].includes(v.technique))return graph||"Frecuencias de los valores visibles.";
  if(v.technique==="rise")return "Orden por frecuencia descendente. El tamaño de los términos aumenta con la frecuencia.";
  if(v.technique==="mosaic")return "Se repiten los títulos del periodo en orden alfabético, sin aplicarles el umbral de frecuencia.";
  if(v.technique==="fracture")return "Cada franja muestra un periodo y sus valores principales. Los recuentos de esta ficha corresponden a la selección activa.";
  if(v.technique==="stars")return "El tamaño de los puntos aumenta con la frecuencia. Su posición es compositiva.";
  if(["type","silhouette","rings"].includes(v.technique))return "Las palabras se repiten para formar la imagen. La repetición gráfica no expresa frecuencia.";
  return "Selección por frecuencia descendente. La densidad limita el número de términos.";
}

function cardText(date=new Date().toISOString(), portrait=false){
  if(!activeGroup)return "Sin registros.";
  const g=activeGroup,v=controlValues(settingsIds);
  return [
    "Biblio-retratos "+(bridge.version||"en desarrollo")+" · "+new Date(date).toLocaleString("es-MX"),
    data.name+" · "+collectionNames()+(v.nested?" · Incluye subcolecciones":" · Solo selección directa"),
    "Universo · "+data.rows.length+" referencias bibliográficas regulares, sin adjuntos, notas ni papelera. Tras los filtros de colección, tipo y fecha · "+groups.reduce((n,p)=>n+p.count,0)+".",
    "Tipos · "+(selected("types").join(", ")||"Todos"),
    "Adición · "+(v.from||"inicio")+" a "+(v.to||"fin")+" · "+(v.step==="0"?"sin agrupar":v.step==="1"?"anual":"cada "+(v.step==="-1"?v.years:v.step)+" años")+" · Selección "+g.label,
    fields[activeKey]+" · "+v.mode+" · "+g.count+" registros · "+g.values[activeKey].length+" valores visibles",
    "Frecuencia mínima · "+v.minimum,
    "Omitidos · "+([v.skipPersonal&&"nombres en dos campos",v.skipSingle&&"nombres de un campo",v.manual&&"etiquetas automáticas",...excludedAuthors].filter(Boolean).join(", ")||"Ninguno"),
    "Equivalencias · "+(aliases.map(a=>fields[a.kind]+" "+a.names.join(" / ")+" → "+a.target).join(" · ")||"Ninguna"),
    "Sin dato en origen · "+Object.keys(fields).filter(k=>k!=="gap").map(k=>fields[k]+" "+g.missing[k]).join(" · "),
    portrait ? [$("technique").selectedOptions[0].textContent,v.paperShape,"fondo "+(v.artBg==="color"?v.artTint:$("artBg").selectedOptions[0].textContent),v.signature,backgroundDescription(),v.technique==="type" && "definición "+v.definition,v.font,$("palette").selectedOptions[0].textContent,v.direction,v.legend?"con leyenda":"sin leyenda",v.short && activeKey==="author" && !$("shortLabel").hidden && "solo apellidos","densidad "+v.density,$("layerOrder").selectedOptions[0].textContent,
    !inkTechnique() || v.overlayPhoto ? "foto "+v.zoom+"%, opacidad "+v.opacity+"%, rotación "+v.photoRotation+"°, posición "+v.dx+", "+v.dy : "sin foto superpuesta",
    "texto "+v.textZoom+"%, opacidad "+v.textOpacity+"%, rotación "+v.textRotation+"°, posición "+v.tx+", "+v.ty,v.technique==="classic" && layouts[layout].label,v.technique==="fracture" && "Periodos "+groups.slice(fractureStart(),fractureStart()+5).map(p=>p.label).join(", "),v.technique==="mosaic"&&"Se utilizan los títulos de las referencias"].filter(Boolean).join(" · "):"",
    "Recuento · Cada referencia aporta una mención por valor distinto. Los filtros de frecuencia y las exclusiones ocultan valores y conservan el total de referencias.",
    activeKey==="author" && "Autoría · Se usa el rol principal de creador de cada tipo de documento.",
    "Representación · "+representation(v,portrait),
    "La presencia de una referencia no acredita su lectura, influencia ni calidad.",
    "La incorporación a Zotero puede corresponder a una importación. No indica necesariamente la fecha de lectura."
  ].filter(Boolean).join("\n");
}
function fullCard(date,portrait){
  return cardText(date,portrait)+"\n\nMi reflexión\n"+$("reflection").value;
}
function updateResearch(g,key){
  activeGroup=g;activeKey=key;
  $("saveCard").disabled=!g;
  $("prompts").replaceChildren(...reflectionQuestions(g,key,groups).map(q=>action(q,()=>{
    const box=$("reflection");
    box.value+=(box.value.trim()?"\n\n":"")+q+"\n";
    box.focus();box.setSelectionRange(box.value.length,box.value.length);
  })));
  $("record").textContent=cardText(undefined,!!photo && !!g?.values[key].length);
  $("incompleteLabel").textContent="Registros con campos vacíos · "+(g?.incomplete.length||0);
  $("incomplete").replaceChildren();
  if($("incompleteLabel").parentNode.open)showMissing();
  comparison();availability();
}
function showMissing(){
  $("incomplete").replaceChildren(...(activeGroup?.incomplete||[]).map(([t,f])=>node("p",t+" — "+f)));
}
function toggleView(id,open){
  closePicker();
  stopFilm();
  expandEditor(false);
  for(const other of ["compare","card","shelf"]){
    $(other).hidden=true;
    $(other+"Btn").setAttribute("aria-expanded","false");
  }
  $("resultsBtn").setAttribute("aria-expanded",String(!open));
  if(open)$("results").setAttribute("data-inactive","true");
  else $("results").removeAttribute("data-inactive");
  $(id).hidden=!open;
  $(id+"Btn").setAttribute("aria-expanded",String(open));
  const gallery=id==="shelf" && open;
  if(!gallery){
    listing++;viewGeneration++;
    chosenWorks.clear();workTiles.clear();
    $("pair").replaceChildren();$("savedList").replaceChildren();
    $("available").replaceChildren();$("sequence").replaceChildren();
    saveBox(false);
  }
  $("workspace").classList.toggle("exhibition",gallery);
  if(gallery){
    showWall();
    saveBox(false);
    shelfMessage("");
    safeShelf(listWorks);
  }
  if(id==="card"&&open)$("record").textContent=cardText(undefined,!!photo && !$("results").hidden);
}
function initResearch(){
  initGuide();
  $("resultsBtn").onclick=()=>toggleView("compare",false);
  for(const id of ["compare","card","shelf"]){
    $(id+"Btn").setAttribute("aria-controls",id);
    $(id+"Btn").setAttribute("aria-expanded","false");
    $(id+"Btn").onclick=()=>toggleView(id,true);
  }
  $("clean").ontoggle=()=>{if($("clean").open && !$("variants").children.length)variants();};
  $("kind").onchange=()=>{renderRules();syncPickers();};
  $("merge").onclick=merge;
  for(const id of ["minimum","skipSingle","skipPersonal","manual"])$(id).onchange=()=>{
    if(!$("minimum").validity.valid || !$("minimum").value)$("minimum").value=1;
    query();
  };
  $("pin").onclick=()=>{reference=snapshot();comparison();};
  $("unpin").onclick=()=>{reference=null;comparison();};
  $("nextDiff").onclick=moreDifferences;
  $("incompleteLabel").parentNode.ontoggle=()=>{if($("incompleteLabel").parentNode.open)showMissing();};
  $("saveCard").onclick=async()=>{
    try {await bridge.save("txt",fullCard(undefined,!!photo && !$("results").hidden));}
    catch(e){$("status").textContent=e.message;}
  };
  initShelf();
}
