// One calculation for the interactive Space and the command line. No credentials or writes.
export const SITE = "https://fastgpu.co";
export const SPACE = "https://fastgpu-gpu-workload-budget.static.hf.space/";
export const kinds = { tune: "Fine-tuning", serve: "Live inference", batch: "Batch inference" };
export const disclosure = "Some of the links are from our partners. We might earn a commission if you click one.";
export const sources = ["hf", "github", "claude", "cursor", "gemini", "notebook", "perplexity", "cli", "skill"];
export const quarter = { start: "2027-01-01", end: "2027-04-01" };
export const days = (Date.parse(quarter.end) - Date.parse(quarter.start)) / 86400000;
export const example = {
  size: 8, region: "any", method: "qlora", trainM: 50, tunes: 13,
  hours: 24, streams: 8, context: 8192, precision: "bf16",
  batches: days, inputM: 50, outputM: 10, seq: 2048, micro: 4,
  setup: 10, deadline: 0, spot: "yes", interruptions: 1, interval: 30,
  cap: 0, mode: "mix", monthly: "yes", costs: {}
};
const limits = {
  size: [0.01,5000,false], trainM:[0.001,1e7,false], tunes:[0,10000], hours:[0,24],
  streams:[1,1024], context:[256,1048576], batches:[0,100000], inputM:[0.001,1e6,false],
  outputM:[0.001,1e6,false], setup:[0,240], deadline:[0,2000,false], interruptions:[0,20],
  interval:[5,480], cap:[0,1e9,false]
};
const choices = { region:["any","US","EU","ASIA"], method:["qlora","lora","full"],
  precision:["fp8","int4","bf16"], spot:["yes","no"], monthly:["yes","no"], mode:["mix","one"],
  seq:[512,1024,2048,4096,8192,16384,32768], micro:[1,2,4,8,16,32] };
