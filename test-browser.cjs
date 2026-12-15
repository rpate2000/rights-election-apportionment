const {chromium}=require("playwright"),assert=require("node:assert/strict"),http=require("node:http"),fs=require("node:fs"),path=require("node:path");
async function main(){
 const files=Object.assign(Object.create(null),{"":"index.html","app.js":"app.js","sample.json":"sample.json"});
 const server=http.createServer((req,res)=>{const file=files[new URL(req.url,"http://127.0.0.1").pathname.slice(1)];if(!file){res.writeHead(404).end();return} res.setHeader("Content-Type",file.endsWith("js")?"text/javascript":file.endsWith("json")?"application/json":"text/html");res.end(fs.readFileSync(path.join(__dirname,file)))});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 let browser;
 try {
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
 const url="http://127.0.0.1:"+server.address().port+"/";
 for(const width of [1440,390,320]){
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:"reduce",acceptDownloads:true});
 const errors=[];page.on("pageerror",err=>errors.push(err.message));
 await page.goto(url);
 await page.waitForFunction(()=>document.querySelector("#count").textContent==="180 rows");
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.equal(await page.locator(".rung").first().evaluate(e=>getComputedStyle(e).animationName),"none");
 await page.keyboard.press("Tab");
 assert.equal(await page.evaluate(()=>document.activeElement.id),"issue");
 const panel=page.getByRole("region",{name:"What changed?"});
 assert(await panel.isVisible());
 const summary=panel.getByRole("status");
 const base=await summary.textContent();
 assert.match(base,/1,750 extra shares awarded.*99 accounts received extra shares/);
 const download=async()=>{const pending=page.waitForEvent("download");await page.click("#download");const file=await pending;return fs.readFileSync(await file.path(),"utf8").trim().split("\n").slice(1).map(row=>row.split(","));};
 const before=await download();
 await page.selectOption("#policy","timestamp");
 const after=await download();
 assert.match(await summary.textContent(),/1,750 extra shares awarded.*99 accounts changed award.*38 accounts received extra shares/);
 const awards=rows=>new Map(rows.map(row=>[row[1],+row[8]]));
 const a=awards(before), b=awards(after);
 assert.equal(a.size,180);assert.equal(b.size,180);
 assert.equal([...a.values()].reduce((x,y)=>x+y,0),1750);
 assert.equal([...b.values()].reduce((x,y)=>x+y,0),1750);
 assert.equal([...a.values()].filter(x=>x>0).length,99);
 assert.equal([...b.values()].filter(x=>x>0).length,38);
 assert.equal([...a].filter(([id,x])=>b.get(id)!==x).length,99);
 assert.equal(a.get("A-00003"),19);assert.equal(b.get("A-00003"),0);
 await page.getByRole("button",{name:"Restore baseline"}).click();
 await page.waitForFunction(()=>document.querySelector("#summary").textContent.includes("Baseline restored")&&document.querySelector("#policy").value==="proportional");
 assert.match(await summary.textContent(),/1,750 extra shares awarded.*99 accounts received extra shares/);
 if(process.env.SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,"rights-"+width+".png"),fullPage:true});
 await page.selectOption("#issue","RGT-102"); await page.fill("#cutoff","52"); await page.selectOption("#grace","8"); await page.fill("#pool","300"); await page.selectOption("#policy","timestamp"); await page.selectOption("#cohort","2"); await page.fill("#minimum","40");
 const el=page.locator("#summary"); assert.match(await el.textContent(),/View only: Minimum extra request.*300 extra shares awarded/);
 const dl=page.waitForEvent("download");await page.click("#download"); const d=await dl;const csv=fs.readFileSync(await d.path(),"utf8").split("\n");
 assert.equal(csv.length-1,parseInt(await page.locator("#count").textContent())); assert(csv.slice(1).every(r=>{const s=r.split(",");return s[0]==="RGT-102"&&s[2]==="Advisory"&&+s[7]>=40}));
 await page.fill("#minimum","100");assert.match(await page.locator("#rows").textContent(),/No accounts/);
 await page.getByRole("button",{name:"Restore baseline"}).click();
 await page.waitForFunction(()=>document.querySelector("#summary").textContent.includes("Baseline restored"));
 await page.waitForFunction(()=>document.querySelector("#count").textContent==="180 rows");
 assert.equal((await el.textContent()).match(/\d[\d,]* extra shares awarded/)[0],base.match(/\d[\d,]* extra shares awarded/)[0]);assert.deepEqual(errors,[]);
 console.log(width+"px: keyboard, combined what-if, allocation redistribution and CSV parity, empty state, reset, reduced motion");
 await page.close();
 }
 } finally {await browser?.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
