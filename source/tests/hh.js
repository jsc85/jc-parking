const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const w of [390,720]){const p=await b.newPage({viewport:{width:w,height:800}});
for(const c of ['trend','wait']){await p.goto('file://'+process.argv[2]+'?card='+c);await p.waitForTimeout(600);
console.log(c,w,await p.evaluate(()=>Math.ceil(document.documentElement.scrollHeight)));}await p.close();}
await b.close();})();
