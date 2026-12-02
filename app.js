"use strict";
const $=id=>document.getElementById(id);
const names={quiet:"Quiet day",high_impact:"High-impact day",controlled:"Controlled trend",whipsaw:"Whipsaw day",no_signal:"No signal",unavailable:"Unavailable"};
const pct=v=>typeof v==="number"&&Number.isFinite(v)?(100*v).toFixed(1)+"%":"—";
const pp=v=>typeof v==="number"&&Number.isFinite(v)?(v>0?"+":"")+(100*v).toFixed(1)+" pp":"—";
const dateStr=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)?s:"—";
const today=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Amsterdam",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
function route(){const page=["daily","track","research"].includes(location.hash.slice(1))?location.hash.slice(1):"daily";document.querySelectorAll(".page").forEach(e=>e.hidden=e.id!==page);document.querySelectorAll("nav a").forEach(e=>{if(e.dataset.tab===page)e.setAttribute("aria-current","page");else e.removeAttribute("aria-current")});}
addEventListener("hashchange",route);route();
function cells(tbody,values){const row=document.createElement("tr");for(const value of values){const td=document.createElement("td");td.textContent=value??"—";row.append(td)}tbody.append(row)}
function empty(tbody,message,n){tbody.replaceChildren();const row=document.createElement("tr"),td=document.createElement("td");td.colSpan=n;td.className="empty";td.textContent=message;row.append(td);tbody.append(row)}
let payload={daily:null,evaluations:{},history:[]};
let exploratory=null;
function renderDaily(){$("day-date").textContent=today()+" · Amsterdam";const d=payload.daily;if(!d)return;if(d.date!==today()){$("signal-title").textContent="No current forecast";$("signal-text").textContent="The latest published result is for a different session. See the Track Record for past forecasts.";return}if(!["quiet","high_impact","no_signal"].includes(d.signal)){$("signal-title").textContent="Forecast unavailable";$("signal-text").textContent="No validated forecast is available for this session.";return}const timestamp=Date.parse(d.published_at);if(!Number.isFinite(timestamp)||new Date(timestamp)>new Date())return;const local=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Amsterdam",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date(timestamp));if(local.slice(0,10)!==d.date||local.slice(11,16)>="09:00")return;$("published").textContent="Published "+local.slice(11,16)+" Amsterdam time";$("signal-title").textContent=names[d.signal];$("signal-text").textContent=d.signal==="quiet"?"A relatively calm session is more likely than usual.":d.signal==="high_impact"?"A session with wide swings and a large net move is more likely than usual.":"Neither forecast met the evidence requirements today.";if(d.signal!=="no_signal"&&typeof d.probability==="number"&&d.probability>=0&&d.probability<=1){$("status-icon").textContent=d.signal==="quiet"?"≈":"↗↘";$("status-icon").classList.add(d.signal);$("probability-wrap").hidden=false;$("probability").textContent=pct(d.probability);$("meter-fill").style.width=(100*d.probability)+"%";const q=document.querySelector('[data-kind="'+d.signal+'"]');q.classList.add("active");q.querySelector(".marker").textContent="TODAY'S SIGNAL"}}
function countLabel(pair, suffix){return pair&&Number.isInteger(pair.correct)&&Number.isInteger(pair.total)?pair.correct.toLocaleString("en-GB")+" / "+pair.total.toLocaleString("en-GB")+" "+suffix:suffix;}
function deriveLive(e){if(!e)return null;const rows=payload.history.filter(r=>r.actual!=null);if(!rows.length)return e;const signaled=rows.filter(r=>["quiet","high_impact"].includes(r.signal));const detected=k=>({correct:rows.filter(r=>r.actual===k&&r.signal===k).length,total:rows.filter(r=>r.actual===k).length});const q=detected("quiet"),h=detected("high_impact");return {...e,quiet_recall:q.total?q.correct/q.total:null,counts:{quiet:q,high_impact:h,accuracy:{correct:signaled.filter(r=>r.signal===r.actual).length,total:signaled.length},coverage:{correct:signaled.length,total:rows.length}}};}
function renderTrack(){
 const type=$("dataset").value,e=type==="exploratory"?exploratory?.metrics:type==="live"?deriveLive(payload.evaluations?.live):payload.evaluations?.test;
 $("accuracy").textContent=pct(e?.accuracy);$("coverage").textContent=pct(e?.coverage);$("quiet-recall").textContent=pct(e?.quiet_recall);$("recall").textContent=pct(e?.high_impact_recall);
 $("quiet-count").textContent=countLabel(e?.counts?.quiet,"actual quiet days");$("impact-count").textContent=countLabel(e?.counts?.high_impact,"actual high-impact days");$("accuracy-count").textContent=countLabel(e?.counts?.accuracy,"issued signals");$("coverage-count").textContent=countLabel(e?.counts?.coverage,"sessions");
 $("eval-period").textContent=e?dateStr(e.start)+" to "+dateStr(e.end)+" · "+e.sessions.toLocaleString("en-GB")+" completed sessions":"No results available for this dataset.";
 $("eval-note").textContent=type==="exploratory"&&e?"Preliminary, out-of-sample historical test; not live performance. Quiet day passed the initial gate. High-impact day did not qualify, so no high-impact signals were issued.":type==="live"?"Only forecasts recorded before the open are included.":type==="test"?"Approved historical test; not live performance.":"";
 const body=$("calibration");body.replaceChildren();
 if(!e?.calibration?.length){empty(body,"No scored signals in this dataset.",7);return}
 for(const r of e.calibration){cells(body,[names[r.day_type],r.band,pct(r.mean_probability),pct(r.observed),pp(r.observed==null||r.mean_probability==null?null:r.observed-r.mean_probability),r.correct+" / "+r.n,Array.isArray(r.interval)?pct(r.interval[0])+" – "+pct(r.interval[1]):"—"]);const tr=body.lastElementChild;tr.className=(r.day_type==="quiet"?"cal-quiet":"cal-impact")+(r.n<30?" small-sample":"");tr.children[4].classList.add("cal-gap");if(r.n<30)tr.children[5].textContent+=" · small sample";}
 if(type==="exploratory"&&e.counts?.high_impact?.correct===0){cells(body,["High-impact day","Not qualified","—","—","—","0 signals","—"]);body.lastElementChild.className="cal-impact";}
}
function renderFreshness(){
 const dates=[exploratory?.metrics?.end,payload.evaluations?.test?.end,payload.evaluations?.live?.end].filter(d=>dateStr(d)!=="—").sort();
 $("data-freshness").textContent=dates.length?"Evaluated through "+dates.at(-1):"Evaluation date unavailable";
 const d=payload.daily;
 $("live-freshness").textContent=d?.date?"Latest live forecast: "+dateStr(d.date)+(d.date===today()?"":" · not current"):"Live forecast: not yet available";
}
function renderHistory(){const body=$("history");body.replaceChildren();if(!payload.history?.length){empty(body,"No live forecasts recorded.",5);return}for(const r of [...payload.history].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,30)){cells(body,[dateStr(r.date),names[r.signal],pct(r.probability),names[r.actual],r.actual==null?"Pending":!["quiet","high_impact"].includes(r.signal)?"Not scored":r.signal===r.actual?"Correct":"Incorrect"])}}
$("dataset").addEventListener("change",renderTrack);
async function getJSON(path){const r=await fetch(path,{cache:"no-store"});if(!r.ok)throw Error("Unavailable");return r.json();}
async function load(){const [live,study]=await Promise.allSettled([getJSON("data/results.json"),getJSON("data/historical-research.json")]);
 if(live.status==="fulfilled"&&live.value.schema_version===1)payload=live.value;
 else{$("signal-title").textContent="No current forecast";$("signal-text").textContent="Live results could not be loaded. No forecast is implied.";}
 if(study.status==="fulfilled"&&study.value.schema_version===1)exploratory=study.value;
 if(payload.evaluations?.test){$("dataset").querySelector('[value="test"]').hidden=false;$("dataset").value="test";}
 else $("dataset").value=exploratory?"exploratory":"live";
 renderDaily();renderFreshness();renderTrack();renderHistory();
 if(exploratory)$("research-status").textContent="Initial historical test: Quiet day passed the quality gate; High-impact day did not. Independent reproduction and prospective validation are still pending.";
}
load();