// Build-time only: package official assets as same-origin JavaScript modules.
// No data from any browser or patient is handled by this script.
import {mkdtemp, readFile, writeFile, mkdir, rm, cp, stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const dest=join(root,'public','estetica-model','vendor');
const version='0.10.21';
const modelURL='https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const modelSHA='64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff';
const hash=b=>createHash('sha256').update(b).digest('hex');
const tmp=await mkdtemp(join(tmpdir(),'estetica-model-'));
try {
  await rm(dest,{recursive:true,force:true});
  const packed=JSON.parse(execFileSync('npm',['pack','--ignore-scripts','--json','--pack-destination',tmp,'@mediapipe/tasks-vision@'+version],{encoding:'utf8',timeout:90000,maxBuffer:4*1024*1024}));
  if(packed.length!==1||packed[0].version!==version||!/^mediapipe-tasks-vision-0\.10\.21\.tgz$/.test(packed[0].filename))throw Error('Unexpected npm artifact');
  execFileSync('tar',['-xzf',join(tmp,packed[0].filename),'-C',tmp],{timeout:30000});
  const pkg=join(tmp,'package');
  const meta=JSON.parse(await readFile(join(pkg,'package.json'),'utf8'));
  if(meta.name!=='@mediapipe/tasks-vision'||meta.version!==version)throw Error('SDK package mismatch');
  const response=await fetch(modelURL,{redirect:'error',signal:AbortSignal.timeout(60000)});
  if(!response.ok)throw Error('Model HTTP '+response.status);
  const model=Buffer.from(await response.arrayBuffer());
  if(model.length!==3758596||hash(model)!==modelSHA)throw Error('Unexpected model bytes');
  const assets=join(tmp,'prepared');await mkdir(assets);
  await cp(join(pkg,'vision_bundle.mjs'),join(assets,'vision_bundle.mjs'));
  const binaryHashes={simd:'f00ec4731faa23b3e714d00e88d4d10e2df5c0a427d3a2b4ae6e3526fdd14ef7',nosimd:'3821ea9b1f7fb8c549ef2a064ef5c85750bf375c545a49fd6eea0df44a95f1f4'};
  for(const [name,file] of [['simd','vision_wasm_internal'],['nosimd','vision_wasm_nosimd_internal']]){
    const loader=await readFile(join(pkg,'wasm',file+'.js'));
    const wasm=await readFile(join(pkg,'wasm',file+'.wasm'));
    if(hash(wasm)!==binaryHashes[name])throw Error('Unexpected WASM binary '+name);
    if(loader.length<20000||loader.length>1000000)throw Error('Unexpected WASM loader');
    await writeFile(join(assets,name+'.mjs'),'export const loader='+JSON.stringify(loader.toString('base64'))+';\nexport const wasm='+JSON.stringify(wasm.toString('base64'))+';\n');
  }
  await writeFile(join(assets,'model.mjs'),'export default '+JSON.stringify(model.toString('base64'))+';\n');
  let license='MediaPipe Tasks Vision '+version+' · Google LLC. SDK and model card license: Apache-2.0.\nSource: https://github.com/google-ai-edge/mediapipe\nModel card: https://huggingface.co/litert-community/MediaPipe-FaceLandmarker\nApache License: https://www.apache.org/licenses/LICENSE-2.0\nModel SHA-256: '+modelSHA+'\n';
  for(const f of ['LICENSE','LICENSE.txt','NOTICE','NOTICE.txt','README.md']){try{const body=await readFile(join(pkg,f),'utf8');await writeFile(join(assets,f),body)}catch{}}
  await writeFile(join(assets,'PROVENANCE.txt'),license);
  await mkdir(dest,{recursive:true});await cp(assets,dest,{recursive:true});
  console.log('[estetica-model] READY: verified model SHA-256; MediaPipe '+version+'; local static modules prepared.');
} catch(e) {
  // Fail closed for the optional feature; don't break ImplantX or manual lab.
  await rm(dest,{recursive:true,force:true});
  console.warn('[estetica-model] UNAVAILABLE: '+(e?.message||e));
} finally { await rm(tmp,{recursive:true,force:true}); }
