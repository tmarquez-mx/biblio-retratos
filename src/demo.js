// The cell number refers to the 3 × 2 contact sheet, independent of display order.
const portraits=[
  {cell:0,profile:"Profesora emérita de filosofía · México · 72 años",name:"Memoria de la tinta",technique:"type",palette:"mono",font:"Georgia",direction:"horizontal",zoom:127,density:2,definition:56},
  {cell:1,profile:"Doctorando en sociología · Colombia · 32 años",name:"Horizonte oblicuo",technique:"double",palette:"berry",font:"Arial",direction:"diagonal",zoom:126,density:5,opacity:70},
  {cell:2,profile:"Estudiante de maestría en antropología · México · 26 años",name:"Órbita del encuentro",technique:"stars",palette:"sea",font:"Georgia",direction:"horizontal",zoom:72,dy:-23,density:4},
  {cell:3,profile:"Historiador · Argentina · 58 años",name:"El tiempo en pliegues",technique:"fracture",palette:"sea",font:"Arial",direction:"horizontal",zoom:114,density:5},
  {cell:4,profile:"Investigadora afrobrasileña en estudios culturales · Brasil · 45 años",name:"La piel del libro",technique:"mosaic",palette:"berry",font:"monospace",direction:"diagonal",zoom:126,density:8},
  {cell:5,profile:"Investigadora de origen andino en educación · Perú · 38 años",name:"Voces en tránsito",technique:"silhouette",palette:"ink",font:"Arial",direction:"vertical",zoom:114,density:4}
];
const demos=[
  ...portraits,
  {...portraits[2],name:"La risa y la palabra",technique:"rise",direction:"diagonal",zoom:64,dx:-35,dy:25,density:4},
  {...portraits[4],name:"El otro lado de la página",technique:"split",direction:"horizontal",font:"Arial",palette:"sea",zoom:150,dx:0,dy:2,density:5},
  {...portraits[5],name:"Ecos del sur",technique:"rings",direction:"horizontal",font:"Georgia",palette:"berry",zoom:82,dy:17,dx:4,density:5}
];
let demoIndex=0;
function demoLabel(d){
  return ["technique","palette"].map(id=>$(id).querySelector('option[value="'+d[id]+'"]').textContent).join(" · ");
}
function demoRoom(open){
  $("demoRoom").hidden=!open;
  $("personalBtn").setAttribute("aria-pressed",String(!open));
  $("demoBtn").setAttribute("aria-pressed",String(open));
  $("workCount").hidden=open;
  $("wall").hidden=$("saveDialog").hidden=open;
  $("demoView").hidden=true;
  $("demoGrid").hidden=false;
  if(!open)return;
  saveBox(false);
  shelfMessage("");
  if($("demoGrid").childElementCount)return;
  demos.forEach((d,i)=>{
    const entry=node("article"),image=node("img"),caption=node("div");
    const openWork=()=>viewDemo(i);
    const preview=action("",openWork);
    preview.className="preview";
    preview.setAttribute("aria-label","Ver "+d.name);
    image.src="demo/"+d.technique+".jpg";
    image.alt=d.name+" · "+d.profile;
    preview.append(image);
    caption.append(node("span","0"+(i+1)),node("h3",d.name));
    const footer=node("footer");
    footer.append(action("Ver y probar",openWork));
    entry.append(preview,caption,node("p",d.profile),node("small",demoLabel(d)),footer);
    $("demoGrid").append(entry);
  });
}
function viewDemo(i){
  const d=demos[i];
  if(!d)return;
  demoIndex=i;
  $("demoGrid").hidden=true;
  $("demoView").hidden=false;
  $("demoArt").src="demo/"+d.technique+".jpg";
  $("demoTitle").textContent=d.name;
  $("demoArt").alt=d.name+" · "+d.profile;
  $("demoProfile").textContent=d.profile;
  $("demoRecipe").textContent=[demoLabel(d),d.font,d.direction,"densidad "+d.density,...(d.definition!=null?["definición "+d.definition]:[]),"escala "+d.zoom+"%","opacidad "+(d.opacity||100)+"%"].join(" · ");
  $("demoIndex").textContent=(i+1)+" / "+demos.length;
  $("demoPrev").disabled=i===0;
  $("demoNext").disabled=i===demos.length-1;
  const reason=$("results").hidden?"Selecciona una consulta con resultados en Visualización.":
    d.technique==="fracture" && groups.length<2?"En Visualización, agrupa por años para obtener al menos dos periodos.":
    d.technique==="mosaic" && !activeGroup.titles.length?"Selecciona un periodo con títulos.":"";
  $("tryDemo").disabled=!!reason;
  $("demoNote").textContent=reason||"Se abrirá esta foto en el compositor con los datos de tu consulta actual. Puedes cambiar la foto o ajustar la técnica.";
  $("demoBack").focus({preventScroll:true});
  $("demoView").scrollIntoView({block:"start"});
}
async function tryDemo(){
  const d=demos[demoIndex],sheet=new Image();
  sheet.src="demo/personas.jpg";
  await sheet.decode();
  if($("shelf").hidden || $("demoView").hidden || demos[demoIndex]!==d || $("tryDemo").disabled)return;
  if((photo || $("signature").value) && !bridge.confirmAction("¿Sustituir la foto y los ajustes del compositor? Las obras guardadas se conservarán.","Usar demostración"))return;
  const source=surface(508,508);
  source.getContext("2d").drawImage(sheet,d.cell%3*512+2,Math.floor(d.cell/3)*512+2,508,508,0,0,508,508);
  clearPhoto();
  originalPhoto=source;
  resetPaper();
  for(const id of ["technique","font","direction","palette","density","zoom"])$(id).value=d[id];
  originalLayers={zoom:d.zoom,dx:d.dx||0,dy:d.dy||0,opacity:d.opacity||100,textZoom:inkTechnique()?d.zoom:100};
  setLayers(originalLayers);
  $("definition").value=d.definition??90;

  $("autoCut").checked=$("short").checked=true;
  $("legend").checked=false;
  if(d.technique==="double")$("mode").selectedIndex=1;
  toggleView("shelf",false);
  $("composer").open=true;
  render();
  startEdits();
  await applyBackground();
  if(originalPhoto!==source || !$("shelf").hidden)return;
  $("composer").scrollIntoView({block:"start"});
  $("choose").focus({preventScroll:true});
}
function initDemos(){
  $("personalBtn").onclick=()=>{showWall();shelfMessage("");};
  $("demoBtn").onclick=()=>{showWall();demoRoom(true);};
  $("demoBack").onclick=()=>{
    demoRoom(true);
    $("demoGrid").children[demoIndex].querySelector("button").focus();
  };
  $("demoPrev").onclick=()=>viewDemo(demoIndex-1);
  $("demoNext").onclick=()=>viewDemo(demoIndex+1);
  $("tryDemo").onclick=()=>safeShelf(tryDemo);
  document.addEventListener("keydown",e=>{
    if($("shelf").hidden || $("demoView").hidden || !$("guide").hidden || e.altKey || e.ctrlKey || e.metaKey)return;
    if(e.key==="Escape")$("demoBack").click();
    else if(e.key==="ArrowLeft")$("demoPrev").click();
    else if(e.key==="ArrowRight")$("demoNext").click();
    else return;
    e.preventDefault();
  });
}
