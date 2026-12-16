// Keep the original selects as the data model only. Native popup menus in
// Zotero chrome windows can render duplicate labels on macOS.
const pickers = new Map();
let activePicker = null;

function closePicker(restore=false) {
  if (!activePicker) return;
  const {button,list}=activePicker;
  activePicker=null;
  button.setAttribute("aria-expanded","false");
  list.hidden=true;
  list.replaceChildren();
  if (restore) button.focus({preventScroll:true});
}

function syncPickers() {
  closePicker();
  for (const [select,{button,name}] of pickers) {
    const text=select.selectedOptions[0]?.textContent || "Sin opciones";
    button.textContent=text;
    button.setAttribute("aria-label",name+", "+text);
    button.disabled=select.disabled || !select.options.length;
  }
}

function openPicker(select) {
  const picker=pickers.get(select);
  const {button,list}=picker;
  closePicker();
  activePicker=picker;
  button.setAttribute("aria-expanded","true");
  for (const option of select.options) {
    const item=document.createElement("button");
    item.type="button";
    item.textContent=option.textContent;
    if(option.disabled)item.title="Disponible para campos de años";
    item.disabled=option.disabled;
    item.setAttribute("aria-pressed",String(option.selected));
    item.tabIndex=option.selected?0:-1;
    item.onclick=()=>{
      closePicker(true);
      if (option.selected) return;
      select.selectedIndex=option.index;
      select.dispatchEvent(new Event("change",{bubbles:true}));
    };
    list.append(item);
  }
  list.hidden=false;
  list.scrollTop=0;
  const current=list.children[select.selectedIndex] || list.querySelector(":enabled");
  current?.focus({preventScroll:true});
  current?.scrollIntoView({block:"nearest"});
}

function initPickers() {
  for (const select of document.querySelectorAll("select")) {
    const label=select.closest("label");
    const name=label?.firstChild.textContent.trim() || select.getAttribute("aria-label");
    const button=document.createElement("button"),list=document.createElement("div");
    select.hidden=true;
    button.type="button";
    button.setAttribute("class","choice");
    button.id=select.id+"-toggle";
    button.setAttribute("aria-expanded","false");
    list.setAttribute("class","choices");
    list.id=select.id+"-list";
    list.hidden=true;
    list.setAttribute("role","group");
    list.setAttribute("aria-label",name);
    button.setAttribute("aria-controls",list.id);
    if (label) label.htmlFor=button.id;
    select.before(button);
    // Keep the whole row stationary, including neighbouring controls.
    (select.closest(".row") || label).after(list);
    pickers.set(select,{button,list,name});
    button.onclick=()=>activePicker?.button===button ? closePicker(true) : openPicker(select);
    button.onkeydown=e=>{
      if (["ArrowDown","ArrowUp"].includes(e.key)) {
        e.preventDefault();
        openPicker(select);
      }
    };
    list.onkeydown=e=>{
      const items=[...list.querySelectorAll("button:enabled")];
      const i=items.indexOf(e.target);
      const next={ArrowRight:i+1,ArrowLeft:i-1,ArrowDown:i+1,ArrowUp:i-1,Home:0,End:items.length-1}[e.key];
      if (next===undefined || !items.length) return;
      e.preventDefault();
      for (const item of items) item.tabIndex=-1;
      const target=items[Math.max(0,Math.min(items.length-1,next))];
      target.tabIndex=0;
      target.focus();
    };
  }
  document.addEventListener("keydown",e=>{
    if (activePicker && e.key==="Tab") {
      const previous=activePicker;
      setTimeout(()=>{if(activePicker===previous) closePicker();},0);
    }
    if (activePicker && e.key==="Escape") {
      e.preventDefault();
      e.stopPropagation();
      closePicker(true);
    }
  },true);
  document.addEventListener("click",e=>{
    if (activePicker && e.target!==activePicker.button && !activePicker.list.contains(e.target))
      closePicker();
  },true);
  syncPickers();
}
