(() => {
 const SUPABASE_URL = "https://dbyctyrdmiavslmtytig.supabase.co";
 const SUPABASE_KEY = "sb_publishable_ZnfUfaWMUWg25m4H6GbsXA_PAYA-OT-";
 const client = window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY);
 const list = document.getElementById("jobsList");
 const count = document.getElementById("jobsCount");
 const search = document.getElementById("jobSearch");
 const category = document.getElementById("jobCategory");
 const location = document.getElementById("jobLocation");
 let jobs = [];
 const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function render(){
  const q=search.value.trim().toLowerCase(), cat=category.value, loc=location.value.trim().toLowerCase();
  const filtered=jobs.filter(j=>(!q||[j.title,j.employer,j.summary,j.description].join(" ").toLowerCase().includes(q))&&(!cat||j.category===cat)&&(!loc||String(j.location||"").toLowerCase().includes(loc)));
  count.textContent=filtered.length+" current vacancy"+(filtered.length===1?"":"ies");
  list.innerHTML=filtered.length?filtered.map(j=>'<article class="job-card"><span class="job-chip">'+esc(j.category)+'</span><h3>'+esc(j.title)+'</h3><div class="job-meta"><span>🏢 '+esc(j.employer)+'</span><span>📍 '+esc(j.location||"Kenya")+'</span><span class="job-deadline">Deadline: '+esc(j.closes_on)+'</span></div><p>'+esc(j.summary||j.description||"View the official advert for full requirements and application instructions.")+'</p><div class="job-actions"><a href="'+esc(j.application_url)+'" target="_blank" rel="noopener noreferrer">Apply on official website →</a><a href="'+esc(j.source_url)+'" target="_blank" rel="noopener noreferrer">View original advert</a></div></article>').join(""):'<div class="jobs-empty"><h3>No current vacancies found</h3><p>There are no matching verified active vacancies at the moment. Please check again later.</p></div>';
 }
 async function load(){
  if(!client){list.innerHTML='<div class="jobs-empty">Vacancy service is temporarily unavailable. Please check again later.</div>';return;}
  const {data,error}=await client.from("jobs").select("id,title,employer,category,location,summary,description,source_url,application_url,closes_on").eq("status","active").eq("verification_status","verified").gte("closes_on",new Date().toLocaleDateString("en-CA",{timeZone:"Africa/Nairobi"})).order("closes_on",{ascending:true});
  if(error){list.innerHTML='<div class="jobs-empty">We could not load vacancies right now. Please try again later.</div>';count.textContent="Vacancies temporarily unavailable";return;}
  jobs=data||[];render();
 }
 [search,category,location].forEach(el=>el.addEventListener("input",render));
 load();
})();