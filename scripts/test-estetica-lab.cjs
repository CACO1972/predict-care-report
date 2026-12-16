/* Run with Playwright installed and Chromium available: node scripts/test-estetica-lab.cjs */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:900},acceptDownloads:true});
 const failures=[];const requests=[];page.on('pageerror',e=>failures.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
 await page.goto(pathToFileURL(path.join(__dirname,'../public/estetica-lab.html')).href);
 await page.getByRole('button',{name:'Ejemplo esquemático'}).click();
 const click=async(x,y)=>{const r=await page.locator('#view').boundingBox();return page.mouse.click(r.x+x*r.width/800,r.y+y*r.height/800)};
 for(const [x,y] of [[285,300],[515,300],[400,90],[400,245],[400,425],[400,690],[400,468],[400,535],[263,500],[537,500]])await click(x,y);
 assert.match(await page.locator('#metrics').innerText(),/Inclinación bipupilar/);
 assert.match(await page.locator('#metrics').innerText(),/Tercios superior/);
 assert.match(await page.locator('#metrics').innerText(),/\+0\.0°/);
 await page.getByRole('button',{name:'Rehabilitación unitaria'}).click();
 for(const [x,y] of [[340,471],[395,471],[395,532],[340,532]])await click(x,y);
 await page.getByRole('button',{name:'Cerrar contorno'}).click();
 for(const [x,y] of [[405,469],[465,469],[465,535],[405,535]])await click(x,y);
 await page.getByRole('button',{name:'Cerrar zona'}).click();
 await page.getByRole('button',{name:'Componer ensayo'}).click();
 assert.match(await page.locator('#verify').innerText(),/0 píxeles RGBA alterados fuera/);
 const independent=await page.evaluate(()=>{let changed=0,outside=0;for(let y=0;y<800;y++)for(let x=0;x<800;x++){const i=(y*800+x)*4;if([0,1,2,3].some(k=>state.src.data[i+k]!==state.result.data[i+k])){changed++;if(!inside(x+.5,y+.5,state.target))outside++}}return{changed,outside}});
 assert.ok(independent.changed>0);assert.equal(independent.outside,0);
 await page.screenshot({path:'/tmp/implantx-estetica-desktop.png',fullPage:true});
 const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'Exportar PNG'}).click();const download=await downloadPromise;assert.equal(download.suggestedFilename(),'ensayo-unitario-evaluacion.png');
 await page.getByRole('button',{name:'Ver original'}).click();assert.equal(await page.locator('#download').isDisabled(),true);
 await page.getByRole('button',{name:'Ver trabajo'}).click();
 // An altered alignment must invalidate the old derived image.
 await page.locator('#shiftY').fill('9');assert.equal(await page.locator('#download').isDisabled(),true);
 await page.getByRole('button',{name:'Componer ensayo'}).click();assert.match(await page.locator('#verify').innerText(),/0 píxeles RGBA/);
 // Overlapping masks must be rejected without exposing the previous result.
 await page.getByRole('button',{name:'Marcar zona'}).click();
 for(const [x,y] of [[345,475],[390,475],[390,525],[345,525]])await click(x,y);
 await page.getByRole('button',{name:'Cerrar zona'}).click();
 await page.getByRole('button',{name:'Componer ensayo'}).click();assert.match(await page.locator('#status').innerText(),/superponen/);assert.equal(await page.locator('#download').isDisabled(),true);
 await page.getByRole('button',{name:'Borrar imagen'}).click();assert.equal(await page.locator('#view').isHidden(),true);
 const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:1,hasTouch:true});
 mobile.on('pageerror',e=>failures.push(e.message));
 await mobile.goto(pathToFileURL(path.join(__dirname,'../public/estetica-lab.html')).href);
 await mobile.getByRole('button',{name:'Ejemplo esquemático'}).click();
 assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await mobile.screenshot({path:'/tmp/implantx-estetica-mobile.png',fullPage:true});
 assert.deepEqual(requests,[]);assert.deepEqual(failures,[]);
 console.log('PASS: facial references, thirds, mirror composition, independent outside-mask equality, PNG export, original toggle, invalidation, overlap rejection, clear, mobile width, zero HTTP requests and zero JS page errors. Pixels changed:',independent.changed);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
