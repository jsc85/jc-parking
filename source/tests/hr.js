const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1100,height:900}});
const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('file://'+process.argv[2]);await p.waitForTimeout(800);
const txt=async id=>p.$eval('#card-'+id,c=>c.querySelector('.subhead').textContent+' || '+c.querySelector('.context').textContent.slice(0,400)+' || '+c.querySelector('.foot-t').textContent+' || reset hidden='+c.querySelector('.yf-reset').hidden);
for(const id of ['trend','wait']){console.log('DEFAULT',id,await txt(id));
 const cur=await p.$eval('#card-'+id+' .yf-hr',s=>s.value);await p.selectOption('#card-'+id+' .yf-hr',cur==='all'?'day':'all');await p.waitForTimeout(200);console.log('SWITCHED',id,await txt(id));
 await p.locator('#card-'+id).screenshot({path:'hr_'+id+'.png'});
 await p.click('#card-'+id+' .yf-reset');console.log('RESET',id,await p.$eval('#card-'+id+' .yf-hr',s=>s.value));}
await p.selectOption('#card-trend .yf-hr','day');await p.selectOption('#card-trend .yf-in','0');await p.waitForTimeout(200);console.log('APP DAY',await txt('trend'));
console.log('errs',errs);await b.close();})();
