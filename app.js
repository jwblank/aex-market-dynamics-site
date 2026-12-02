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
let exploratory=null,paired=null,historicalRows=[],pairedRows=[],page=0;
const historicalMetrics=type=>type==="paired"?paired?.metrics:exploratory?.metrics;
const archiveFor=type=>type==="paired"?pairedRows:historicalRows;
// Match the exact, unrounded forecast to its fixed historical calibration band.
function matchingBand(rows,kind,p){
 if(!Number.isFinite(p)||p<0||p>1)return null;
 return (rows||[]).find(r=>{
  if(r.day_type!==kind)return false;
  const m=String(r.band).match(/^(\d+)%?\s*[–-]\s*(\d+)%/);
  if(!m)return false;
  const lo=Number(m[1])/100,hi=Number(m[2])/100;
  return p>=lo&&(p<hi||(hi===1&&p===1));
 })||null;
}
function renderEvidence(kind,p){
 const panel=$("forecast-evidence");panel.hidden=false;
 const e=kind==="high_impact"?paired?.metrics:exploratory?.metrics;
 const row=matchingBand(e?.calibration,kind,p);
 const valid=row&&Number.isInteger(row.n)&&row.n>0&&Number.isInteger(row.correct)&&row.correct>=0&&row.correct<=row.n&&Number.isFinite(row.mean_probability);
 $("evidence-stats").hidden=!valid;
 $("evidence-band").textContent=valid?names[kind]+" · "+row.band.replace(" (excl.)","")+" probability band":names[kind]+" · Comparable historical signals";
 $("evidence-predicted").textContent=valid?pct(row.mean_probability):"—";
 $("evidence-observed").textContent=valid?pct(row.correct/row.n):"—";
 $("evidence-count").textContent=valid?row.correct.toLocaleString("en-GB")+" correct predictions out of "+row.n.toLocaleString("en-GB")+" historical signals.":"No historical results available for this probability band.";
 $("evidence-interval").textContent=valid&&Array.isArray(row.interval)&&row.interval.length===2?"95% uncertainty interval: "+pct(row.interval[0])+" – "+pct(row.interval[1]):"";
 const total=e?.sessions,n=e?.counts?.[kind]?.total;
 $("evidence-frequency").textContent=Number.isInteger(total)&&total>0&&Number.isInteger(n)?"Historical frequency: "+pct(n/total)+" ("+n.toLocaleString("en-GB")+" of "+total.toLocaleString("en-GB")+" days).":"";
 $("evidence-warning").textContent=valid?(row.n<30?"Small sample: reliability is uncertain. ":"")+(kind==="high_impact"?"Exploratory post-hoc threshold; scores not independently calibrated. ":"")+"Historical test, not a guarantee of live performance.":"Historical evidence is insufficient; no reliability estimate is implied.";
}
function renderScores(d){const s=d.model_scores;if(!s)return;for(const [k,id] of [["quiet","quiet"],["high_impact","impact"]]){const v=s[k];$(id+"-score").hidden=false;$(id+"-score").textContent=pct(v);$(id+"-state").textContent=Number.isFinite(v)?(d.signal===k?"SIGNAL ISSUED":"No signal"):(k==="high_impact"?"Input unavailable":"Unavailable");}if(s.high_impact_status==="unavailable"&&d.signal==="no_signal")$("signal-text").textContent="Quiet did not qualify; High-impact input is unavailable.";}
function renderDaily(){$("day-date").textContent=today()+" · Amsterdam";const d=payload.daily;if(!d){renderHistoricalOutlook();return;}if(d.date!==today()){$("signal-title").textContent="No current forecast";$("signal-text").textContent="The latest published result is for a different session. See the Track Record for past forecasts.";renderHistoricalOutlook();return}if(!["quiet","high_impact","no_signal"].includes(d.signal)){$("signal-title").textContent="Forecast unavailable";$("signal-text").textContent="No validated forecast is available for this session.";return}const timestamp=Date.parse(d.published_at);if(!Number.isFinite(timestamp)||new Date(timestamp)>new Date())return;const local=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Amsterdam",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date(timestamp));if(local.slice(0,10)!==d.date||local.slice(11,16)>="09:00")return;$("published").textContent="Experimental · Published "+local.slice(11,16)+" Amsterdam time";$("signal-title").textContent=names[d.signal];$("signal-text").textContent=d.signal==="quiet"?"A relatively calm session is more likely than usual.":d.signal==="high_impact"?"A session with wide swings and a large net move is more likely than usual.":"Neither forecast met the evidence requirements today.";renderScores(d);if(d.signal!=="no_signal"&&typeof d.probability==="number"&&d.probability>=0&&d.probability<=1){$("status-icon").textContent=d.signal==="quiet"?"≈":"↗↘";$("status-icon").classList.add(d.signal);$("probability-wrap").hidden=false;$("probability").textContent=pct(d.probability);$("probability-wrap").querySelector(".muted").textContent=d.signal==="high_impact"?"Experimental model score · not independently calibrated":"Estimated chance of this day type";$("meter-fill").style.width=(100*d.probability)+"%";renderEvidence(d.signal,d.probability);const q=document.querySelector('[data-kind="'+d.signal+'"]');q.classList.add("active");q.querySelector(".marker").textContent="TODAY'S SIGNAL"}}
function renderHistoricalOutlook(){
 const r=historicalRows.at(-1);if(!r)return;
 $("outlook-label").textContent="LATEST HISTORICAL OUTLOOK";
 $("day-date").textContent=dateStr(r.date)+" · Historical test";
 $("signal-title").textContent=names[r.signal]||"Unavailable";
 $("signal-text").textContent="This is a past model test, not a forecast for today. No current experimental forecast is available.";
 $("published").textContent="Historical test · not published before that session";
 if(["quiet","high_impact"].includes(r.signal)&&typeof r.probability==="number"){
  $("status-icon").textContent=r.signal==="quiet"?"≈":"↗↘";$("status-icon").classList.add(r.signal);
  $("probability-wrap").hidden=false;$("probability").textContent=pct(r.probability);$("meter-fill").style.width=(r.probability*100)+"%";renderEvidence(r.signal,r.probability);
  const q=document.querySelector('[data-kind="'+r.signal+'"]');q.classList.add("active");q.querySelector(".marker").textContent="HISTORICAL SIGNAL";
 }
 const result=$("historical-outcome");result.hidden=false;result.textContent="Actual day: "+(names[r.actual]||"—")+(["quiet","high_impact"].includes(r.signal)?(r.signal===r.actual?" · Correct":" · Incorrect"):" · No prediction scored");
}
function countLabel(pair, suffix){return pair&&Number.isInteger(pair.correct)&&Number.isInteger(pair.total)?pair.correct.toLocaleString("en-GB")+" / "+pair.total.toLocaleString("en-GB")+" "+suffix:suffix;}
function deriveLive(e){if(!e)return null;const rows=payload.history.filter(r=>r.actual!=null);if(!rows.length)return e;const signaled=rows.filter(r=>["quiet","high_impact"].includes(r.signal));const detected=k=>({correct:rows.filter(r=>r.actual===k&&r.signal===k).length,total:rows.filter(r=>r.actual===k).length});const q=detected("quiet"),h=detected("high_impact");return {...e,quiet_recall:q.total?q.correct/q.total:null,counts:{quiet:q,high_impact:h,accuracy:{correct:signaled.filter(r=>r.signal===r.actual).length,total:signaled.length},coverage:{correct:signaled.length,total:rows.length}}};}
function renderPerformanceMatrix(type,e){
 const kinds=["controlled","high_impact","quiet","whipsaw"];
 const rows=(["exploratory","paired"].includes(type)?archiveFor(type):type==="live"?payload.history||[]:[]).filter(r=>r.actual!=null);
 const total=rows.length;
 const complete=total>0&&total===e?.sessions&&rows.every(r=>kinds.includes(r.actual));
 const fmt=n=>n.toLocaleString("en-GB");
 $("matrix-period").textContent=e?dateStr(e.start)+" to "+dateStr(e.end):"No completed sessions";
 for(const k of kinds){
  const n=rows.filter(r=>r.actual===k).length;
  const issued=rows.filter(r=>r.signal===k).length;
  const hit=rows.filter(r=>r.actual===k&&r.signal===k).length;
  const active=k==="quiet"||k==="high_impact"&&(type==="paired"||type==="live")||issued>0;
  $("reliability-"+k).textContent=complete&&issued?pct(hit/issued):"—";
  $("status-"+k).textContent=complete&&issued?(k==="high_impact"&&type==="paired"?"Exploratory reliability":"Signal reliability"):!active?(k==="high_impact"?"Under research":"Not forecast"):"No scored signals";
  $("signals-"+k).textContent="Signals issued: "+(complete?fmt(issued)+" ("+pct(issued/total)+")":"—");
  $("correct-"+k).textContent="Correct predictions: "+(complete&&issued?fmt(hit)+" of "+fmt(issued):"—");
  $("frequency-"+k).textContent=(type==="live"?"Observed frequency: ":"Historical frequency: ")+(complete?pct(n/total)+" ("+fmt(n)+" days)":"—");
 }
 $("matrix-total").textContent=complete?"Total: "+fmt(total)+" evaluated sessions (100%)":total?"Session archive does not reconcile with evaluation totals. Distribution unavailable.":"No complete session archive available for this dataset.";
}
function renderTrack(){
 const type=$("dataset").value,e=["exploratory","paired"].includes(type)?historicalMetrics(type):type==="live"?deriveLive(payload.evaluations?.live):payload.evaluations?.test;
 renderPerformanceMatrix(type,e);
 $("coverage").textContent=pct(e?.coverage);
 $("coverage-count").textContent=countLabel(e?.counts?.coverage,"sessions");
 $("session-count").textContent=Number.isInteger(e?.sessions)?e.sessions.toLocaleString("en-GB"):"—";
 $("session-period").textContent=e?dateStr(e.start)+" to "+dateStr(e.end):"No completed sessions";
 $("eval-period").textContent=e?dateStr(e.start)+" to "+dateStr(e.end)+" · "+e.sessions.toLocaleString("en-GB")+" completed sessions":"No results available for this dataset.";
 $("eval-note").textContent=type==="paired"&&e?"Matched historical sessions, not live performance. High-impact threshold explored after testing: 15/18, Wilson 95% interval 60.8–94.2%; signals clustered in 2022 and 2025. Original Quiet test remains available separately.":type==="exploratory"&&e?"Preliminary, out-of-sample historical test; not live performance. Quiet day passed the initial gate. High-impact day did not qualify, so no high-impact signals were issued.":type==="live"?"Experimental live results. Only forecasts recorded before the open are included.":type==="test"?"Approved historical test; not live performance.":"";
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
function renderHistory(){
 const body=$("history"),type=$("dataset").value,historical=type!=="live";
 let rows=historical?archiveFor(type):payload.history||[];
 // The archive belongs to the preliminary test, not a later approved model.
 if(type==="test")rows=[];
 $("history-title").textContent=historical?"Historical session archive":"Live forecast history";
 $("history-description").textContent=historical?"Retrospective test · not live predictions":"Time-stamped pre-open forecasts";
 const filter=$("history-filter").value;
 rows=rows.filter(r=>filter==="all"||(filter==="signals"?["quiet","high_impact"].includes(r.signal):r.signal===filter)).slice().sort((a,b)=>b.date.localeCompare(a.date));
 const pages=Math.max(1,Math.ceil(rows.length/25));page=Math.min(Math.max(0,page),pages-1);
 $("prev-page").disabled=page===0;$("next-page").disabled=page>=pages-1;
 $("page-info").textContent=rows.length?(page*25+1)+"–"+Math.min((page+1)*25,rows.length)+" of "+rows.length.toLocaleString("en-GB"):"0 sessions";
 body.replaceChildren();if(!rows.length){empty(body,historical?"No session-level results for this dataset.":"No live forecasts recorded.",5);return}
 for(const r of rows.slice(page*25,(page+1)*25)){cells(body,[dateStr(r.date),names[r.signal],pct(r.probability),names[r.actual],r.actual==null?"Pending":!["quiet","high_impact"].includes(r.signal)?"Not scored":r.signal===r.actual?"Correct":"Incorrect"])}
}
$("dataset").addEventListener("change",()=>{page=0;renderTrack();renderHistory()});
$("history-filter").addEventListener("change",()=>{page=0;renderHistory()});
$("prev-page").addEventListener("click",()=>{page--;renderHistory()});
$("next-page").addEventListener("click",()=>{page++;renderHistory()});
async function getJSON(path){const r=await fetch(path,{cache:"no-store"});if(!r.ok)throw Error("Unavailable");return r.json();}
async function load(){const [live,study,archive,pstudy,parchive]=await Promise.allSettled([getJSON("data/results.json"),getJSON("data/historical-research.json"),getJSON("data/historical-sessions.json"),getJSON("data/paired-research.json"),getJSON("data/paired-sessions.json")]);
 if(live.status==="fulfilled"&&live.value.schema_version===1)payload=live.value;
 else{$("signal-title").textContent="No current forecast";$("signal-text").textContent="Live results could not be loaded. No forecast is implied.";}
 if(study.status==="fulfilled"&&study.value.schema_version===1)exploratory=study.value;
 if(archive.status==="fulfilled"&&archive.value.schema_version===1&&Array.isArray(archive.value.history))historicalRows=archive.value.history.slice().sort((a,b)=>a.date.localeCompare(b.date));
 if(pstudy.status==="fulfilled"&&pstudy.value.schema_version===1)paired=pstudy.value;
 if(parchive.status==="fulfilled"&&parchive.value.schema_version===1&&Array.isArray(parchive.value.history))pairedRows=parchive.value.history.slice().sort((a,b)=>a.date.localeCompare(b.date));
 if(payload.evaluations?.test){$("dataset").querySelector('[value="test"]').hidden=false;$("dataset").value="test";}
 else $("dataset").value=paired&&pairedRows.length?"paired":exploratory?"exploratory":"live";
 renderDaily();renderFreshness();renderTrack();renderHistory();
 if(exploratory)$("research-status").textContent="Quiet passed its initial historical gate. High-impact is an experimental addition, with a post-hoc threshold and limited evidence. Neither live performance nor independent reproduction is established.";
}
load();