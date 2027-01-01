const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:800,height:900}});await p.goto('file://'+process.argv[2]);await p.waitForTimeout(1500);
const y=await p.evaluate(()=>[...document.querySelectorAll('h2')].find(e=>/Unwritten/.test(e.textContent)).getBoundingClientRect().top+scrollY);
console.log(await p.evaluate(()=>[document.querySelectorAll('iframe').length,document.querySelectorAll('figure').length,document.querySelectorAll('h2').length,document.documentElement.scrollWidth]));
await p.screenshot({path:'sec6.png',fullPage:true,clip:{x:0,y,width:800,height:6400}});await b.close();})();
