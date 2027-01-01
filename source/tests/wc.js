const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];const f='file://'+process.argv[2];
const p=await b.newPage({viewport:{width:1100,height:900}});p.on('pageerror',e=>errs.push(String(e)));await p.goto(f);await p.waitForTimeout(800);
const T=id=>p.$eval('#card-'+id,c=>[c.querySelector('.subhead')?.textContent,c.querySelector('.context')?.textContent,c.querySelector('.foot-t').textContent,'resetHidden '+c.querySelector('.yf-reset').hidden].join(' || '));
console.log(await T('wardmonth'));console.log(await T('wardhour'));
await p.locator('#card-wardmonth').screenshot({path:'w1.png'});await p.locator('#card-wardhour').screenshot({path:'w2.png'});
await p.selectOption('#card-wardmonth .yf-hr','day');console.log('DAY',await T('wardmonth'));
await p.selectOption('#card-wardmonth .yf-from','2023');await p.waitForTimeout(100);console.log('23+',await T('wardmonth'));await p.locator('#card-wardmonth').screenshot({path:'w3.png'});
await p.selectOption('#card-wardmonth .yf-to','2023');console.log('2023',await T('wardmonth'));await p.click('#card-wardmonth .yf-reset');console.log('RST',await T('wardmonth'));
for(const [w,d] of [['0','nosun'],['4','sun'],['4','all']]){await p.selectOption('#card-wardhour .yf-wd',w);await p.selectOption('#card-wardhour .yf-dy',d);console.log(w,d,await T('wardhour'));}
await p.click('#card-wardhour .yf-reset');console.log('RST',await T('wardhour'));
const m=await b.newPage({viewport:{width:390,height:800}});m.on('pageerror',e=>errs.push(String(e)));for(const c of ['wardmonth','wardhour']){await m.goto(f+'?card='+c);await m.waitForTimeout(500);console.log(c,await m.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]));await m.screenshot({path:'m_'+c+'.png',fullPage:true});}
console.log('errs',errs);await b.close();})();
