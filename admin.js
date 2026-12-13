(() => {
 const URL="https://dbyctyrdmiavslmtytig.supabase.co", KEY="sb_publishable_ZnfUfaWMUWg25m4H6GbsXA_PAYA-OT-";
 const sb=window.supabase.createClient(URL,KEY);
 const $=id=>document.getElementById(id);
 let user=null;
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 $("loginForm").addEventListener("submit",async e=>{e.preventDefault();$("loginMessage").textContent="Sending secure link…";const {error}=await sb.auth.signInWithOtp({email:$("adminEmail").value,options:{emailRedirectTo:location.origin+"/admin.html"}});$("loginMessage").textContent=error?error.message:"Check your email for the secure sign-in link.";});
 $("signOut").addEventListener("click",()=>sb.auth.signOut());
 sb.auth.onAuthStateChange((_event,session)=>{user=session?.user||null;checkAccess();});
 async function checkAccess(){
  if(!user){$("loginPanel").hidden=false;$("accessPanel").hidden=true;$("dashboard").hidden=true;$("signOut").hidden=true;return;}
  $("loginPanel").hidden=true;$("accessPanel").hidden=false;$("signOut").hidden=false;$("accessMessage").textContent="Confirming administrator permissions…";
  const {data,error}=await sb.from("admin_users").select("user_id").eq("user_id",user.id).maybeSingle();
  if(error||!data){$("accessMessage").textContent="This account is not yet authorised as a PETECH SOLUTIONS administrator. Ask the project owner to grant administrator access in the secure Supabase database.";return;}
  $("accessPanel").hidden=true;$("dashboard").hidden=false;await refresh();
 }
 async function refresh(){
  const {data,error}=await sb.from("jobs").select("*").order("created_at",{ascending:false});
  if(error){$("adminJobs").textContent=error.message;return;}
  const rows=data||[];$("pendingCount").textContent=rows.filter(x=>x.status==="pending").length;$("activeCount").textContent=rows.filter(x=>x.status==="active").length;$("expiredCount").textContent=rows.filter(x=>["expired","withdrawn","rejected"].includes(x.status)).length;
  $("adminJobs").innerHTML=rows.length?'<div class="admin-table">'+rows.map(j=>'<div class="admin-row"><div><strong>'+esc(j.title)+'</strong><div class="muted">'+esc(j.employer)+' · '+esc(j.category)+' · closes '+esc(j.closes_on)+' · '+esc(j.status)+'</div></div><div class="job-actions">'+(j.status==="pending"?'<button data-action="approve" data-id="'+j.id+'">Approve</button><button data-action="reject" data-id="'+j.id+'">Reject</button>':'')+(j.status==="active"?'<button data-action="withdraw" data-id="'+j.id+'">Withdraw</button>':'')+'</div></div>').join("")+'</div>':'No vacancies have been added yet.';
  $("adminJobs").querySelectorAll("button[data-action]").forEach(b=>b.addEventListener("click",async()=>{const action=b.dataset.action,id=b.dataset.id;const patch=action==="approve"?{status:"active",verification_status:"verified",approved_at:new Date().toISOString()}:action==="reject"?{status:"rejected"}:{status:"withdrawn"};const {error}=await sb.from("jobs").update(patch).eq("id",id);if(error)alert(error.message);else refresh();}));
  const {data:sources}=await sb.from("job_sources").select("*").order("created_at",{ascending:false});$("sourceList").innerHTML=(sources||[]).map(s=>'<p>'+esc(s.name)+' · '+(s.is_enabled?"Enabled":"Disabled")+'</p>').join("")||"No collection sources configured.";
 }
 $("jobForm").addEventListener("submit",async e=>{e.preventDefault();const f=new FormData(e.target),v=Object.fromEntries(f.entries());if(v.closes_on<new Date().toLocaleDateString("en-CA",{timeZone:"Africa/Nairobi"})){$("jobMessage").textContent="Closing date must not be in the past.";return;}const {error}=await sb.from("jobs").insert({...v,status:"pending",verification_status:"unverified"});$("jobMessage").textContent=error?error.message:"Vacancy saved for review.";if(!error){e.target.reset();refresh();}});
 $("sourceForm").addEventListener("submit",async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target).entries());const {error}=await sb.from("job_sources").insert(v);$("sourceMessage").textContent=error?error.message:"Source saved. Feed collection will run after collector activation.";if(!error){e.target.reset();refresh();}});
 const style=document.createElement("style");style.textContent='.admin-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px;margin-top:16px}.admin-form label{display:grid;gap:6px;font-weight:700;font-size:13px}.admin-form input,.admin-form textarea,.admin-form select{padding:11px;border:1px solid #cbd5e1;border-radius:8px;font:inherit}.admin-form button,.admin-form p{align-self:end}.admin-table{display:grid;gap:10px}.admin-row{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:12px 0;border-bottom:1px solid #e4ebf5}.admin-row button{border:1px solid #cbd5e1;background:#fff;border-radius:7px;padding:7px 10px;cursor:pointer}@media(max-width:650px){.admin-form{grid-template-columns:1fr}.admin-row{align-items:flex-start;flex-direction:column}}';document.head.appendChild(style);
 sb.auth.getSession().then(({data})=>{user=data.session?.user||null;checkAccess();});
})();