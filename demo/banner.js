/* Demo only: role picker and notice. Data lives in memory and resets on reload. */
(function(){
 const q=new URLSearchParams(location.search);const role=q.get('role')||'mgr';window.__ROLE=role;
 if(!location.hash)location.hash='p-p8lad6ocfqo0wix3gv9h';
 addEventListener('DOMContentLoaded',()=>{const b=document.createElement('div');
  b.style.cssText='background:#f26f21;color:#fff;font:600 13px/1.3 Inter,system-ui,sans-serif;padding:7px 12px;display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:center';
  const L=(r,t)=>`<a href="?role=${r}#p-p8lad6ocfqo0wix3gv9h" style="color:#fff;${r===role?'text-decoration:underline;font-weight:800':'opacity:.85'}">${t}</a>`;
  b.innerHTML=`<span>DEMO with made-up data. Changes are not saved and reset when you reload.</span><span>View as: ${L('mgr','Manager')} · ${L('crew','Crew')} · ${L('chief','Crew chief')} · ${L('view','Stakeholder')}</span>`;
  document.body.prepend(b)});
})();
