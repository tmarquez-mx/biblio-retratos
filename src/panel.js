const $ = id=>document.getElementById(id);
const bridge = window.arguments[0];
let data, groups, originalGroups;
const excludedAuthors=new Set();
const normalizeName=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();

// Search the full index, but only materialize a page of checkboxes at a time.
// Selections live in sets, independent of the visible page or current search.
function checkBrowser(id,searchId,selection,summaryId){
  const list=$(id),status=$(summaryId),more=$(id+"More");
  let entries=[],matches=[],offset=0;
  function append(){
    const batch=matches.slice(offset,offset+100);
    offset+=batch.length;
    const fragment=document.createDocumentFragment();
    for(const [value,label] of batch){
      const row=checkRow(value,label);
      row.firstChild.checked=selection.has(value);
      fragment.append(row);
    }
    list.append(fragment);
    more.hidden=offset>=matches.length;
    status.textContent=matches.length+" resultados · "+selection.size+" marcados";
    return list.children[offset-batch.length];
  }
  function filter(){
    const words=normalizeName($(searchId).value).trim().split(/\s+/);
    const markedOnly=id==="authors" && $("onlyExcluded").checked;
    matches=entries.filter(([name,,text])=>(!markedOnly || selection.has(name)) && words.every(w=>text.includes(w)));
    offset=0;list.replaceChildren();append();list.scrollTop=0;
  }
  $(searchId).oninput=filter;
  more.onclick=()=>append()?.firstChild.focus();
  list.onchange=e=>{
    const box=e.target;
    if(box.checked)selection.add(box.value);
    else selection.delete(box.value);
    status.textContent=matches.length+" resultados · "+selection.size+" marcados";
    if(id==="authors"){
      if($("onlyExcluded").checked)filter();
      updateAuthors();
    }
  };
  return {filter,load(items){
    entries=items.map(([value,label])=>[value,label,normalizeName(value)]);
    filter();
  }};
}
const authorList=checkBrowser("authors","authorSearch",excludedAuthors,"authorMatches");
const variantNames=new Set();
const variantList=checkBrowser("variants","findVariant",variantNames,"variantMatches");
function populateAuthors(){
  if(!$("authorFilter").open){authorList.load([]);return;}
  const counts=new Map();
  for(const g of originalGroups){
    for(const [name,n] of g.values.author)counts.set(name,(counts.get(name)||0)+n);
  }
  for(const name of excludedAuthors)if(!counts.has(name))counts.set(name,0);
  const names=[...counts.keys()].sort(new Intl.Collator("es").compare);
  authorList.load(names.map(name=>[name,name+" ("+counts.get(name)+")"]));
}
function updateAuthors(){
  groups=visibleGroups(originalGroups,excludedAuthors,+$("minimum").value||1);
  render();
}

function resetAuthors() {
  excludedAuthors.clear();
  $("authorSearch").value="";
  $("onlyExcluded").checked=false;
}

