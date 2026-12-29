const fs=require('fs'),S=require('./spec_tree.js'),D='/mnt/project-files/knowledge/parts/';
let all=[];for(const [f,m] of [['cdc','CDC'],['nitta_moore','NITTA'],['convum','CONVUM']]){
 const seen={};fs.readFileSync(D+f+'_catalog_parts.tsv','utf8').split('\n').slice(1).filter(Boolean).forEach(l=>{const r=l.split('\t');if(seen[r[0]])return;seen[r[0]]=1;all.push(S.card(m,r[0],r[1]));});}
const st={};all.forEach(c=>{const k=c.maker+' '+c.kind;(st[k]=st[k]||{n:0,ok:0,bad:[]}).n++;if(S.ready(c))st[k].ok++;else st[k].bad.push(c.pn);});
Object.entries(st).sort((a,b)=>b[1].n-a[1].n).forEach(([k,v])=>console.log(k,v.ok+'/'+v.n,v.bad.filter((_,i)=>i%Math.ceil(v.bad.length/6)==0).join(' ; ')));
const g={};all.filter(S.ready).forEach(c=>(g[S.key(c)]=g[S.key(c)]||[]).push(c));
const x=Object.entries(g).filter(([k,v])=>new Set(v.map(c=>c.maker)).size>1);
console.log('total',all.length,'ready',all.filter(S.ready).length,'groups',Object.keys(g).length,'cross',x.length,'parts',x.reduce((s,e)=>s+e[1].length,0));
x.filter((_,i)=>i%Math.ceil(x.length/14)==0).forEach(([k,v])=>console.log(k,'=>',v.map(c=>c.maker+':'+c.pn).join(', ')));
fs.writeFileSync('/tmp/cards.json',JSON.stringify(all));
