const fields = {author:"Autoría",place:"Lugar de edición",published:"Año de edición",
  added:"Año de adición",tag:"Palabras clave",gap:"Años entre edición y adición",type:"Tipo de elemento"};

function pathFor(c, index) {
  const path = new Map();
  while (c && !path.has(c.id)) {
    path.set(c.id,c.name);
    c = index.get(c.parent);
  }
  return path;
}

function analyze(data, {types=[], collections=[], nested=true, from=0, to=9999, step=0,rules={}}) {
  const authors=new Map(rules.author), tags=new Map(rules.tag);
  const index = new Map(data.collections.map(c=>[c.id,c]));
  const allowed = new Set(collections);
  if (nested && allowed.size) {
    for (const c of data.collections) {
      const path = pathFor(c,index);
      if (collections.some(id=>path.has(id))) allowed.add(c.id);
    }
  }
  const groups = new Map();
  let origin = from;
  if (!from && step && step!==5 && step!==10) {
    origin=data.rows.reduce((min,r)=>Math.min(min,Number(r.added[0])||9999),9999);
  }
  for (const row of data.rows) {
    if (types.length && !types.includes(row.type[0])) continue;
    if (allowed.size && !row.collections.some(id=>allowed.has(id))) continue;
    const year = Number(row.added[0]);
    if (year ? year<from || year>to : from || to<9999) continue;
    const start = step && year ? year - (year-origin)%step : 0;
    if (!groups.has(start)) {
      const end = Math.min(to,start+step-1);
      const label = !step ? (from || to!==9999 ? (from||"inicio")+"–"+(to===9999?"fin":to) : "Todo el periodo") : !year ? "Sin fecha" :
        start===end ? String(start) : start+"–"+end;
      groups.set(start,{start,label,count:0,values:{},missing:{},incomplete:[],titles:[]});
      for (const key in fields) {
        groups.get(start).values[key] = new Map();
        groups.get(start).missing[key] = 0;
      }
    }
    const g = groups.get(start);
    g.count++;
    const absent=[];
    if(row.title && row.title!=="(Sin título)") g.titles.push(row.title);
    for (const key in fields) {
      const raw=key==="gap" ? (year && +row.published[0] ? [String(year-Number(row.published[0]))] : []) : row[key];
      if (!raw.some(v=>String(v||"").trim())) {
        g.missing[key]++;
        if(key!=="gap") absent.push(fields[key]);
      }
      const terms=new Set();
      for (const [i,value] of raw.entries()) {
        const term=String(value||"").trim();
        if(!term) continue;
        if(key==="author") {
          if(row.single?.[i] ? rules.skipSingle : rules.skipPersonal) continue;
          terms.add(authors.get(term)||term);
        } else if(key==="tag") {
          if(rules.manual && row.automatic?.includes(value)) continue;
          terms.add(tags.get(term)||term);
        } else terms.add(term);
      }
      const counts = g.values[key];
      for (const term of terms) counts.set(term,(counts.get(term)||0)+1);
    }
    if(absent.length) g.incomplete.push([row.title||"(Sin título)",absent.join(", ")]);
  }
  const collator = new Intl.Collator("es",{numeric:true});
  for (const g of groups.values()) {
    // Keep the mosaic independent of Zotero item retrieval order.
    g.titles.sort(collator.compare);
    for (const key in fields) g.values[key] = [...g.values[key]]
      .sort((a,b)=>b[1]-a[1] || collator.compare(a[0],b[0]));
  }
  return [...groups.values()].sort((a,b)=>a.start-b.start);
}

// Keep source counts and missing metadata intact when hiding author names.
function withoutAuthors(groups,excluded) {
  if (!excluded.size) return groups;
  return groups.map(g=>({...g,values:{...g.values,
    author:g.values.author.filter(([name])=>!excluded.has(name))
  }}));
}

function visibleGroups(groups,excluded,min) {
  return withoutAuthors(groups,excluded).map(g=>({...g,values:Object.fromEntries(
    Object.entries(g.values).map(([key,rows])=>[key,rows.filter(([,n])=>n>=min)])
  )}));
}

function compareCounts(a,b) {
  const left=new Map(a.rows),right=new Map(b.rows);
  return [...new Set([...left.keys(),...right.keys()])].map(term=>{
    const x=left.get(term)||0,y=right.get(term)||0;
    return [term,x,y,100*(y/b.count-x/a.count)];
  }).sort((u,v)=>Math.abs(v[3])-Math.abs(u[3]) || v[1]+v[2]-u[1]-u[2]);
}

function csv(groups,key) {
  const quote = value => {
    let s = String(value);
    if (/^\s*[=+@-]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"','""') + '"';
  };
  const lines = [["Periodo de adición",fields[key],"Frecuencia","Registros","Sin dato"]];
  for (const g of groups) {
    const rows = g.values[key];
    for (const [term,n] of rows.length ? rows : [["",0]])
      lines.push([g.label,term,n,g.count,g.missing[key]]);
  }
  return "\uFEFF"+lines.map(line=>line.map(quote).join(",")).join("\r\n");
}
if (typeof module !== "undefined") module.exports = {analyze,csv,withoutAuthors,visibleGroups,compareCounts};
