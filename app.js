"use strict";
const $=id=>document.getElementById(id);
const VERSION="range125-ensemble-v1", CUT=.65;
const pct=v=>Number.isFinite(v)?(100*v).toFixed(1)+"%":"—";
const dec=v=>Number.isFinite(v)?v.toFixed(4):"—";
const count=v=>Number.isFinite(v)?v.toLocaleString("en-GB"):"—";
const interval=v=>Array.isArray(v)?pct(v[0])+"–"+pct(v[1]):"—";
const fmt=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Amsterdam",day:"numeric",month:"long",year:"numeric"});
function localParts(date){return Object.fromEntries(new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Amsterdam",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(date).map(p=>[p.type,p.value]))}
function ymd(date){let t=localParts(date);return t.year+"-"+t.month+"-"+t.day}
function niceDate(s){return /^\d{4}-\d{2}-\d{2}$/.test(s)?fmt.format(new Date(s+"T12:00:00Z")):"—"}
function route(){let tab=location.hash.slice(1);if(!["today","performance","methodology"].includes(tab))tab="today";document.querySelectorAll(".page").forEach(e=>e.hidden=e.id!==tab);document.querySelectorAll("nav a").forEach(e=>e.dataset.tab===tab?e.setAttribute("aria-current","page"):e.removeAttribute("aria-current"))}
addEventListener("hashchange",route);route();
function svgEl(tag,attrs){const el=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el}
const colors=["#286397","#427eb1","#6798c1","#91b2cf","#b3c5d3","#d6c6b7","#e8b588","#e99a55","#dd7c32","#c55e16"];
function drawGauge(p,issued){
 const seg=$("segments"),ticks=$("ticks");seg.replaceChildren();ticks.replaceChildren();
 for(let i=0;i<10;i++){let a=Math.PI+i*Math.PI/10+.025,b=Math.PI+(i+1)*Math.PI/10-.025;
  seg.append(svgEl("path",{d:"M "+(170+126*Math.cos(a))+" "+(150+126*Math.sin(a))+" A 126 126 0 0 1 "+(170+126*Math.cos(b))+" "+(150+126*Math.sin(b)),stroke:issued?colors[i]:"#dfe5eb","stroke-width":19,fill:"none"}));
  let t=svgEl("text",{x:170+101*Math.cos(Math.PI+(i+.5)*Math.PI/10),y:154+101*Math.sin(Math.PI+(i+.5)*Math.PI/10),class:"tick"});t.textContent=i+1;ticks.append(t)
 }
 $("needle").toggleAttribute("hidden",!issued);
 if(issued){$("needle").setAttribute("transform","rotate("+(p*180-90)+" 170 150)");$("score").textContent=Math.min(10,Math.floor(p*10)+1);let small=document.createElement("small");small.textContent=" / 10";$("score").append(small);$("score").className="score "+(p>=CUT?"large-range":"limited-range");$("gauge").setAttribute("aria-label","Range probability score "+Math.min(10,Math.floor(p*10)+1)+" out of 10")}
 else{$("score").textContent="—";$("score").className="score";$("gauge").setAttribute("aria-label","No decision on the expected range")}
}
drawGauge(null,false);
const CLOSED=new Set(["2026-01-01","2026-04-03","2026-04-06","2026-05-01","2026-12-25","2027-01-01","2027-03-26","2027-03-29","2028-04-14","2028-04-17","2028-05-01","2028-12-25","2028-12-26"]); // XAMS exchange_calendars, 2026–2028.
function marketClosed(day){let weekday=new Date(day+"T12:00:00Z").getUTCDay();return weekday===0||weekday===6||CLOSED.has(day)}
function setStatus(now){
 const day=ymd(now),t=localParts(now);
 $("today-date").textContent=fmt.format(now)+" · Amsterdam";
 if(marketClosed(day)){
  $("forecast-title").textContent="Market closed";
  $("forecast-description").textContent="There is no scheduled AEX trading session today.";
 }else if(Number(t.hour)*60+Number(t.minute)<525){
  $("forecast-title").textContent="Awaiting today's assessment";
  $("forecast-description").textContent="A forecast may be issued before 08:45 Amsterdam time.";
 }else{
  $("forecast-title").textContent="No forecast available today";
  $("forecast-description").textContent="No pre-market forecast was recorded for today's session.";
 }
}
setStatus(new Date());
function validRow(r){
 if(!r||!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||!Number.isFinite(r.probability)||r.probability<0||r.probability>1||!/^[a-f0-9]{40}$/.test(r.commit_sha))return false;
 let p=r.probability,expected=p<=1-CUT?"limited":p>=CUT?"large":"no_signal";
 if(expected!==r.signal)return false;
 let calculated=new Date(r.calculated_at),recorded=new Date(r.published_at);
 if(!Number.isFinite(+calculated)||!Number.isFinite(+recorded)||calculated>recorded||recorded>new Date())return false;
 const beforeCutoff=d=>{let t=localParts(d),m=Number(t.hour)*60+Number(t.minute);return ymd(d)===r.date&&m>=420&&m<525};
 return beforeCutoff(calculated)&&beforeCutoff(recorded);
}
const proofUrl=r=>"https://github.com/jwblank/aex-market-dynamics-site/blob/"+r.commit_sha+"/data/forecasts/"+r.date+".json";
const localTime=d=>new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Amsterdam",hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZoneName:"short"}).format(d);
function renderContext(h,r){
 const panel=$("historical-context");if(!panel)return;panel.hidden=true;
 const base=h.event_rate,p=r.probability;
 if(r.signal==="no_signal"||!Number.isFinite(base)||base<=0||base>=1)return;
 $("context-today").textContent=pct(p);$("context-base").textContent=pct(base);
 $("context-today-bar").style.width=(100*p)+"%";$("context-today-bar").className="context-fill "+(r.signal==="large"?"context-large":"context-limited");
 $("context-base-bar").style.width=(100*base)+"%";
 const relative=Math.round(100*Math.abs(p/base-1));
 $("context-summary").textContent=relative===0?"Today’s estimated probability is close to the historical frequency.":"Today’s estimated probability is about "+relative+"% "+(p<base?"lower":"higher")+" than the historical frequency.";
 $("context-period").textContent="Historical reference: "+count(h.available)+" sessions with complete inputs · "+niceDate(h.test_start)+" – "+niceDate(h.test_end)+". Not a rolling average.";
 panel.hidden=false;
}
function renderToday(d){
 const s=d.historical.metrics.thresholds["0.65"];
 $("today-accuracy").textContent=pct(s.precision);$("today-coverage").textContent=pct(s.coverage);
 $("today-evidence").textContent=count(s.correct)+" correct / "+count(s.n)+" decisions · "+count(d.historical.sessions)+" historical sessions. Not a guarantee of live performance.";
 $("no-decision-rate").textContent="Historically, no decision was issued on around "+Math.round(100*(1-s.coverage))+"% of trading days.";
 let r=d.daily;
 if(!validRow(r)||r.date!==ymd(new Date())||marketClosed(r.date))return;
 let p=r.probability;
 drawGauge(p,r.signal!=="no_signal");
 renderContext(d.historical,r);
 $("forecast-title").textContent=r.signal==="limited"?"Limited Range expected":r.signal==="large"?"Large Range expected":"No decision today";
 $("forecast-title").className=r.signal==="limited"?"limited-range":r.signal==="large"?"large-range":"";
 $("probability").hidden=r.signal==="no_signal";$("probability").textContent=pct(p);
 $("forecast-description").textContent=r.signal==="no_signal"?"The model found insufficient evidence to issue a reliable forecast.":"Estimated probability of a Large Range (intraday range of 1.25% or more).";
 $("published").hidden=false;$("published").textContent="Recorded before market open · "+localTime(new Date(r.published_at))+" · "+niceDate(r.date);
 $("computed").hidden=false;$("computed").textContent="Calculated "+localTime(new Date(r.calculated_at))+" · Model "+VERSION;
 $("proof-link").href=proofUrl(r);$("proof-link").hidden=false;
}
function row(id,values,current=false){const tr=document.createElement("tr");if(current)tr.className="current";for(let v of values){let td=document.createElement("td");if(v instanceof Node)td.append(v);else td.textContent=v??"—";tr.append(td)}$(id).append(tr)}
function stats(id,values){$(id).replaceChildren();for(const [label,value,detail] of values){let d=document.createElement("div"),s=document.createElement("span"),b=document.createElement("b"),small=document.createElement("small");s.textContent=label;b.textContent=value;small.textContent=detail||"";d.append(s,b,small);$(id).append(d)}}
function renderHistorical(h){
 const m=h.metrics,s=m.thresholds["0.65"];
 $("test-period").textContent=niceDate(h.test_start)+" – "+niceDate(h.test_end)+" · "+count(h.sessions)+" sessions · "+count(h.available)+" with complete inputs";
 stats("historical-stats",[["Accuracy",pct(s.precision),count(s.correct)+" / "+count(s.n)],["Coverage",pct(s.coverage),count(s.n)+" / "+count(h.sessions)],["AUC",m.auc.toFixed(3),"All available sessions"],["Calibration error",(100*m.event_ece).toFixed(1)+" pp","Large-range probability bands"]]);
 for(const [label,q] of [["Limited Range (<1.25%)",s.low],["Large Range (≥1.25%)",s.high]])row("class-table",[label,count(q.correct)+" / "+count(q.n),pct(q.precision),pct(q.coverage),pct(q.recall),interval(q.ci)]);
 for(const [t,q] of Object.entries(m.thresholds).sort((a,b)=>Number(a[0])-Number(b[0])))row("threshold-table",[pct(Number(t)),pct(q.precision),pct(q.coverage),count(q.correct)+" / "+count(q.n),count(q.high.n)],Number(t)===CUT);
 for(const q of m.probability_bands)row("calibration-table",[Math.round(q.lo*100)+"–"+Math.round((q.lo+.1)*100)+"%",pct(q.mean_p),pct(q.observed),count(q.n)]);
 row("benchmark-table",["Market Pulse Ensemble (current dashboard model)",dec(m.brier),m.auc.toFixed(3),"—"],true);
 const labels={VIX:"VIX-based model",HAR:"HAR-based model",ATR14:"ATR (14 days)-based model",GARCH:"GARCH-based model",rolling_frequency:"Rolling historical frequency"};
 for(const [k,v] of Object.entries(h.benchmarks).filter(([k])=>k!=="combined").sort((a,b)=>a[1].brier-b[1].brier)){const improvement=1-m.brier/v.brier;row("benchmark-table",[labels[k]||k,dec(v.brier),v.auc.toFixed(3),Number.isFinite(improvement)?(improvement>0?"+":"")+pct(improvement):"—"]);}
 const conventional=Object.entries(h.benchmarks).filter(([k])=>k!=="combined").map(([,v])=>v);
 const better=conventional.length>0&&conventional.every(v=>m.brier<v.brier);
 $("benchmark-note").textContent=(better?"Market Pulse achieved a lower Brier score than each conventional benchmark shown in this historical sample. ":"Market Pulse is compared with conventional benchmarks on the same historical sample. ")+"These are historical point estimates, not proof of statistically significant superiority over every benchmark or better investment outcomes. Large-range days occurred in "+pct(h.event_rate)+" of available test sessions.";
 const visitor=$("visitor-benchmark");if(visitor&&better){visitor.textContent="In historical testing, Market Pulse achieved a lower probability error (Brier score) than each of the conventional reference models shown on Performance. This supports its value as a daily probability forecast, not a guarantee of better trading results.";visitor.hidden=false;}
 const c=h.benchmarks.combined;
 if(c&&$("combined-reference")){$("combined-reference").textContent="Historical comparison on the same "+count(h.available)+" sessions: Market Pulse Ensemble — Brier score "+dec(m.brier)+", AUC "+m.auc.toFixed(3)+"; Combined Volatility Model — Brier score "+dec(c.brier)+", AUC "+c.auc.toFixed(3)+". Relative Brier score improvement: "+pct(1-m.brier/c.brier)+".";
 if(Array.isArray(h.gain_ci)&&h.gain_ci.length===2){const includesZero=h.gain_ci[0]<=0&&h.gain_ci[1]>=0;$("combined-uncertainty").textContent="Paired 95% confidence interval for the absolute Brier score improvement: "+dec(h.gain_ci[0])+" to "+dec(h.gain_ci[1])+". "+(includesZero?"The interval includes zero: superiority over this custom reference has not been established.":"The interval excludes zero in this retrospective sample.");}}

}
const label=s=>({limited:"Limited Range",large:"Large Range",no_signal:"No decision",unavailable:"Unavailable"}[s]||"—");
let history=[],page=0;
function renderLive(rows){
 history=rows.slice().sort((a,b)=>b.date.localeCompare(a.date));let complete=rows.filter(r=>r.actual===0||r.actual===1);let probabilities=complete.filter(validRow);let issued=probabilities.filter(r=>["limited","large"].includes(r.signal));let correct=issued.filter(r=>(r.signal==="large"?1:0)===r.actual);let pending=rows.filter(r=>r.actual==null).length;
 stats("live-stats",[["Evaluated sessions",count(complete.length)],["Accuracy",issued.length?pct(correct.length/issued.length):"—",count(correct.length)+" / "+count(issued.length)],["Coverage",complete.length?pct(issued.length/complete.length):"—"],["Pending",count(pending)],["Brier score",probabilities.length?dec(probabilities.reduce((s,r)=>s+(r.probability-r.actual)**2,0)/probabilities.length):"—",count(probabilities.length)+" evaluated probabilities"]]);
 $("live-note").textContent=complete.length?"Small live samples do not establish reliability. All completed sessions since tracking began count towards coverage.":"No completed live forecasts yet. Historical research is not live performance.";renderPage()
}
function renderPage(){const size=15;let pages=Math.max(1,Math.ceil(history.length/size));page=Math.max(0,Math.min(page,pages-1));$("live-table").replaceChildren();for(const r of history.slice(page*size,(page+1)*size)){let decision=validRow(r)&&["limited","large"].includes(r.signal);let actual=r.actual==null?"Pending":r.actual?"Large Range":"Limited Range";let result=r.actual==null?"Pending":decision?((r.signal==="large"?1:0)===r.actual?"Correct":"Incorrect"):"Not scored";let proof="—";if(validRow(r)){proof=document.createElement("a");proof.href=proofUrl(r);proof.textContent=localTime(new Date(r.published_at));proof.target="_blank";proof.rel="noopener noreferrer";proof.className="proof-link"}row("live-table",[niceDate(r.date),pct(r.probability),label(r.signal),actual,result,proof])}if(!history.length)row("live-table",["No live records","—","—","—","—","—"]);$("page-info").textContent=(page+1)+" / "+pages;$("prev").disabled=page===0;$("next").disabled=page>=pages-1}
$("prev").addEventListener("click",()=>{page--;renderPage()});$("next").addEventListener("click",()=>{page++;renderPage()});
fetch("data/pulse.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("Data unavailable");return r.json()}).then(d=>{if(d.schema_version!==2||d.version!==VERSION||d.historical.version!==VERSION||!Array.isArray(d.history))throw Error("Wrong data version");renderHistorical(d.historical);renderLive(d.history);renderToday(d)}).catch(()=>{$("test-period").textContent="Historical report unavailable."; if(!marketClosed(ymd(new Date()))) $("forecast-description").textContent="Forecast data could not be loaded. No current forecast is shown.";renderLive([])});
