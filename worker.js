'use strict';
importScripts('wasm_exec.js');
const go = new Go();
let ready = false;
(async () => {
  try {
    const response = await fetch('converter.wasm');
    if (!response.ok) throw new Error(`converter.wasm: HTTP ${response.status}`);
    const bytes = await response.arrayBuffer();
    const {instance} = await WebAssembly.instantiate(bytes, go.importObject);
    go.run(instance).catch(error => postMessage({type:'fatal', error:String(error)}));
    if (typeof self.nwnDecompile !== 'function') throw new Error('Could not initialize the converter');
    ready = true;
    postMessage({type:'ready'});
  } catch (error) { postMessage({type:'fatal',error:String(error)}); }
})();
onmessage = (event) => {
  if (!ready) { postMessage({type:'result', id:event.data.id, result:{error:'Converter is not ready yet.'}}); return; }
  try {
    const result = JSON.parse(self.nwnDecompile(new Uint8Array(event.data.buffer), !!event.data.keepSplits));
    postMessage({type:'result',id:event.data.id,result});
  } catch(error) { postMessage({type:'result',id:event.data.id,result:{error:String(error)}}); }
};
