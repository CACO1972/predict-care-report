/* Requires @napi-rs/canvas (headless native canvas). Tests the shipped inline script. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,ImageData}=require('@napi-rs/canvas');
const html=fs.readFileSync(path.join(__dirname,'../public/estetica-lab.html'),'utf8');
const ids=new Map();
function el(){return{children:[],dataset:{},value:'',textContent:'',classList:{toggle(){}},setAttribute(){},addEventListener(){},appendChild(x){this.children.push(x)},append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x}}}
const canvas=createCanvas(1,1);canvas.addEventListener=()=>{};ids.set('view',canvas);
const document={getElementById(id){if(!ids.has(id))ids.set(id,el());return ids.get(id)},createElement(tag){return tag==='canvas'?createCanvas(1,1):el()}};
for(const [id,v] of [['shiftX',0],['shiftY',0],['rotation',0],['scale',100]])document.getElementById(id).value=v;
const env=vm.createContext({document,ImageData,console,Math,Uint8ClampedArray});
vm.runInContext(html.match(/<script>([\s\S]+)<\/script>/)[1],env);
const run=s=>vm.runInContext(s,env);
run('load(makeDemo())');
run("state.face={p1:{x:285,y:300},p2:{x:515,y:300},hair:{x:400,y:90},glabella:{x:400,y:245},subnasal:{x:400,y:425},chin:{x:400,y:690},d1:{x:400,y:468},d2:{x:400,y:535},m1:{x:263,y:500},m2:{x:537,y:500}};render()");
assert.ok(ids.get('metrics').children.some(r=>r.children[0].textContent==='Tercios superior / medio / inferior'));
assert.ok(ids.get('metrics').children.some(r=>r.children[1].textContent==='+0.0°'));
run("setMode('tooth');state.donor=[{x:340,y:471},{x:395,y:471},{x:395,y:532},{x:340,y:532}];state.target=[{x:405,y:469},{x:465,y:469},{x:465,y:535},{x:405,y:535}];state.closedD=state.closedT=true;state.edit=null;compose()");
assert.match(ids.get('verify').textContent,/0 píxeles RGBA alterados fuera/);
const result=run(`(()=>{let changed=0,outside=0;for(let y=0;y<800;y++)for(let x=0;x<800;x++){const i=(y*800+x)*4;if([0,1,2,3].some(k=>state.src.data[i+k]!==state.result.data[i+k])){changed++;if(!(x>=405&&x<465&&y>=469&&y<535))outside++}}return [changed,outside]})()`);
assert.ok(result[0]>0);assert.equal(result[1],0);
fs.writeFileSync('/tmp/implantx-estetica-demo.png',canvas.toBuffer('image/png'));
run("state.target=[{x:345,y:475},{x:390,y:475},{x:390,y:525},{x:345,y:525}];compose()");
assert.match(ids.get('status').textContent,/superponen/);assert.equal(run('state.result'),null);
assert.equal(run('polygonValid([{x:0,y:0},{x:10,y:10},{x:0,y:10},{x:10,y:0}])'),false);
run('clearAll()');assert.equal(run('state.src'),null);
assert.match(html,/connect-src blob:/);
assert.doesNotMatch(html,/connect-src[^;]*https?:/);
// A deterministic 478-point fixture exercises the mapper, not neural inference.
const fixture=Array.from({length:478},()=>({x:.5,y:.5}));
for(const [i,x,y] of [[468,.35,.38],[473,.65,.38],[61,.33,.63],[291,.67,.63],[168,.5,.36],[2,.50,.53],[152,.5,.84]])fixture[i]={x,y};
env.fixture=fixture;
const mapped=run('mapFaceProposals([fixture],800,800)');
assert.equal(Object.keys(mapped).length,7);assert.equal(mapped.p1.x,280);assert.equal(mapped.p2.x,520);
assert.equal(mapped.hair,undefined);assert.equal(mapped.d1,undefined);assert.equal(mapped.d2,undefined);
assert.throws(()=>run('mapFaceProposals([],800,800)'),/No se detectó/);
assert.throws(()=>run('mapFaceProposals([fixture,fixture],800,800)'),/varios rostros/);
assert.throws(()=>run('mapFaceProposals([fixture.slice(0,100)],800,800)'),/malla/);
run("load(makeDemo());setMode('face');state.proposed=mapFaceProposals([fixture],800,800);nextProposal();render()");
assert.equal(ids.get('metrics').children.length,0);
assert.equal(ids.get('download').disabled,true);
ids.get('acceptProposal').onclick();
assert.equal(run('Object.keys(state.face).length'),1);assert.equal(run('Object.keys(state.proposed).length'),6);
assert.equal(ids.get('download').disabled,true);
ids.get('clearProposals').onclick();assert.equal(run('Object.keys(state.proposed).length'),0);
assert.equal(run('Object.keys(state.face).length'),1);
assert.equal(ids.get('download').disabled,false);
console.log('PASS: 478-point mapping fixture, no fabricated dental/hair points, no-face/multiple-face/incomplete-mesh rejection, proposal gating and acceptance. (No neural inference executed in this test.)');
console.log('PASS: core geometry, reference projections, mirror composition, independent pixel equality outside target rectangle, overlap/self-intersection rejection, clear. Changed pixels:',result[0]);

// Dental region-growing: use the same schematic donor and separate target.
run("load(makeDemo(),true);setMode('tooth')");
const seg=run("segmentTooth(state.src,makeROI({x:333,y:465},{x:402,y:541},800,800),{x:366,y:500},26)");
assert.ok(seg.quality.ok,seg.quality.reason);assert.ok(seg.quality.area>2500&&seg.quality.area<5000);
env.seg=seg;
assert.equal(run("maskContains(seg,366,500)"),true);
assert.equal(run("maskContains(seg,407,500)"),false);
assert.equal(run("maskContains(seg,333,465)"),false);
// A box that cuts through the enamel is rejected, never accepted automatically.
const cut=run("segmentTooth(state.src,makeROI({x:350,y:480},{x:390,y:524},800,800),{x:366,y:500},26)");
assert.equal(cut.quality.ok,false);assert.ok(cut.quality.border>0);
assert.throws(()=>run("makeROI({x:0,y:0},{x:800,y:800},800,800)"),/demasiado grande/);
assert.throws(()=>run("segmentTooth(state.src,makeROI({x:333,y:465},{x:402,y:541},800,800),{x:333,y:465},26)"),/lejos del borde/);
// A separate painted component fails the connectivity gate.
run("paintToothMask(seg,{x:334,y:466},1,true,state.src)");
assert.equal(seg.quality.ok,false);
run("paintToothMask(seg,{x:334,y:466},3,false,state.src)");
assert.ok(seg.quality.ok,seg.quality.reason);
// Simulate user confirmation, then run the actual raster-guided composer.
run("state.segCandidate=seg;state.segStage='review';acceptSeg()");
assert.equal(run("state.closedD"),true);assert.ok(run("state.donorMask.mask.length")>0);assert.equal(run("state.edit"),"target");
run("state.target=[{x:405,y:467},{x:468,y:467},{x:468,y:537},{x:405,y:537}];state.closedT=true;state.edit=null;compose()");
assert.match(ids.get('verify').textContent,/0 píxeles RGBA alterados fuera/);
const rasterCheck=run(`(()=>{let changed=0,outside=0,badDonor=0;const dc=center(state.donor),tc=center(state.target);for(let y=0;y<800;y++)for(let x=0;x<800;x++){const i=(y*800+x)*4;if([0,1,2,3].some(k=>state.src.data[i+k]!==state.result.data[i+k])){changed++;if(!(x>=405&&x<468&&y>=467&&y<537))outside++;const sx=Math.floor(dc.x-(x+.5-tc.x)),sy=Math.floor(dc.y+y+.5-tc.y);if(!maskContains(state.donorMask,sx+.5,sy+.5))badDonor++}}return [changed,outside,badDonor]})()`);
assert.ok(rasterCheck[0]>0);assert.equal(rasterCheck[1],0);assert.equal(rasterCheck[2],0);
fs.writeFileSync('/tmp/implantx-seg-demo.png',canvas.toBuffer('image/png'));
run("clearAll()");assert.equal(run("state.donorMask"),null);assert.equal(run("state.segCandidate"),null);
console.log('PASS: click-guided dental segmentation on a schematic image, bounding/seed gates, brush, confirmation, actual raster-guided tooth composition. Mask pixels:',seg.quality.area,'Changed:',rasterCheck[0],'Outside mask:',rasterCheck[1],'Outside donor mask:',rasterCheck[2]);
