#!/usr/bin/env node
// Run from a checkout. Only public workload sizes are sent to the pricing API.
import { readFile } from "node:fs/promises";
import { SPACE, example, inputs, collect, price, share, restore, kinds, disclosure } from "./budget.mjs";
const args=process.argv.slice(2);
const usd=n=>"$"+(n/100).toFixed(2);
const cost=n=>n===0?"<$0.01":usd(n);
async function run(){
  if(args.includes("--help")) {
    console.log("node cli.mjs --example > plan.json\nnode cli.mjs plan.json [--json] [--check] [--from github|claude|cursor|gemini|skill|cli]\nYou can pass a saved plan link instead of plan.json. Exit codes: 0 priced, 1 invalid or unavailable, 2 above cap with --check, 3 no complete match.");
    return;
  }
  if(args.includes("--example")) {console.log(JSON.stringify(example,null,2));return;}
  const idx=args.indexOf("--from");
  const from=idx<0?"cli":args.splice(idx,2)[1];
  if(!["github","claude","cursor","gemini","skill","cli"].includes(from)) throw Error("Use a supported source.");
  const params=args.filter(a=>a!=="--json" && a!=="--check");
  if(params.length!==1 || params[0].startsWith("--")) throw Error("Pass a plan file. Use --help for an example.");
  const file=params[0];
  if(file.startsWith("https://") && (!file.startsWith(SPACE+"#") || !new URL(file).hash)) throw Error("Use a FastGPU saved plan link.");
  const saved=file.startsWith("https://")?restore(new URL(file).hash):null;
  const raw=saved?saved.plan:JSON.parse(await readFile(file,"utf8"));
  for (const k of ["size","tunes","batches","hours"]) if(!Object.hasOwn(raw,k)) throw Error("Set "+k+" explicitly. Use --example to get started.");
  const p=inputs(raw);
  if(args.includes("--check") && !p.cap) throw Error("--check requires a positive cap in USD.");
  const q=await collect(p,AbortSignal.timeout(25000));
  const result=price(p,q,{from});
  const {jobs,best,headroom,one,onDemand}=result;
  const url=share(p,from,best?.total);
  const delta=best && saved?.previous ? best.total-saved.previous : null;
  if(!best) process.exitCode=3;
  else if(args.includes("--check") && headroom<0) process.exitCode=2;
  if(args.includes("--json")) {
    console.log(JSON.stringify({...result,currency:"USD",cost_units:"cents except machine rate (USD per month for monthly, per hour otherwise) and plan inputs in USD",reprice:url,change_cents:delta,disclosure},null,2));
    return;
  }
  console.log("Q1 2027 | "+(best?cost(best.total):"No complete match")+" | GPU time and entered extras at current rates");
  console.log("Plan assumptions",JSON.stringify(p));
  if(delta!==null) console.log(usd(Math.abs(delta))+(delta<0?" lower":delta>0?" higher":" change")+" compared with the saved estimate");
  if(headroom!==null) console.log(usd(Math.abs(headroom))+(headroom<0?" over":" left from")+" the "+usd(Math.round(p.cap*100))+" budget");
  if(best) {
    for(const r of best.selected){
      console.log("\n"+kinds[r.kind]+" | "+r.label+" | "+r.count+" x "+r.gpu+" | "+r.mode+" | "+r.availability);
      const basis=r.months?r.months+" months x $"+r.rate.toFixed(2)+"/month":r.repeats+" x "+r.hours.toFixed(5)+" billed h x $"+r.rate.toFixed(2)+"/machine-h";
      console.log("  "+basis+" = "+cost(r.compute)+" + "+usd(r.disk)+" active storage");
      console.log("  Review rental",r.rent);
      if(r.guide) console.log("  Funding and setup",r.guide);
      console.log("  On-demand alert",r.alert);
    }
    console.log("\nFixed charges once per cloud",usd(best.fixed));
    if(one) console.log("Best single cloud",one.selected[0].label,cost(one.total));
    if(onDemand) console.log("Without spot",cost(onDemand.total));
    console.log(disclosure);
  }
  for(const j of jobs) console.log(kinds[j.kind],j.rows.length?"checked":"no eligible quote",j.checked,j.source);
  console.log("Prices and availability can change. Spot includes the selected interruptions. Monthly servers bill through March even when idle. Taxes are excluded. Retained disks and transfers only count if entered. No machine is launched.");
  console.log("Reprice or compare alternatives",url);
}
run().catch(e=>{console.error(e.message);process.exitCode=1;});
