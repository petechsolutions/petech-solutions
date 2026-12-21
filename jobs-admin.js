(async function(){
const el=id=>document.getElementById(id);
let jobs=[], editing=-1;
const fields=['title','employer','location','sector','deadline','url'];
function clear(){editing=-1;el('job-form').reset();}
function render(){
 const list=el('admin-list');list.replaceChildren();
 jobs.forEach((j,i)=>{
  const p=document.createElement('p');p.textContent=j.title+' — '+j.employer+' — '+j.deadline+' ';
  const edit=document.createElement('button');edit.type='button';edit.textContent='Edit';edit.onclick=()=>{editing=i;fields.forEach(k=>el(k).value=j[k]||'');};
  const del=document.createElement('button');del.type='button';del.textContent='Remove';del.onclick=()=>{if(confirm('Remove this listing?')){jobs.splice(i,1);clear();render();}};
  p.append(edit,document.createTextNode(' '),del);list.append(p);
 });
}
el('job-form').onsubmit=e=>{e.preventDefault();const j={};fields.forEach(k=>j[k]=el(k).value.trim());try{if(new URL(j.url).protocol!=='https:')throw Error();}catch(_){el('status').textContent='Enter an HTTPS application URL.';return;}
 if(editing<0)jobs.push(j);else jobs[editing]=j;clear();render();el('status').textContent='Local changes ready to copy or export.';};
el('cancel').onclick=clear;
el('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(jobs,null,2)+'\n'],{type:'application/json'}));a.download='manual-jobs.json';a.click();URL.revokeObjectURL(a.href);};
el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(JSON.stringify(jobs,null,2)+'\n');el('status').textContent='Copied. Open the GitHub editor, paste and commit.';}catch(_){el('status').textContent='Clipboard unavailable. Download manual-jobs.json instead.';}};
try{const r=await fetch('https://raw.githubusercontent.com/petechsolutions/petech-solutions/main/manual-jobs.json',{cache:'no-cache'});if(!r.ok)throw Error();const data=await r.json();if(!Array.isArray(data))throw Error();jobs=data;render();}catch(_){el('status').textContent='Could not load current listings. Reload before making changes.';el('export').disabled=true;el('copy').disabled=true;}
})();