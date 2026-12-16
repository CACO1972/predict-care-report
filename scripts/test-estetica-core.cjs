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

// Anatomically aligned post-treatment engine on the schematic case.
run("load(makeDemo(),true);setMode('tooth',true);state.donor=[{x:337,y:469},{x:398,y:469},{x:398,y:535},{x:337,y:535}];state.target=[{x:403,y:467},{x:468,y:467},{x:468,y:538},{x:403,y:538}];state.closedD=state.closedT=true;state.edit=null;state.anchors={dI:{x:367.5,y:531},dC:{x:367.5,y:473},tI:{x:435.5,y:533},tC:{x:435.5,y:473},planeA:{x:300,y:531},planeB:{x:470,y:531}}");
ids.get('fdiTarget').value='21';ids.get('confirmHomolog').checked=true;
assert.equal(run("fdiHomolog('21')"),'11');assert.equal(run("fdiHomolog('31')"),'41');
assert.throws(()=>run("anatomicalGeometry('21',{...state.anchors,planeA:null},donorContains,(x,y)=>inside(x,y,state.target))"),/plano incisal/);
const g=run("anatomicalGeometry('21',state.anchors,donorContains,(x,y)=>inside(x,y,state.target))");
assert.equal(g.height,58);assert.equal(g.targetHeight,58);assert.equal(g.tI.y,531);assert.equal(g.plannedC.y,473);
assert.throws(()=>run("anatomicalCompose({src:state.src,base:state.src,donor:state.donor,target:[{x:428,y:467},{x:445,y:467},{x:445,y:538},{x:428,y:538}],anchors:state.anchors,fdi:'21',previous:[]})"),/recorta la silueta/);
assert.throws(()=>run("anatomicalCompose({src:state.src,base:state.src,donor:state.donor,target:state.target,anchors:{...state.anchors,dI:{x:367.5,y:515},dC:{x:367.5,y:486},tI:{x:435.5,y:515},tC:{x:435.5,y:486},planeA:{x:300,y:515},planeB:{x:470,y:515}},fdi:'21',previous:[]})"),/extremos visibles/);

run("composeClinical()");
assert.ok(run("state.draft"),ids.get('status').textContent);
assert.equal(run("state.draft.outside"),0);
assert.equal(run("state.draft.shift.join(',')"),'0,0,0');
assert.equal(ids.get('download').disabled,true);assert.equal(ids.get('approveUnit').disabled,true);
assert.ok(run("state.draft.changed")>2000);
const changedClinical=run("state.draft.changed");
ids.get('reviewColor').checked=true;run("render()");
assert.equal(ids.get('approveUnit').disabled,false);
run("approveClinical()");assert.equal(run("state.units.length"),1);assert.equal(run("state.units[0].fdi"),'21');assert.equal(ids.get('download').disabled,false);
assert.equal(run("verifyCase(state.src,state.committed,state.units.map(u=>u.target)).outside"),0);
run("state.split=50;render()");
assert.equal(run("verifyCase(state.src,state.committed,state.units.map(u=>u.target)).outside"),0);
run("state.split=100;render()");
fs.writeFileSync('/tmp/implantx-anatomic-demo.png',canvas.toBuffer('image/png'));
assert.throws(()=>run("anatomicalCompose({src:state.src,base:state.committed,donor:[{x:337,y:469},{x:398,y:469},{x:398,y:535},{x:337,y:535}],target:state.units[0].target,anchors:{},fdi:'21',previous:state.units})"),/ya fue aprobada/);
run("undoClinical()");assert.equal(run("state.committed"),null);assert.equal(run("state.units.length"),0);
console.log('PASS: upper central homolog height exactly 58 px, incisal reference snapped to matching level, no shade adjustment, staged review & approval and undo. Changed pixels:',changedClinical);

// Independent multi-unit image: two separated donor patches and two empty targets.
// This is only a deterministic test fixture, not a patient or diagnostic image.
run(`(()=>{
 const c=document.createElement('canvas');c.width=400;c.height=320;const v=c.getContext('2d');v.fillStyle='#663b3c';v.fillRect(0,0,400,320);
 for(const [x,col] of [[55,'#dcc59e'],[135,'#eee1cb']]){const gd=v.createLinearGradient(x,100,x+40,170);gd.addColorStop(0,col);gd.addColorStop(1,'#c4ad92');v.fillStyle=gd;v.fillRect(x,100,40,70)}
 load(c,true);setMode('tooth',true)
})()`);
const multi=run(`(()=>{
 const poly=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
 const anchors=(d,t)=>({dI:{x:d+20,y:166},dC:{x:d+20,y:104},tI:{x:t+20,y:166},tC:{x:t+20,y:104},color:{x:155,y:125}});
 const first=anatomicalCompose({src:state.src,base:state.src,donor:poly(55,100,40,70),target:poly(220,100,40,70),anchors:anchors(55,220),fdi:'22',colorEnabled:true,previous:[]});
 const u={fdi:'22',target:poly(220,100,40,70),patch:first.patch};
 const second=anatomicalCompose({src:state.src,base:first.out,donor:poly(135,100,40,70),target:poly(300,100,40,70),anchors:anchors(135,300),fdi:'23',colorEnabled:false,previous:[u]});
 const u2={fdi:'23',target:poly(300,100,40,70),patch:second.patch};
 const rebuilt=rebuildCase(state.src,[u,u2]);
 let independentOutside=0,firstChanged=0,secondChanged=0,firstLost=0,rebuildMismatch=0;
 for(let y=0;y<320;y++)for(let x=0;x<400;x++){const i=(y*400+x)*4,changed=!samePixel(state.src.data,second.out.data,i),in1=x>=220&&x<260&&y>=100&&y<170,in2=x>=300&&x<340&&y>=100&&y<170;
  if(changed&&!in1&&!in2)independentOutside++;if(changed&&in1)firstChanged++;if(changed&&in2)secondChanged++;
  if(in1&&!samePixel(first.out.data,second.out.data,i))firstLost++;if(!samePixel(rebuilt.data,second.out.data,i))rebuildMismatch++;
 }
 let overlapBlocked=false;try{anatomicalCompose({src:state.src,base:first.out,donor:poly(135,100,40,70),target:poly(240,100,40,70),anchors:anchors(135,240),fdi:'24',colorEnabled:false,previous:[u]})}catch(e){overlapBlocked=/invade|previa/.test(e.message)}
 return{independentOutside,firstChanged,secondChanged,firstLost,rebuildMismatch,overlapBlocked,shift:first.shift};
})()`);
assert.equal(multi.independentOutside,0);assert.ok(multi.firstChanged>0&&multi.secondChanged>0);assert.equal(multi.firstLost,0);assert.equal(multi.rebuildMismatch,0);assert.equal(multi.overlapBlocked,true);
assert.ok(multi.shift[0]>=-3&&multi.shift[0]<=2);assert.ok(Math.abs(multi.shift[1])<=2&&Math.abs(multi.shift[2])<=2);
run("clearAll()");assert.equal(run("state.committed"),null);assert.equal(run("state.units.length"),0);
console.log('PASS: two sequential units, disjoint-mask enforcement, reconstruction & preservation, capped color harmonization. First/second changed pixels:',multi.firstChanged,multi.secondChanged,'Outside union:',multi.independentOutside);
