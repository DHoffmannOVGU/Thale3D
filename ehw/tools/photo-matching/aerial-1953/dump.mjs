globalThis.document??={createElement:()=>({getContext:()=>null,style:{}})};
const g=await import('/home/user/thale3d/ehw/site/geo.js'); const d=await import('/home/user/thale3d/ehw/site/data.js');
import fs from 'fs'; const o={}; for(const k in g) if(Array.isArray(g[k])) o[k]=g[k]; fs.writeFileSync('/tmp/a/geo.json',JSON.stringify({geo:o,B:d.B}));
console.log(Object.keys(o).map(k=>k+':'+o[k].length));