const positive = n => Number.isFinite(n) && n > 0;
const record = x => x && typeof x === "object" && !Array.isArray(x);
const cents = x => Math.round((x + Number.EPSILON) * 100);
const slug = s => typeof s === "string" && /^[a-z0-9][a-z0-9-]{0,40}$/.test(s);
export function inputs(raw) {
  if (!record(raw)) throw Error("Use a plan with named fields.");
  const p = { ...example, ...raw, costs:{} };
  for (const k of Object.keys(raw)) if (!Object.hasOwn(example,k)) throw Error("Unknown plan field: " + k);
  for (const [k,[min,max,integer=true]] of Object.entries(limits)) {
    if (!Number.isFinite(p[k]) || p[k]<min || p[k]>max || (integer && !Number.isInteger(p[k])))
      throw Error("Check " + k + ". Enter " + (integer ? "a whole number" : "a number") + " from " + min + " to " + max + ".");
  }
  for (const [k,options] of Object.entries(choices)) if (!options.includes(p[k])) throw Error("Check " + k + ".");
  if (!(p.tunes || p.batches || p.hours)) throw Error("Add at least one fine-tune, serving hour or batch.");
  if (Math.abs(cents(p.cap)/100-p.cap)>1e-8) throw Error("Enter the spending limit in dollars and cents.");
  if ((p.tunes || p.batches) && p.deadline && p.deadline*60 <= p.setup) throw Error("Allow more time than setup takes for each job.");
  if (Object.hasOwn(raw,"costs") && !record(raw.costs)) throw Error("Enter costs by cloud.");
  if (Object.keys(raw.costs || {}).length > 32) throw Error("Too many cloud adjustments.");
  for (const [provider,entry] of Object.entries(raw.costs || {})) {
    if (!slug(provider) || !record(entry) || Object.keys(entry).some(k => !["disk","fixed"].includes(k)))
      throw Error("Use cloud IDs and disk or fixed charges.");
    const {disk=0,fixed=0}=entry;
    if (![disk,fixed].every(n=>Number.isFinite(n) && n>=0) || disk>10000 || fixed>1e9) throw Error("Check the extra costs for " + provider + ".");
    if (disk || fixed) p.costs[provider]={disk,fixed};
  }
  return p;
}
export function share(raw, from="hf", previous=null) {
  const p=inputs(raw);
  const state=new URLSearchParams({v:"2",from:sources.includes(from)?from:"hf"});
  for(const [k,v] of Object.entries(p)) {
    if(k==="costs") {
      if(Object.keys(v).length) state.set(k,JSON.stringify(v));
    } else state.set(k,String(v));
  }
  if(Number.isSafeInteger(previous) && previous>0) state.set("compare",String(previous));
  return SPACE+"#"+state;
}
export function restore(hash) {
  const q = new URLSearchParams(hash.replace(/^#/,""));
  if (q.has("v") && !["1","2"].includes(q.get("v"))) throw Error("This plan uses an unsupported format.");
  const data=q.get("v")==="1"?{monthly:"no"}:{};
  for (const [k,v] of q) {
    if (k==="v" || k==="from" || k==="compare") continue;
    if (!Object.hasOwn(example,k) || !v.trim() || q.getAll(k).length!==1) throw Error("Check the plan link.");
    data[k]=k==="costs"?JSON.parse(v):typeof example[k]==="number"?Number(v):v;
  }
  const n=Number(q.get("compare"));
  return {...(Number.isSafeInteger(n) && n>0?{previous:n}:{}),plan:inputs(data),from:sources.includes(q.get("from"))?q.get("from"):"hf"};
}
export function requests(raw) {
  const p=inputs(raw);
  const common={params_b:p.size,limit:20,...(p.region==="any"?{}:{region:p.region})};
  const timed={...common,checkpoint_min:p.interval,interruptions:p.interruptions,
    ...(p.deadline?{deadline:Number((p.deadline-p.setup/60).toFixed(8))}:{})};
  const urls={};
  const api=(endpoint,args)=>SITE+"/api/v1/"+endpoint+"?"+new URLSearchParams(args);
  if(p.tunes) urls.tune=api("job-cost",{...timed,workload:p.method,seq:p.seq,batch:p.micro,tokens:Math.round(p.trainM*1e6)});
  // One endpoint, sized for concurrent streams. The monthly lookup supplies an hourly machine rate.
  if(p.hours) urls.serve=api("inference-cost",{...common,workload:"llm",hours:p.hours*days/3,
    precision:p.precision,concurrency:p.streams,context:p.context});
  if(p.batches) urls.batch=api("job-cost",{...timed,workload:"batch-inference",precision:p.precision,
    input_tokens:Math.round(p.inputM*1e6),output_tokens:Math.round(p.outputM*1e6)});
  return urls;
}
export async function collect(raw, signal) {
  return Object.fromEntries(await Promise.all(Object.entries(requests(raw)).map(async ([kind,url])=>{
    const r=await fetch(url,{signal,credentials:"omit",redirect:"error"});
    if(!r.ok) throw Error(kinds[kind]+" could not be priced. Check the workload and region or try again.");
    return [kind,await r.json()];
  })));
}
function own(value,prefix) {
  try {
    const u=new URL(value);
    return u.origin===SITE && !u.username && !u.password && u.pathname.startsWith(prefix) ? u : null;
  } catch {return null;}
}
// Link to the provider's own section on FastGPU, where the funding instructions
// and payment minimum are maintained. Never include a top-up as consumed GPU time.
const launchGuides=new Set(["runpod","vast","clore","lium","gpuwerk","quickpod","packet","vultr"]);
function options(p,kind,data,from,onSpace,now) {
  const service=kind==="serve";
  const requestKind=service?"llm":kind==="batch"?"batch-inference":p.method;
  const age=now-Date.parse(data?.updated_at);
  if (!Number.isFinite(age) || age < -60000 || age>40*60000 || data.stale!==false)
    throw Error(kinds[kind]+" prices need a fresh market check. Try again later.");
  if(data.workload?.kind!==requestKind || data.workload.params_b!==p.size || !Array.isArray(data.configurations) ||
    (service ? data.workload.hours_per_month!==p.hours*days/3 :
      data.assumptions?.expected_interruptions!==p.interruptions || data.assumptions?.checkpoint_interval_min!==p.interval))
    throw Error(kinds[kind]+" did not return the requested assumptions.");
  const repeats=service?days:kind==="batch"?p.batches:p.tunes;
  const best=new Map();
  function add(row,offer,mode,alternative=false) {
    const spot=mode==="spot";
    const monthly=mode==="monthly";
    if(!offer || !["in-stock","low"].includes(offer.availability) || !slug(offer.provider) || !offer.provider_label) return;
    if(!service && (spot ? offer.meets_deadline : row.meets_deadline)!==true) return;
    if(service && row.replicas!==1) return;
    const count=service?row.gpus_per_replica:row.gpu_count;
    const rent=own(offer.rent_url,"/go/");
    const page=own(row.page_url,"/gpus/");
    if (!page || !rent || ![1,2,4,8].includes(count) || rent.pathname!=="/go/"+offer.provider ||
      !slug(page.pathname.slice(6)) || page.pathname.slice(6)!==rent.searchParams.get("gpu") ||
      Number(rent.searchParams.get("count")??1)!==count ||
      (spot ? rent.searchParams.get("rate")!=="spot" : rent.searchParams.has("rate"))) return;
    const rate=monthly?offer.server_monthly_usd:service && alternative ? offer.usd_per_gpu_hr*count : offer.usd_per_hr;
    if(!positive(rate)) return;
    if(monthly) {
      if(!service || offer.term_label!=="Monthly" || offer.gpu_count!==count || rate!==offer.monthly_usd) return;
      rent.searchParams.set("rate","month");
    } else {
      if(!positive(offer.usd_per_gpu_hr) || Math.abs(rate-offer.usd_per_gpu_hr*count)>0.001) return;
      if(service && (!positive(offer.monthly_usd) || Math.abs(rate*p.hours*days/3-offer.monthly_usd)>0.011)) return;
    }
    // Use the higher-resolution billed time only for a per-second base. Each launch
    // has its own meter. Spot expected_hours already includes checkpoints and restarts.
    const secBase=!spot && row.on_demand?.billing_increment==="per-second";
    const run=service?p.hours:spot?offer.expected_hours:secBase?row.on_demand.billed_hours:row.wall_clock_hours;
    const meter=service?"hour":offer.billing_increment;
    const steps={"per-second":3600,"per-minute":60,"per-hour":1,hour:1};
    if(!positive(run) || !Object.hasOwn(steps,meter)) return;
    const elapsed=run+(service?0:p.setup/60);
    if(!service && ((p.deadline && elapsed>p.deadline+1e-8) || elapsed>days*24)) return;
    const hours=Math.ceil(elapsed*steps[meter]-1e-8)/steps[meter];
    const months=monthly?3:null;
    const diskHours=monthly?24*days:elapsed*repeats;
    const usage=rate*(monthly?months:hours*repeats);
    const compute=cents(usage);
    const disk=cents((p.costs[offer.provider]?.disk??0)*diskHours);
    // A terminal or an assistant cannot supply a browser press on the Space.
    // Give them the live provider/GPU offers page directly, so the origin and
    // selected configuration survive the visit and the renter chooses the offer.
    const review=track(SITE+"/providers/"+offer.provider+"/"+page.pathname.slice(6)+"#offers",
      from,["review",kind,offer.provider,count,mode].join("-"));
    if(onSpace) {
      rent.searchParams.set("src","hf-budget-"+kind);
      rent.searchParams.set("via","budget-"+from);
    }
    const label=offer.provider_label;
    const guide=launchGuides.has(offer.provider)?track(SITE+"/providers/"+offer.provider+"#start",from,"fund-"+kind):null;
    const alert=track(page.href+"#price-alert",from,"alert-"+kind);
    const item={kind,provider:offer.provider,label,gpu:row.gpu,count,mode,rate,months,run,elapsed,hours,repeats,compute,disk,diskHours,guide,alert,
      total:compute+disk,availability:offer.availability,measured:row.measured_timing===true,
      throughput:service?row.throughput_label:null,checkpoints:spot?offer.checkpoint_count:null,
      rent:onSpace?rent.href:review,page:page.href,slug:page.pathname.slice(6)};
    const id=item.provider+"/"+mode;
    const prev=best.get(id);
    if (!prev || item.total<prev.total || (item.total===prev.total && item.elapsed<prev.elapsed)) best.set(id,item);
  }
  for(const row of [...data.configurations,data.recommended,data.cheapest_on_demand,data.fastest,data.cheapest_hourly,data.cheapest_flat_monthly,data.cheapest_spot]) {
    if(!row?.gpu) continue;
    if (service) {
      add(row,row.hourly,"hourly");
      if(p.monthly==="yes") add(row,row.flat_monthly_server,"monthly");
    }
    else {
      add(row,row.on_demand,"on-demand");
      if(p.spot==="yes") add(row,row.spot,"spot");
    }
  }
  // Alternate quotes belong to the recommended configuration only. On multi-GPU
  // nodes a different interconnect can change runtime, so never transfer it.
  const rec=data.recommended;
  if((service?rec?.gpus_per_replica:rec?.gpu_count)===1) {
    for(const a of data.provider_comparison??[]) {
      if(service?a.billing_mode!=="hourly":!["on-demand","community"].includes(a.offer_type)) continue;
      if(a.provider===(service?rec.hourly:rec.on_demand)?.provider) continue;
      add(rec,a,service?"hourly":"on-demand",true);
    }
  }
  return [...best.values()].sort((a,b)=>a.total-b.total || a.mode.localeCompare(b.mode) || a.elapsed-b.elapsed);
}
export function price(raw,quotes,{from="cli",onSpace=false,now=Date.now()}={}) {
  const p=inputs(raw);
  const urls=requests(p);
  const jobs=Object.keys(urls).map(kind=>{
    const q=quotes[kind];
    const rows=options(p,kind,q,sources.includes(from)?from:"cli",onSpace,now);
    return {kind,rows,checked:q.updated_at,source:urls[kind],planner:own(q.planner_url,"/gpu-")?.href,
      vram:q.workload.vram_required_gb};
  });
  const clouds=Object.fromEntries(jobs.flatMap(j=>j.rows.map(r=>[r.provider,r.label])));
  let best=null,one=null,onDemand=null;
  function choose(i,selected,used,cost,fixed) {
    if(i===jobs.length) {
      const total=cost+fixed;
      const candidate={total,selected,fixed,providers:[...used]};
      if(used.size===1 && (!one || total<one.total)) one=candidate;
      if(p.mode==="one" && used.size>1) return;
      if(selected.every(r=>r.mode!=="spot") && (!onDemand || total<onDemand.total)) onDemand=candidate;
      if(!best || total<best.total || (total===best.total && used.size<best.providers.length)) best=candidate;
      return;
    }
    for(const r of jobs[i].rows) {
      const add=used.has(r.provider)?0:cents(p.costs[r.provider]?.fixed??0);
      choose(i+1,[...selected,r],new Set([...used,r.provider]),cost+r.total,fixed+add);
    }
  }
  choose(0,[],new Set(),0,0);
  return {plan:p,jobs,clouds,best,one,onDemand,headroom:best && p.cap?cents(p.cap)-best.total:null};
}
export function track(link,from,action) {
  const url=own(link,"/");
  if(!url) throw Error("Expected a FastGPU source.");
  url.searchParams.set("utm_source",from==="hf"?"huggingface":from);
  url.searchParams.set("utm_medium","workload-budget");
  url.searchParams.set("utm_campaign","q1-2027");
  url.searchParams.set("utm_content",action);
  return url.href;
}
