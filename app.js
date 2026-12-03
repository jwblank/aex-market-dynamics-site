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
const colors=["#247d5d","#35976c","#65aa7e","#9bb88a","#c6bd83","#d4b366","#df9955","#d87946","#c75340","#b4373c"];
function drawGauge(p,issued){
 const seg=$("segments"),ticks=$("ticks");seg.replaceChildren();ticks.replaceChildren();
 for(let i=0;i<10;i++){let a=Math.PI+i*Math.PI/10+.025,b=Math.PI+(i+1)*Math.PI/10-.025;
  seg.append(svgEl("path",{d:"M "+(170+126*Math.cos(a))+" "+(150+126*Math.sin(a))+" A 126 126 0 0 1 "+(170+126*Math.cos(b))+" "+(150+126*Math.sin(b)),stroke:issued?colors[i]:"#dfe5e1","stroke-width":19,fill:"none"}));
  let t=svgEl("text",{x:170+101*Math.cos(Math.PI+(i+.5)*Math.PI/10),y:154+101*Math.sin(Math.PI+(i+.5)*Math.PI/10),class:"tick"});t.textContent=i+1;ticks.append(t)
 }
 $("needle").toggleAttribute("hidden",!issued);
 if(issued){$("needle").setAttribute("transform","rotate("+(p*180-90)+" 170 150)");$("score").textContent=Math.min(10,Math.floor(p*10)+1);let small=document.createElement("small");small.textContent=" / 10";$("score").append(small);$("score").className="score "+(p>=CUT?"active":"calm");$("gauge").setAttribute("aria-label","Risk score "+Math.min(10,Math.floor(p*10)+1)+" out of 10")}
 else{$("score").textContent="—";$("score").className="score";$("gauge").setAttribute("aria-label","No decisive risk score")}
}
drawGauge(null,false);
$("today-date").textContent=fmt.format(new Date())+" · Amsterdam";
const validRow=r=>r&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&Number.isFinite(r.probability)&&r.probability>=0&&r.probability<=1&&["limited","large","no_signal"].includes(r.signal);
function renderToday(d){
 const s=d.historical.metrics.thresholds["0.65"];
 $("today-accuracy").textContent=pct(s.precision);$("today-coverage").textContent=pct(s.coverage);
 $("today-evidence").textContent=count(s.correct)+" correct / "+count(s.n)+" decisions · "+count(d.historical.sessions)+" historical sessions. Not a guarantee of live performance.";
 let r=d.daily;
 if(!validRow(r)||r.date!==ymd(new Date()))return;
 let date=new Date(r.published_at);if(!Number.isFinite(date.getTime())||date>new Date()||ymd(date)!==r.date)return;
 let t=localParts(date);if(Number(t.hour)>=9)return;
 let p=r.probability;let expected=p<=1-CUT?"limited":p>=CUT?"large":"no_signal";if(expected!==r.signal)return;
 drawGauge(p,r.signal!=="no_signal");
 $("forecast-title").textContent=r.signal==="limited"?"Limited price range expected":r.signal==="large"?"Large price range expected":"No decisive forecast";
 $("forecast-title").className=r.signal==="limited"?"calm":r.signal==="large"?"active":"";
 $("probability").hidden=false;$("probability").textContent=pct(p);
 $("forecast-description").textContent="Estimated probability of an intraday range of 1.25% or more."+(r.signal==="no_signal"?" Decision confidence below 65%.":"");
 $("published").textContent="Published "+niceDate(r.date)+" at "+t.hour+":"+t.minute+" Amsterdam time · Experimental";
}
function row(id,values,current=false){const tr=document.createElement("tr");if(current)tr.className="current";for(let v of values){let td=document.createElement("td");td.textContent=v??"—";tr.append(td)}$(id).append(tr)}
function stats(id,values){$(id).replaceChildren();for(const [label,value,detail] of values){let d=document.createElement("div"),s=document.createElement("span"),b=document.createElement("b"),small=document.createElement("small");s.textContent=label;b.textContent=value;small.textContent=detail||"";d.append(s,b,small);$(id).append(d)}}
function renderHistorical(h){
 const m=h.metrics,s=m.thresholds["0.65"];
 $("test-period").textContent=niceDate(h.test_start)+" – "+niceDate(h.test_end)+" · "+count(h.sessions)+" sessions · "+count(h.available)+" with complete inputs";
 stats("historical-stats",[["Accuracy",pct(s.precision),count(s.correct)+" / "+count(s.n)],["Coverage",pct(s.coverage),count(s.n)+" / "+count(h.sessions)],["AUC",m.auc.toFixed(3),"All available sessions"],["Calibration error",(100*m.event_ece).toFixed(1)+" pp","Event probability bands"]]);
 for(const [label,q] of [["Limited (<1.25%)",s.low],["Large (≥1.25%)",s.high]])row("class-table",[label,count(q.correct)+" / "+count(q.n),pct(q.precision),pct(q.coverage),pct(q.recall),interval(q.ci)]);
 for(const [t,q] of Object.entries(m.thresholds).sort((a,b)=>Number(a[0])-Number(b[0])))row("threshold-table",[pct(Number(t)),pct(q.precision),pct(q.coverage),count(q.correct)+" / "+count(q.n),count(q.high.n)],Number(t)===CUT);
 for(const q of m.probability_bands)row("calibration-table",[Math.round(q.lo*100)+"–"+Math.round((q.lo+.1)*100)+"%",pct(q.mean_p),pct(q.observed),count(q.n)]);
 row("benchmark-table",["Market Pulse ensemble",dec(m.brier),m.auc.toFixed(3)],true);
 const labels={combined:"Combined volatility benchmark",VIX:"VIX",HAR:"HAR",ATR14:"ATR (14 days)",GARCH:"GARCH",rolling_frequency:"Rolling historical frequency"};
 for(const [k,v] of Object.entries(h.benchmarks).sort((a,b)=>a[1].brier-b[1].brier))row("benchmark-table",[labels[k]||k,dec(v.brier),v.auc.toFixed(3)]);
 $("benchmark-note").textContent="Brier skill versus the selected combined benchmark: "+pct(h.skill)+". Paired 95% interval for absolute Brier improvement: "+dec(h.gain_ci[0])+" to "+dec(h.gain_ci[1])+". This includes zero, so superiority is not established. The large-range event occurred in "+pct(h.event_rate)+" of available test sessions.";
}
const label=s=>({limited:"Limited range",large:"Large range",no_signal:"No decision",unavailable:"Unavailable"}[s]||"—");
let history=[],page=0;
function renderLive(rows){
 history=rows.slice().sort((a,b)=>b.date.localeCompare(a.date));let complete=rows.filter(r=>r.actual===0||r.actual===1);let issued=complete.filter(r=>["limited","large"].includes(r.signal));let correct=issued.filter(r=>(r.signal==="large"?1:0)===r.actual);let pending=rows.filter(r=>r.actual==null).length;
 stats("live-stats",[["Evaluated sessions",count(complete.length)],["Accuracy",issued.length?pct(correct.length/issued.length):"—",count(correct.length)+" / "+count(issued.length)],["Coverage",complete.length?pct(issued.length/complete.length):"—"],["Pending",count(pending)]]);
 $("live-note").textContent=complete.length?"Small live samples do not establish reliability. All completed sessions since tracking began count towards coverage.":"No completed live forecasts yet. Historical research is not live performance.";renderPage()
}
function renderPage(){const size=15;let pages=Math.max(1,Math.ceil(history.length/size));page=Math.max(0,Math.min(page,pages-1));$("live-table").replaceChildren();for(const r of history.slice(page*size,(page+1)*size)){let decision=["limited","large"].includes(r.signal);let actual=r.actual==null?"Pending":r.actual?"Large range":"Limited range";let result=r.actual==null?"Pending":decision?((r.signal==="large"?1:0)===r.actual?"Correct":"Incorrect"):"Not scored";row("live-table",[niceDate(r.date),pct(r.probability),label(r.signal),actual,result])}if(!history.length)row("live-table",["No live records","—","—","—","—"]);$("page-info").textContent=(page+1)+" / "+pages;$("prev").disabled=page===0;$("next").disabled=page>=pages-1}
$("prev").addEventListener("click",()=>{page--;renderPage()});$("next").addEventListener("click",()=>{page++;renderPage()});
fetch("data/pulse.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("Data unavailable");return r.json()}).then(d=>{if(d.schema_version!==2||d.version!==VERSION||d.historical.version!==VERSION||!Array.isArray(d.history))throw Error("Wrong data version");renderHistorical(d.historical);renderLive(d.history);renderToday(d)}).catch(()=>{$("test-period").textContent="Historical report unavailable."; $("forecast-description").textContent="Forecast data could not be loaded. No current forecast is shown.";renderLive([])});