function option(target,label,value) {
  const item = document.createElement("option");
  item.textContent = label;
  item.value = value;
  $(target).append(item);
}
function checkRow(value,name){
  const label=node("label"),box=node("input");
  box.type="checkbox";box.value=value;
  label.append(box," "+name);
  return label;
}
function checklist(target,items){
  const fragment=document.createDocumentFragment();
  for(const [value,name] of items)fragment.append(checkRow(value,name));
  $(target).replaceChildren(fragment);
}
function selected(id) {
  return [...$(id).querySelectorAll("input:checked")].map(box=>box.value);
}
async function load() {
  $("refresh").disabled=true;
  stopFilm();
  $("workspace").inert=true;
  $("status").textContent="Leyendo la biblioteca local…";
  try {
    const next=JSON.parse(await bridge.readLibrary());
    if(data && data.id!==next.id) {
      if((photo || $("reflection").value.trim()) && !window.confirm("Cambiar de biblioteca quitará la foto y la reflexión actuales. ¿Continuar?")){
        $("status").textContent="Se mantiene la biblioteca anterior.";return;
      }
      clearPhoto();
      $("reflection").value="";
      reference=null;
    }
    data=next;
    $("library").textContent=data.name+" · "+quantity(data.rows.length,"referencia");
    const index = new Map(data.collections.map(c=>[c.id,c]));
    checklist("collections",data.collections.map(c=>[c.id,[...pathFor(c,index).values()].reverse().join(" › ")]));
    checklist("types",[...new Set(data.rows.map(r=>r.type[0]))].sort().map(t=>[t,t]));
    $("workspace").hidden=false;
    reset();
  } catch(e) { $("status").textContent="No se pudo abrir la biblioteca. "+e.message; }
  finally { $("workspace").inert=false; $("refresh").disabled=false; }
}
function reset() {
  resetAuthors();
  resetRules();
  for (const box of document.querySelectorAll("aside input:checked")) box.checked=false;
  $("nested").checked=true;
  $("step").value="0";
  $("years").value=3;
  $("from").value=$("to").value=$("search").value="";
  search();
  query();
}
function search() {
  for (const el of $("collections").children)
    el.hidden=!el.textContent.toLowerCase().includes($("search").value.toLowerCase());
}
function query() {
  const lastLabel=groups?.[+$("period").value]?.label;
  const types=selected("types"),collections=selected("collections").map(Number);
  $("typeLabel").textContent="Tipos de elemento · "+(types.length||"Todos");
  $("collectionLabel").textContent="Colecciones · "+(collections.length||"Todas");
  const from=+$("from").value||0,to=+$("to").value||9999;
  let step=+$("step").value;
  $("custom").hidden=step!==-1;
  const invalid=["from","to"].some(id=>!$(id).validity.valid) || from>to ||
    (step===-1 && (!$("years").validity.valid || !+$("years").value));
  if (step===-1) step=+$("years").value;
  originalGroups=invalid?[]:analyze(data,{types,collections,nested:$("nested").checked,from,to,step,rules:rules()});
  $("status").textContent=invalid?"Revisa el rango y la duración del intervalo.":"";
  groups=visibleGroups(originalGroups,excludedAuthors,+$("minimum").value||1);
  populateAuthors();
  $("period").replaceChildren();
  groups.forEach((g,i)=>option("period",g.label,i));
  const keep=groups.findIndex(g=>g.label===lastLabel);
  if(keep>=0) $("period").selectedIndex=keep;
  $("period").disabled=$("csv").disabled=!groups.length;
  render();
}
function render() {
  stopFilm();
  const key=$("field").value, g=groups[+$("period").value];
  const rows=g?.values[key]||[];
  $("authorFilter").hidden=key!=="author";
  $("authorSummary").textContent="Excluir autores · "+quantity(excludedAuthors.size,"marcado");
  $("restoreAuthors").disabled=!excludedAuthors.size;
  $("results").hidden=!rows.length;
  $("guide").querySelector('[data-go="choose"]').disabled=!rows.length;
  $("stats").textContent=g ? quantity(g.count,"referencia")+" en este periodo · "+quantity(rows.length,"valor","valores")+" · "+g.missing[key]+" sin dato · CSV de todos los periodos." : "Sin referencias para esta consulta.";
  if(g && !rows.length) $("stats").textContent="Sin valores visibles. Revisa las exclusiones, la frecuencia mínima o el campo elegido.";
  if(key==="gap" && g) $("stats").textContent+=" Se resta el año de edición al de adición para cada obra.";

  const time=["added","published","gap"].includes(key);
  $("mode").options[3].disabled=!time;
  if (!time && $("mode").selectedIndex===3) $("mode").selectedIndex=0;
  syncPickers();
  updateResearch(g,key);
  if(!rows.length)return;
  $("title").textContent=$("column").textContent=fields[key];
  $("caption").textContent="Frecuencias · "+quantity(rows.length,"valor","valores");
  $("rows").replaceChildren();
  let offset=0;
  function more() {
    const fragment=document.createDocumentFragment();
    for (const pair of rows.slice(offset,offset+150)) {
      const tr=document.createElement("tr");
      for (const text of pair) {
        const td=document.createElement("td");
        td.textContent=text;
        tr.append(td);
      }
      fragment.append(tr);
    }
    offset+=150;
    $("rows").append(fragment);
  }
  const scroll=$("rows").closest("div");
  scroll.scrollTop=0;
  scroll.onscroll=()=>{if(offset<rows.length && scroll.scrollHeight-scroll.scrollTop-scroll.clientHeight<100) more();};
  more();
  const range=(!$("from").value && !$("to").value) ? "Todo el periodo" : [$("from").value||"inicio",$("to").value||"fin"].join("–");
  const title=fields[key]+"  ·  "+(+$("step").value?g.label:range);
  draw($("plot"),rows,$("mode").selectedIndex,title,g.count);
  preparePortrait(rows,key,title);
}
async function downloadCSV() {
  try {
    const content=csv(groups,$("field").value);
    $("status").textContent=await bridge.save("csv",content)?"Archivo guardado.":"";
  } catch(e) { $("status").textContent="Error al guardar. "+e.message; }
}
for (const [key,label] of Object.entries(fields)) option("field",label,key);
$("refresh").onclick=load;
$("reset").onclick=reset;
$("search").oninput=search;
document.querySelector("aside").onchange=e=>{if(e.target!==$("search"))query();};
for (const id of ["field","period","mode"]) $(id).onchange=render;
$("csv").onclick=downloadCSV;
$("authorFilter").ontoggle=populateAuthors;
$("onlyExcluded").onchange=authorList.filter;
$("restoreAuthors").onclick=()=>{
  resetAuthors();
  populateAuthors();
  updateAuthors();
};
initResearch();
initPickers();
initStudio();
load();
