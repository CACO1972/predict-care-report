// The only inputs to this module are local pixels. Vendor JS modules
// are prepared at build time; the model/wasm bytes are decoded locally.
// The lab's CSP allows connection to blob: only, not HTTP(S).
const asBytes=base64=>Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
let initializing;
async function createEngine() {
  const {FaceLandmarker,FilesetResolver}=await import('./vendor/vision_bundle.mjs');
  const simd=await FilesetResolver.isSimdSupported();
  const [{loader,wasm},{default:model}]=await Promise.all([simd?import('./vendor/simd.mjs'):import('./vendor/nosimd.mjs'),import('./vendor/model.mjs')]);
  const loaderURL=URL.createObjectURL(new Blob([asBytes(loader)],{type:'text/javascript'}));
  const wasmURL=URL.createObjectURL(new Blob([asBytes(wasm)],{type:'application/wasm'}));
  try{
    return await FaceLandmarker.createFromOptions({wasmLoaderPath:loaderURL,wasmBinaryPath:wasmURL},{
      baseOptions:{modelAssetBuffer:asBytes(model),delegate:'CPU'},
      runningMode:'IMAGE',numFaces:2,minFaceDetectionConfidence:.7,minFacePresenceConfidence:.7,
      outputFaceBlendshapes:false,outputFacialTransformationMatrixes:false
    });
  } finally{URL.revokeObjectURL(loaderURL);URL.revokeObjectURL(wasmURL)}
}
export async function detectLocalFace(canvas) {
  initializing??=createEngine().catch(e=>{initializing=null;throw e});
  const engine=await initializing;
  return engine.detect(canvas).faceLandmarks;
}
