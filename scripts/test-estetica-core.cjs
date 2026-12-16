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
assert.match(html,/connect-src 'none'/);
console.log('PASS: core geometry, reference projections, mirror composition, independent pixel equality outside target rectangle, overlap/self-intersection rejection, clear. Changed pixels:',result[0]);
