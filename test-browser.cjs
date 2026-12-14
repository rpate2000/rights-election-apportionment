const {chromium}=require("playwright"),assert=require("node:assert/strict"),http=require("node:http"),fs=require("node:fs"),path=require("node:path");
async function main(){
 const files={"":"index.html","app.js":"app.js","sample.json":"sample.json"};
 const server=http.createServer((req,res)=>{const file=files[req.url.slice(1)];if(!file){res.writeHead(404).end();return} res.setHeader("Content-Type",file.endsWith("js")?"text/javascript":file.endsWith("json")?"application/json":"text/html");res.end(fs.readFileSync(path.join(__dirname,file)))});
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
 const base=await page.locator("#summary").textContent();
 if(process.env.SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,"rights-"+width+".png"),fullPage:true});
 await page.selectOption("#issue","RGT-102"); await page.fill("#cutoff","52"); await page.selectOption("#grace","8"); await page.fill("#pool","300"); await page.selectOption("#policy","timestamp"); await page.selectOption("#cohort","2"); await page.fill("#minimum","40");
 const el=page.locator("#summary"); assert.match(await el.textContent(),/View only: Minimum extra request.*300 extra shares awarded/);
 const dl=page.waitForEvent("download");await page.click("#download"); const d=await dl;const csv=fs.readFileSync(await d.path(),"utf8").split("\n");
 assert.equal(csv.length-1,parseInt(await page.locator("#count").textContent())); assert(csv.slice(1).every(r=>{const s=r.split(",");return s[0]==="RGT-102"&&s[2]==="Advisory"&&+s[7]>=40}));
 await page.fill("#minimum","100");assert.match(await page.locator("#rows").textContent(),/No accounts/);
 await page.getByRole("button",{name:"Restore baseline"}).click();
 await el.getByText(/Baseline restored/).count();
 await page.waitForFunction(()=>document.querySelector("#count").textContent==="180 rows");
 assert.equal((await el.textContent()).match(/\d[\d,]* extra shares awarded/)[0],base.match(/\d[\d,]* extra shares awarded/)[0]);assert.deepEqual(errors,[]);
 console.log(width+"px: keyboard, combined what-if, matching CSV, empty state, reset, reduced motion");
 await page.close();
 }
 } finally {await browser?.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
