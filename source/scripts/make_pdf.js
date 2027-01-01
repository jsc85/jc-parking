// One PDF page per card (section heading kept with the first card of its section); cover = page header; filters hidden.
const {chromium}=require('playwright'); const fs=require('fs');
const [src,outDir]=process.argv.slice(2);
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1000,height:1200}});
  const errs=[]; p.on('pageerror',x=>errs.push(x.message));
  await p.goto('file://'+src); await p.waitForTimeout(1200);
  await p.addStyleTag({content:`
    .gallery{display:block!important;padding:28px 32px 28px!important;max-width:none!important}
    .card,.appx{margin:0 0 0!important;max-width:none!important;width:auto!important;break-inside:avoid}
    .yf,.gf,p.yf-l,.hb-tip,.nb-tog{display:none!important}
    .sec-head{margin:0 0 20px!important;padding-top:0!important;border-top:0!important}
    html,body{margin:0}
    .page-head{padding-bottom:8px}
  `});
  await p.evaluate(()=>{document.querySelectorAll('.nb-tog').forEach(x=>x.remove()); const q=document.querySelector('.page-head p'); if(q) q.innerHTML=q.innerHTML.replace(/\s*Each card has its own filters[^.]*\./,'');});
  await p.waitForTimeout(300);
  await p.setViewportSize({width:1000,height:100}); await p.waitForTimeout(300);
  const n=await p.evaluate(()=>{
    const kids=[...document.querySelector('main.gallery').children]; const groups=[]; let pending=null;
    kids.forEach(k=>{ if(k.classList.contains('sec-head')){pending=k;return;} groups.push(pending?[pending,k]:[k]); pending=null; });
    window.__groups=groups; return groups.length;
  });
  const files=[];
  const render=async(i,cover)=>{
    const h=await p.evaluate(([i,cover])=>{
      const main=document.querySelector('main.gallery'), head=document.querySelector('.page-head');
      [...main.children].forEach(k=>k.style.display='none'); head.style.display=cover?'':'none'; main.style.display=cover?'none':'';
      if(!cover) window.__groups[i].forEach(k=>k.style.display='');
      return Math.ceil(Math.max(document.body.scrollHeight, (cover?head:main).getBoundingClientRect().bottom + window.scrollY));
    },[i,cover]);
    const f=outDir+'/p'+String(files.length).padStart(3,'0')+'.pdf';
    await p.pdf({path:f,width:'1000px',height:(h+2)+'px',printBackground:true,pageRanges:'1'});
    files.push(f);
  };
  await render(0,true);
  for(let i=0;i<n;i++) await render(i,false);
  console.log(JSON.stringify({pages:files.length,errs}));
  await b.close();
})();
