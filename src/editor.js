// History contains only a bounded list of control values, never pixel buffers.
const editIds=[...layerIds,"technique","palette","font","density","direction","definition",
  "signature","legend","short","paperShape","artBg","artTint"];
let revisions=[],revision=-1,editing="",drag=null;
function editState(){
  return JSON.stringify({values:controlValues(editIds),layout,originalLayers});
}
function historyButtons(){
  $("undo").disabled=revision<1;
  $("redo").disabled=revision>=revisions.length-1;
}
function startEdits(){
  editing="";drag=null;revisions=[];revision=-1;
  rememberEdit();
}
function rememberEdit(){
  if(!originalPhoto)return;
  const current=editState();
  if(current===revisions[revision])return;
  revisions.splice(revision+1);
  revisions.push(current);
  if(revisions.length>41)revisions.shift();
  revision=revisions.length-1;
  historyButtons();
}
function travel(step){
  const state=revisions[revision+step];
  if(!state || drag)return;
  revision+=step;
  const snapshot=JSON.parse(state);
  layout=snapshot.layout;originalLayers=snapshot.originalLayers;
  for(const [id,value] of Object.entries(snapshot.values)){
    if($(id).type==="checkbox")$(id).checked=value;
    else $(id).value=value;
  }
  art={};syncPickers();paintStudio();historyButtons();
}
// Keep keyboard navigation within the expanded studio, including its pickers.
function expandEditor(open){
  if($("studio").classList.contains("expanded")===open)return;
  closePicker();
  for(let current=$("studio");current!==document.body;current=current.parentElement){
    for(const sibling of current.parentElement.children){
      if(sibling!==current && sibling.localName!=="script")sibling.inert=open;
    }
  }
  $("studio").classList.toggle("expanded",open);
  $("expand").setAttribute("aria-pressed",String(open));
  $("expand").textContent=open?"Volver":"Ampliar";
  document.body.classList.toggle("editing",open);
  $("expand").focus({preventScroll:true});
  if(!open)$("expand").scrollIntoView({block:"nearest"});
}
function updateEditor(blocked=false){
  if(inkTechnique() && !$("overlayPhoto").checked && editing==="photo")editing="text";
  if($("zoom").disabled)$("photoControls").open=false;
  $("editPhoto").disabled=blocked || $("zoom").disabled;
  $("editText").disabled=blocked;
  $("handles").hidden=!editing || blocked;
  $("editPhoto").setAttribute("aria-pressed",String(editing==="photo"));
  $("editText").setAttribute("aria-pressed",String(editing==="text"));
  $("stage").classList.toggle("checker",bgValue("art")==="transparent");
  $("stage").style.setProperty("--ratio",$("portrait").width/$("portrait").height);
  $("editHint").textContent=blocked?"":editing?"Arrastra para mover, usa una esquina para cambiar el tamaño o ↻ para girar.":"Elige Texto o Foto para mover esa capa.";
}
function initEditor(){
  const stage=$("stage");
  $("undo").onclick=()=>travel(-1);
  $("redo").onclick=()=>travel(1);
  $("expand").onclick=()=>expandEditor(!$("studio").classList.contains("expanded"));
  $("guides").onclick=()=> $("guides").setAttribute("aria-pressed",String(stage.classList.toggle("guided")));
  for(const [id,key] of [["editText","text"],["editPhoto","photo"]]){
    const section=$(key+"Controls");
    const other=$(key==="text"?"photoControls":"textControls");
    $(id).onclick=()=>{
      editing=editing===key?"":key;
      section.open=!!editing;
      if(editing)other.open=false;
      updateEditor();
    };
    section.ontoggle=()=>{
      if(!section.open)return;
      other.open=false;
      if(editing){editing=key;updateEditor();}
    };
    for(const input of section.querySelectorAll("input")){
      const label=input.parentNode.firstChild.textContent;
      input.setAttribute("aria-label",section.firstElementChild.textContent+" · "+label);
    }
  }
  $("composer").addEventListener("change",e=>{
    if(editIds.includes(e.target.id))rememberEdit();
  });
  $("composer").addEventListener("click",e=>{
    if(e.target.id==="center" || e.target.closest("#gallery button"))rememberEdit();
  });
  document.addEventListener("keydown",e=>{
    if(e.defaultPrevented || !photo || !$("composer").open || $("results").hidden || $("results").hasAttribute("data-inactive"))return;
    if(e.key==="Escape" && !activePicker){
      if($("studio").classList.contains("expanded"))expandEditor(false);
      else{editing="";updateEditor();}
    }
    if(!(e.ctrlKey||e.metaKey) || e.target.matches("textarea,input:not([type=range])"))return;
    const key=e.key.toLowerCase();
    if(key!=="z" && key!=="y")return;
    e.preventDefault();travel(key==="y"||e.shiftKey?1:-1);
  });
  stage.onpointerdown=e=>{
    if(!editing || e.button!==0 || drag || $("portrait").hidden)return;
    const box=$("portrait").getBoundingClientRect();
    const photoTool=editing==="photo";
    const ids=photoTool?["dx","dy","zoom","photoRotation"]:["tx","ty","textZoom","textRotation"];
    const cx=box.left+box.width/2,cy=box.top+box.height/2;
    const scale=Math.min(box.width/1800,box.height/2250);
    const classic=$("technique").value==="classic",stars=$("technique").value==="stars";
    const sx=photoTool?15*(stars ? .9 : 1):6,sy=photoTool?(classic?20:stars?17.1:19):8;
    const values=ids.map(id=>+$(id).value);
    const mode=e.target.dataset.grip;
    const start=Math.atan2(e.clientY-cy,e.clientX-cx);
    const radius=Math.max(1,Math.hypot(e.clientX-cx,e.clientY-cy));
    drag={pointer:e.pointerId,move(event){
      const x=event.clientX,y=event.clientY;
      if(mode==="turn"){
        const degrees=values[3]+(Math.atan2(y-cy,x-cx)-start)*180/Math.PI;
        $(ids[3]).value=Math.round(((degrees+540)%360)-180);
      }else if(mode)$(ids[2]).value=Math.round(values[2]*Math.hypot(x-cx,y-cy)/radius);
      else{
        $(ids[0]).value=Math.round(values[0]+(x-e.clientX)/(sx*scale));
        $(ids[1]).value=Math.round(values[1]+(y-e.clientY)/(sy*scale));
      }
    }};
    if(e.isTrusted)stage.setPointerCapture(e.pointerId);
    e.preventDefault();
  };
  let frame;
  stage.onpointermove=e=>{
    if(drag?.pointer!==e.pointerId)return;
    drag.move(e);
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;paintStudio();});
  };
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
    if(drag?.pointer!==e.pointerId)return;
    drag=null;rememberEdit();
  };
}
