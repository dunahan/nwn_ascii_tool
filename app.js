'use strict';
const $ = id => document.getElementById(id);
const input=$('files'), drop=$('drop'), button=$('convert'), status=$('status');
let selected=[], worker=null, ready=false, busy=false, nextId=0, pending=null;
const setStatus=(message,error=false)=>{status.textContent=message;status.classList.toggle('error',error)};
function update(){ $('selection').textContent=selected.length ? `${selected.length} file${selected.length===1?'':'s'} selected` : 'No files selected'; button.disabled=!ready||busy||!selected.length; input.disabled=busy; $('splits').disabled=busy; }
function failPending(error){if(pending){const p=pending;pending=null;clearTimeout(p.timer);p.reject(new Error(error));}}
function startWorker(){
  if(worker)worker.terminate(); ready=false; update();
  setStatus('Loading converter …');
  try { worker=new Worker('worker.js'); } catch(e) {setStatus('Could not load the converter. Please open the page via HTTP(S).',true);return;}
  const current=worker;
  worker.onmessage=({data})=>{
    if(current!==worker)return;
    if(data.type==='ready'){ready=true;setStatus('Ready · Files are processed locally.');update();}
    else if(data.type==='fatal'){ready=false;failPending(data.error);setStatus('Converter error: '+data.error,true);update();}
    else if(data.type==='result'&&pending&&data.id===pending.id){const p=pending;pending=null;clearTimeout(p.timer);p.resolve(data.result);}
  };
  worker.onerror=(e)=>{e.preventDefault();if(current!==worker)return;ready=false;failPending(e.message||'Web Worker terminated');setStatus('Could not load the converter. Please open the page via HTTP(S).',true);update();};
}
function convert(buffer,keepSplits){return new Promise((resolve,reject)=>{
  const id=++nextId;
  const timer=setTimeout(()=>{if(pending&&pending.id===id){pending=null;reject(new Error('60-second time limit exceeded; restarting converter.'));startWorker();}},60000);
  pending={id,resolve,reject,timer};
  try{worker.postMessage({id,buffer,keepSplits},[buffer]);}catch(e){failPending(e.message);}
});}
function choose(files){if(busy)return;selected=Array.from(files);update();}
input.addEventListener('change',()=>choose(input.files));
for(const event of ['dragenter','dragover'])drop.addEventListener(event,e=>{e.preventDefault();if(!busy)drop.classList.add('over');});
for(const event of ['dragleave','drop'])drop.addEventListener(event,e=>{e.preventDefault();drop.classList.remove('over');});
drop.addEventListener('drop',e=>choose(e.dataTransfer.files));
function download(name,text){const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function addResult(file,result){
  $('results-section').hidden=false;
  const bad=!!result.error, card=element('article','result '+(bad?'error':'success'));
  const head=element('div','resulthead'), info=element('div');
  info.append(element('div','result-name',file.name),element('div','meta',bad?'Not converted: '+result.error:`Model: ${result.name || '–'} · ${result.nodes} nodes · ${result.animations} animations`));
  head.append(info);
  if(!bad){const actions=element('div','downloads'); const base=file.name.replace(/\.mdl$/i,'');
    const mdl=element('button','', 'ASCII .mdl ↓');mdl.addEventListener('click',()=>download(base+'.ascii.mdl',result.ascii));actions.append(mdl);
    if(result.wok){const wok=element('button','','Walkmesh .wok ↓');wok.addEventListener('click',()=>download(base+'.wok',result.wok));actions.append(wok);} head.append(actions);
  }
  card.append(head);
  const messages=[...(result.warnings||[]).map(x=>'Warning: '+x.message),...(result.notes||[]).map(x=>'Note: '+x.message)];
  if(messages.length){const ul=element('ul','warnings');for(const m of messages)ul.append(element('li','',m));card.append(ul);}
  $('results').append(card);
}
button.addEventListener('click',async()=>{
  if(busy||!ready||!selected.length)return;
  busy=true;const files=[...selected],keep=$('splits').checked;update();
  for(let i=0;i<files.length;i++){
    const f=files[i];setStatus(`Processing ${i+1} of ${files.length}: ${f.name}`);
    try{
      if(!/\.mdl$/i.test(f.name))throw new Error('Please select an .mdl file.');
      if(f.size<12||f.size>40*1024*1024)throw new Error('File size must be between 12 bytes and 40 MiB.');
      if(!ready)throw new Error('Converter is not ready. Please try again.');
      const r=await convert(await f.arrayBuffer(),keep);addResult(f,r);
    }catch(e){addResult(f,{error:e.message||String(e)});}
  }
  busy=false;selected=[];input.value='';update();setStatus(ready?'Done. Download the results below.':'Converter not ready; reload the page if necessary.',!ready);
});
$('clear').addEventListener('click',()=>{$('results').replaceChildren();$('results-section').hidden=true;});
startWorker();
