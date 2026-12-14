"use strict";
const names={issue:"Issue",cutoff:"Cutoff",grace:"Grace period",pool:"Available pool",policy:"Allocation priority",cohort:"Account view",minimum:"Minimum extra request"};
const $=id=>document.getElementById(id), fmt=n=>n.toLocaleString("en-US"), channels=["Direct","Omnibus","Advisory"], stages=["Original","Amendment","Revocation"];
let data, previous, evidence=[], scope;
function compare(a,b){return a[0]-b[0]}
function awards(rows,pool,policy){
  const request=rows.reduce((n,r)=>n+r.extra,0),budget=Math.min(pool,request);
  let left=budget;
  if(policy==="timestamp"){
    [...rows].sort((a,b)=>a.minute-b.minute||a.id-b.id).forEach(r=>{r.award=Math.min(left,r.extra);left-=r.award});
  }else if(request){
    for(const r of rows){r.award=Math.floor(r.extra*budget/request);r.remainder=r.extra*budget%request;left-=r.award}
    [...rows].sort((a,b)=>b.remainder-a.remainder||a.id-b.id).slice(0,left).forEach(r=>r.award++);
  }
  return budget;
}
function render(change){
  if(!data||!$("form").checkValidity())return;
  const issue=$("issue").value, cutoff=+$("cutoff").value + +$("grace").value,pool=+$("pool").value,policy=$("policy").value;
  const rows=data[issue].map(([id,rights,group,...instructions])=>{
    const valid=instructions.map((v,i)=>[v[0],i,v[1],v[2]]).filter(v=>v[0]<=cutoff).sort((a,b)=>compare(b,a)||b[1]-a[1]);
    const [minute,seq,basic,extra]=valid[0]||[-1,-1,0,0];
    return {id,rights,group,minute,seq,basic,extra,award:0,original:instructions[0][2]};
  });
  const budget=awards(rows,pool,policy), requested=rows.reduce((n,r)=>n+r.extra,0);
  evidence=rows.filter(r=>($("cohort").value==="all"||r.group===+$("cohort").value)&&r.extra>=+$("minimum").value);
  scope=issue;
  const delta=previous?" (previous "+fmt(previous.budget)+")":"";
  const view=previous?" (previous "+fmt(previous.view)+")":"";
  const demand=previous?" (previous "+fmt(previous.requested)+")":"";
  $("summary").textContent=(change?change+" · ":"Baseline (default settings) · ")+fmt(budget)+" extra shares awarded"+delta+" of "+fmt(requested)+" requested"+demand+". "+fmt(evidence.length)+" accounts in view"+view+". "+fmt(requested-budget)+" unmet; "+fmt(pool-budget)+" pool shares unused.";
  const shifted=previous?.issue===issue?rows.filter(r=>r.award!==previous.allocation[r.id]).length:0;
  const winners=rows.filter(r=>r.award>0).length;
  if(previous?.issue===issue && change && !change.startsWith("View only:"))$("summary").textContent+=" "+fmt(shifted)+" accounts changed award vs. previous settings.";
  $("summary").textContent+=" "+fmt(winners)+" accounts received extra shares.";
  previous={budget,view:evidence.length,requested,issue,allocation:rows.map(r=>r.award)};
  const original=rows.reduce((n,r)=>n+r.original,0), scale=Math.max(1,original,requested);
  $("rungs").innerHTML=[["Original instruction requests",original],["Valid requests at this close",requested],["Extra shares awarded",budget]].map(([label,n],i)=>'<div class="rung" aria-hidden="true" style="width:'+100*n/scale+'%;animation-delay:'+i*80+'ms"></div><p class="metric">'+label+' <strong>'+fmt(n)+'</strong></p>').join("");
  $("count").textContent=evidence.length+" rows";
  $("rows").innerHTML=evidence.slice(0,15).map(r=>'<tr><th scope="row">A-'+String(r.id+1).padStart(5,"0")+'</th><td>'+channels[r.group]+'</td><td>'+r.rights+'</td><td>'+(r.seq<0?"None":stages[r.seq]+" · minute "+r.minute)+'</td><td>'+r.basic+'</td><td>'+r.extra+'</td><td>'+r.award+'</td></tr>').join("")||'<tr><td colspan="7">No accounts match this evidence view.</td></tr>';
  $("download").disabled=!evidence.length;
}
$("form").addEventListener("submit",e=>e.preventDefault());
$("form").addEventListener("input",e=>{const el=e.target;const value=el.selectedOptions?.[0]?.textContent??el.value;render((el.id==="cohort"||el.id==="minimum"?"View only: ":"Scenario: ")+names[el.id]+" set to "+value)});
$("form").addEventListener("reset",()=>setTimeout(()=>render("Baseline restored (default settings)")));
$("download").addEventListener("click",()=>{
  const csv=["issue,account,cohort,rights,winning_minute,instruction,basic_units,extra_requested,extra_awarded",...evidence.map(r=>[scope,"A-"+String(r.id+1).padStart(5,"0"),channels[r.group],r.rights,r.minute<0?"":r.minute,r.seq<0?"None":stages[r.seq],r.basic,r.extra,r.award].join(","))].join("\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv"})),link=document.createElement("a");link.href=url;link.download=scope+"-allocation.csv";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
fetch("sample.json").then(r=>{if(!r.ok)throw Error("sample unavailable");return r.json()}).then(s=>{data=s.issues;render()}).catch(()=>{$("summary").textContent="The sample could not load. Serve this folder with python3 -m http.server."});
if(typeof module!=="undefined")module.exports={awards};
