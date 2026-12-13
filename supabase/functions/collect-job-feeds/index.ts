import { createClient } from "npm:@supabase/supabase-js@2";
const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type, x-cron-secret"};
const json = (body: unknown, status=200) => new Response(JSON.stringify(body), {status,headers:{...cors,"Content-Type":"application/json"}});
const clean = (s:string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/<[^>]+>/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/\s+/g," ").trim();
function tag(block:string,name:string){const m=block.match(new RegExp("<"+name+"[^>]*>([\\s\\S]*?)</"+name+">","i"));return m?clean(m[1]):"";}
function linkOf(block:string){const a=block.match(/<link[^>]+href=["']([^"']+)["'][^>]*>/i);if(a)return a[1];const b=block.match(/<link[^>]*>([\s\S]*?)<\/link>/i);return b?clean(b[1]):"";}
function closingDate(text:string):string|null{
 const m=text.match(/(?:deadline|closing date|closes(?: on)?|apply by|applications? close(?:s)?|last date)[^\d]{0,45}(\d{4}-\d{2}-\d{2}|\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4}|\d{1,2}\s+[A-Za-z]+\s+\d{4})/i);
 if(!m)return null;const v=m[1];if(/^\d{4}-/.test(v))return v;let d:Date|null=null;
 if(v.includes("/")){const [a,b,c]=v.split("/");d=new Date(Number(c),Number(b)-1,Number(a));}
 else if(/^\d{1,2}[.-]\d{1,2}[.-]\d{4}$/.test(v)){const [a,b,c]=v.split(/[.-]/);d=new Date(Number(c),Number(b)-1,Number(a));}
 else {const x=new Date(v);if(!Number.isNaN(x.getTime()))d=x;}
 if(!d||Number.isNaN(d.getTime()))return null;return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
}
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({error:"POST required"},405);
 const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false}});
 const {data:secret,error:secretError}=await db.rpc("get_job_collector_secret");
 if(secretError||!secret||req.headers.get("x-cron-secret")!==secret)return json({error:"Unauthorized"},401);
 const {data:sources,error}=await db.from("job_sources").select("*").eq("is_enabled",true);if(error)return json({error:error.message},500);
 const run=await db.from("collection_runs").insert({sources_checked:0}).select("id").single();
 let checked=0,found=0,errors=0;const notes:string[]=[];
 for(const source of (sources||[])){checked++;try{
  if(!source.feed_url)throw new Error("Feed URL is missing");
  const response=await fetch(source.feed_url,{headers:{"User-Agent":"PETECH-SOLUTIONS-Job-Collector/1.0","Accept":"application/rss+xml, application/atom+xml, application/json, text/xml"}});
  if(!response.ok)throw new Error("Feed returned HTTP "+response.status);
  const raw=await response.text();let items:any[]=[];
  if(source.source_type==="json"){const parsed=JSON.parse(raw);items=Array.isArray(parsed)?parsed:(parsed.items||parsed.jobs||[]);}
  else{const blocks=[...raw.matchAll(/<(item|entry)\b[^>]*>[\s\S]*?<\/\1>/gi)].map(m=>m[0]);items=blocks.map(block=>({title:tag(block,"title"),link:linkOf(block),description:tag(block,"description")||tag(block,"summary")||tag(block,"content"),published:tag(block,"pubDate")||tag(block,"published")||tag(block,"updated")}));}
  for(const item of items){const title=clean(String(item.title||""));const link=String(item.link?.href||item.link||item.url||"").trim();const description=clean(String(item.description||item.summary||item.content||""));if(!title||!link)continue;
   const parsed=new URL(link);if(!["http:","https:"].includes(parsed.protocol))continue;
   const deadline=closingDate(description+" "+title+" "+String(item.closingDate||item.deadline||""));if(!deadline||deadline<(new Date().toLocaleDateString("en-CA",{timeZone:"Africa/Nairobi"})))continue;
   const pub=String(item.published||item.pubDate||"");const published=pub&&!Number.isNaN(Date.parse(pub))?new Date(pub).toISOString().slice(0,10):null;
   const {error:insertError}=await db.from("jobs").upsert({title,employer:source.name,category:source.category||"Other",summary:description.slice(0,900),source_id:source.id,source_url:parsed.toString(),application_url:parsed.toString(),published_on:published,closes_on:deadline,status:"pending",verification_status:"unverified",collected_at:new Date().toISOString()},{onConflict:"source_url",ignoreDuplicates:true});
   if(insertError)throw insertError;found++;
  }
  await db.from("job_sources").update({last_checked_at:new Date().toISOString(),last_error:null}).eq("id",source.id);
 }catch(e){errors++;const message=String(e?.message||e).slice(0,500);notes.push(source.name+": "+message);await db.from("job_sources").update({last_checked_at:new Date().toISOString(),last_error:message}).eq("id",source.id);}}
 if(run.data?.id)await db.from("collection_runs").update({finished_at:new Date().toISOString(),sources_checked:checked,jobs_found:found,errors,notes:notes.join("\n")||null}).eq("id",run.data.id);
 return json({ok:true,sources_checked:checked,jobs_found:found,errors,notes});
});