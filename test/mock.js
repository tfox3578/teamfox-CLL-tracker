window.__ERR=[];window.addEventListener('error',e=>__ERR.push(String(e.message)));window.addEventListener('unhandledrejection',e=>__ERR.push('rej '+String(e.reason&&e.reason.message||e.reason)));
(function(){const D=window.__DATA;const subs=[];
function merge(t,s){for(const k in s){const v=s[k];if(v&&typeof v==='object'&&!Array.isArray(v)){t[k]=merge(t[k]&&typeof t[k]==='object'?t[k]:{},v)}else t[k]=v}return t}
function col(p){return D[p]||(D[p]={})}
function split(path){const i=path.lastIndexOf('/');const c=path.slice(0,i),id=path.slice(i+1);return c.includes('/')||c==='projects'?[c,id]:[c,id]}
function notify(){setTimeout(()=>subs.forEach(s=>s()),0)}
const snap=c=>({docs:Object.entries(col(c)).map(([id,d])=>({id,data:()=>JSON.parse(JSON.stringify(d))})),metadata:{fromCache:false}});
const db={collection:c=>({get:async()=>snap(c),onSnapshot:(cb)=>{const f=()=>cb(snap(c));subs.push(f);setTimeout(f,0);return()=>{}},add:async d=>{const id='n'+Math.random().toString(36).slice(2,8);col(c)[id]=d;window.__W.push(['add',c,d]);notify();return{id}}}),
 doc:p=>{const[c,id]=split(p);return{update:async d=>{if(!col(c)[id])throw new Error('missing');merge(col(c)[id],JSON.parse(JSON.stringify(d)));window.__W.push(['update',p,d]);notify()},set:async d=>{col(c)[id]=JSON.parse(JSON.stringify(d));window.__W.push(['set',p,d]);notify()},delete:async()=>{delete col(c)[id];notify()}}}};
window.__W=[];
let role=window.__ROLE||'mgr';if(role==='chief'){role='crew';D.config={people:{roles:{u_t:'chief'},jobs:{}}}}
const user={me:async()=>({id:'u_t'}),can:async()=>role!=='view',canEdit:async()=>role==='mgr',profiles:async ids=>Object.fromEntries(ids.map(i=>[i,{name:'Riley'}]))};
const assets={upload:async f=>{window.__UP=window.__UP||[];window.__UP.push(f&&f.name);return{id:'blob'+window.__UP.length,sizeBytes:10,contentType:'application/pdf'}}};
window.claude={use:async n=>n==='db'?db:n==='user'?user:n==='assets'?assets:null};
})();
