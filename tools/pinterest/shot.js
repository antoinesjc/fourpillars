const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:1500},deviceScaleFactor:1});
for(const k of require('/tmp/pins2/pins.json').map(x=>x.key)){await p.goto('file:///tmp/pins2/'+k+'.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(150);
const over=await p.evaluate(()=>{const v=document.querySelector('.vis');return v.scrollHeight>v.clientHeight+2||document.querySelector('.pin').scrollHeight>1500});
if(over)console.log('OVERFLOW',k);
await p.screenshot({path:'/tmp/pins2/out/'+k+'.jpg',type:'jpeg',quality:90});}
await b.close();})();
