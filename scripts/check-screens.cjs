// Opens every screen at desktop, tablet and phone widths. Fails on script errors or sideways overflow.
const path=require('path'),fs=require('fs'),{pathToFileURL}=require('url');const {chromium}=require('playwright');
const URL0=pathToFileURL(path.join(__dirname,'..','index.html')).href,OUT=path.join(__dirname,'..','test-output');fs.mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch();const err=[];
for(const [n,w,h,th] of [['d',1440,900,'light'],['m',390,844,'light'],['p',720,900,'dark']]){const c=await b.newContext({viewport:{width:w,height:h},colorScheme:th});const p=await c.newPage();p.on('pageerror',e=>err.push(n+' '+p.url().split('#')[1]+' '+e.message));p.on('console',m=>m.type()=='error'&&!/ERR_|Failed to load/.test(m.text())&&err.push(n+' '+m.text().slice(0,300)));
for(const r of ['overview','insights','insights-capacity','insights-pue','insights-ch03','insights-pump','insights-halld','insights-ch05','insights-ct02','thermal','thermal-halls','thermal-forecast','energy','equipment','equipment-ch-03','equipment-ct-04','equipment-compare-ch-03-ch-01','rounds','rounds-t-06','rounds-handoff','service','service-inv-1042','reports','data','equipment-health-watch','equipment-uninterrupted']){await p.goto(URL0+'#'+r);await p.waitForTimeout(120);const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(o>0)err.push(n+' '+r+' overflow '+o);
await p.screenshot({path:path.join(OUT,`${n}-${r}.png`),fullPage:true})}await c.close()}
console.log(err.join('\n')||'All screens clean');await b.close();process.exit(err.length?1:0)})()
