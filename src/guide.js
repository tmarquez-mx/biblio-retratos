function initGuide(){
  function guide(open){
    closePicker();
    $("guide").hidden=!open;
    $("guideBtn").setAttribute("aria-expanded",String(open));
    if(open){
      $("closeGuide").focus({preventScroll:true});
      window.scrollTo(0,0);
    }else $("guideBtn").focus({preventScroll:true});
  }
  $("guideBtn").onclick=()=>guide($("guide").hidden);
  $("closeGuide").onclick=()=>guide(false);
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape" && !$("guide").hidden && !activePicker)guide(false);
  });
  for(const link of $("guide").querySelectorAll("[data-go]")){
    link.onclick=()=>{
      guide(false);
      const id=link.dataset.go;
      toggleView("shelf",id==="shelf");
      if(id==="choose")$("composer").open=true;
      if(id==="collectionLabel")$(id).parentNode.open=true;
      const target=id==="shelf"?$("saveDialog"):$(id);
      target.focus({preventScroll:true});
      target.scrollIntoView({block:"center"});
    };
  }
  for(const box of document.querySelectorAll("main>div#queryBar details,aside details")){
    box.addEventListener("toggle",()=>{
      if(box.open)for(const other of box.parentElement.children)
        if(other!==box && other.localName==="details")other.open=false;
    });
  }
}
