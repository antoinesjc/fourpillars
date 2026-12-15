const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:1500},deviceScaleFactor:1});
for(const k of process.argv.slice(2)){await p.goto('file:///tmp/pins/'+k+'.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(400);
await p.screenshot({path:'/tmp/pins/out/'+k+'.jpg',type:'jpeg',quality:92});}
await b.close();})();
