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
const contextDistribution={"n":1232,"mean":0.2694620957591264,"median":0.1898848939130995,"mode":0.122,"curve":[0.55129,0.60495,0.76296,1.01603,1.34768,1.7341,2.14543,2.54898,2.91366,3.21437,3.43517,3.57042,3.62374,3.60567,3.53052,3.41365,3.26953,3.11063,2.94704,2.78625,2.63283,2.48822,2.35086,2.21696,2.08206,1.94263,1.79736,1.64759,1.4968,1.3497,1.21111,1.08508,0.97432,0.87994,0.80159,0.73786,0.68698,0.64737,0.618,0.59827,0.58757,0.58469,0.58753,0.59314,0.5982,0.5997,0.59567,0.58567,0.57086,0.55354,0.53639,0.52152,0.50987,0.50098,0.4934,0.48526,0.47493,0.46142,0.44459,0.42513,0.40443,0.38444,0.36743,0.35572,0.35126,0.35518,0.36738,0.38633,0.40917,0.43222,0.45171,0.46453,0.46887,0.46438,0.45196,0.43333,0.41041,0.38485,0.35779,0.32982,0.30121,0.27218,0.24322,0.2152,0.18933,0.16697,0.14931,0.13705,0.13016,0.12782,0.1286,0.13071,0.13234,0.13204,0.1289,0.12278,0.1143,0.1048,0.09606,0.08991,0.08769],"cdf":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.00081,0.00081,0.00081,0.00081,0.00162,0.00325,0.00406,0.00406,0.00487,0.00568,0.00568,0.00731,0.00893,0.00893,0.00974,0.01136,0.01542,0.01867,0.0211,0.0211,0.02435,0.0276,0.02922,0.03409,0.03653,0.03815,0.04302,0.04545,0.04789,0.05032,0.05357,0.05682,0.05925,0.06331,0.06494,0.06818,0.07224,0.07711,0.08036,0.08117,0.08442,0.09172,0.09416,0.09578,0.10065,0.10633,0.10958,0.11526,0.11769,0.12338,0.12662,0.13149,0.13312,0.13555,0.14042,0.14286,0.14773,0.1526,0.15666,0.16396,0.17208,0.17776,0.18101,0.18669,0.19156,0.19562,0.19968,0.20292,0.20779,0.21023,0.21347,0.21672,0.22159,0.22403,0.22971,0.23133,0.23377,0.23782,0.24432,0.24513,0.24919,0.25568,0.26136,0.26299,0.26705,0.27273,0.27679,0.28003,0.28734,0.28896,0.29464,0.29708,0.29789,0.30114,0.30519,0.31088,0.31737,0.32305,0.32792,0.33117,0.33604,0.34091,0.34578,0.34821,0.35308,0.3539,0.35552,0.36201,0.36364,0.36769,0.37094,0.37662,0.37825,0.38312,0.38474,0.3888,0.39042,0.39205,0.39367,0.3961,0.39854,0.39935,0.40097,0.40503,0.4099,0.41396,0.41721,0.42208,0.42451,0.42776,0.43182,0.43425,0.43588,0.43912,0.44643,0.44886,0.45211,0.45617,0.46185,0.46347,0.46834,0.4724,0.47646,0.47971,0.48214,0.48539,0.48539,0.49026,0.49269,0.49432,0.49594,0.50081,0.50325,0.50406,0.50731,0.51055,0.51136,0.51461,0.51867,0.51948,0.5211,0.52354,0.52516,0.53003,0.53328,0.53409,0.53734,0.53734,0.53977,0.5414,0.54383,0.54464,0.54627,0.5487,0.5487,0.55114,0.55195,0.55438,0.55438,0.55519,0.55844,0.56169,0.5625,0.56494,0.56818,0.57062,0.57549,0.57955,0.58523,0.58847,0.5901,0.59253,0.59497,0.59497,0.5974,0.60065,0.6039,0.60795,0.61282,0.61364,0.61364,0.61688,0.61769,0.61932,0.62013,0.62175,0.625,0.62906,0.63474,0.63555,0.63555,0.63961,0.64042,0.64123,0.64205,0.64448,0.64529,0.64935,0.6526,0.65422,0.65666,0.65747,0.65909,0.6599,0.66071,0.66153,0.66396,0.66721,0.66802,0.66883,0.67127,0.67451,0.67532,0.67532,0.67614,0.67857,0.68019,0.68182,0.68506,0.6875,0.68831,0.69075,0.69156,0.69318,0.69399,0.69562,0.69805,0.69805,0.70049,0.70049,0.70211,0.70373,0.70455,0.70536,0.70617,0.70617,0.70779,0.7086,0.71023,0.71023,0.71185,0.7151,0.71591,0.71672,0.71672,0.71753,0.71834,0.71916,0.72078,0.72159,0.72484,0.72565,0.72727,0.72808,0.72808,0.72808,0.72808,0.73052,0.73214,0.73295,0.73377,0.73377,0.73539,0.73539,0.7362,0.7362,0.73782,0.73945,0.74026,0.74107,0.74188,0.74188,0.74188,0.74432,0.74432,0.74513,0.74513,0.74594,0.74594,0.74594,0.74594,0.74675,0.74756,0.74838,0.74919,0.74919,0.75,0.75,0.75081,0.75081,0.75162,0.75244,0.75325,0.75487,0.75568,0.75568,0.75568,0.75812,0.75893,0.75974,0.76055,0.76055,0.76218,0.76218,0.76299,0.76299,0.76461,0.76542,0.76542,0.76623,0.76786,0.76867,0.77192,0.77273,0.77354,0.77354,0.77354,0.77354,0.77435,0.77435,0.77516,0.77597,0.7776,0.77841,0.77841,0.77841,0.77841,0.77841,0.77922,0.77922,0.77922,0.77922,0.77922,0.77922,0.77922,0.77922,0.78003,0.78166,0.78166,0.78328,0.78328,0.78328,0.78328,0.78409,0.7849,0.7849,0.7849,0.7849,0.7849,0.7849,0.7849,0.78653,0.78977,0.79058,0.79058,0.7914,0.79221,0.79221,0.79221,0.79302,0.79302,0.79383,0.79383,0.79545,0.79708,0.79708,0.79789,0.80032,0.80032,0.80032,0.80032,0.80032,0.80114,0.80276,0.80276,0.80276,0.80357,0.80357,0.80438,0.80519,0.80601,0.80763,0.80763,0.80763,0.80844,0.80925,0.81088,0.81088,0.81088,0.81169,0.81169,0.81169,0.8125,0.81331,0.81331,0.81412,0.81575,0.81575,0.81737,0.81737,0.81818,0.81899,0.81899,0.81899,0.81899,0.81981,0.81981,0.82143,0.82305,0.82468,0.82549,0.82955,0.83117,0.83117,0.83117,0.83198,0.83198,0.83442,0.83442,0.83523,0.83523,0.83523,0.83604,0.83685,0.83685,0.83685,0.83685,0.83685,0.83766,0.83929,0.83929,0.83929,0.83929,0.83929,0.83929,0.84172,0.84172,0.84172,0.84334,0.84416,0.84416,0.84416,0.84497,0.84659,0.8474,0.8474,0.8474,0.8474,0.8474,0.8474,0.8474,0.8474,0.84821,0.84821,0.84821,0.84821,0.84984,0.84984,0.84984,0.84984,0.85065,0.85065,0.85065,0.85146,0.85308,0.8539,0.8539,0.85471,0.85552,0.85633,0.85714,0.85714,0.85714,0.85714,0.85795,0.85795,0.86039,0.8612,0.8612,0.86201,0.86282,0.86282,0.86364,0.86526,0.86526,0.86526,0.86607,0.86607,0.86607,0.86769,0.86851,0.86932,0.86932,0.87013,0.87175,0.87175,0.87256,0.87256,0.87256,0.87256,0.87256,0.87256,0.87256,0.87256,0.87338,0.87419,0.87419,0.87419,0.87419,0.87662,0.87744,0.87906,0.87987,0.87987,0.87987,0.87987,0.87987,0.87987,0.88149,0.88149,0.88312,0.88312,0.88393,0.88393,0.88636,0.88636,0.88718,0.88718,0.88718,0.88718,0.88718,0.88799,0.88799,0.8888,0.8888,0.88961,0.88961,0.88961,0.88961,0.89042,0.89042,0.89042,0.89205,0.89367,0.89367,0.89367,0.89448,0.89529,0.89529,0.89529,0.8961,0.8961,0.89692,0.89692,0.89692,0.89773,0.89854,0.89854,0.89854,0.89935,0.89935,0.89935,0.89935,0.89935,0.90016,0.90016,0.90179,0.9026,0.9026,0.9026,0.9026,0.9026,0.90341,0.90341,0.90422,0.90422,0.90422,0.90422,0.90422,0.90503,0.90503,0.90503,0.90503,0.90503,0.90503,0.90503,0.90666,0.90828,0.90828,0.90828,0.90828,0.90828,0.90828,0.90909,0.90909,0.90909,0.90909,0.9099,0.9099,0.91071,0.91071,0.91071,0.91071,0.91153,0.91153,0.91153,0.91234,0.91234,0.91234,0.91315,0.91315,0.91315,0.91396,0.91477,0.91477,0.91477,0.91477,0.91558,0.91558,0.91558,0.91558,0.91558,0.91558,0.91558,0.9164,0.9164,0.91721,0.91721,0.91721,0.91802,0.91883,0.92045,0.92127,0.92127,0.9237,0.92451,0.92451,0.92451,0.92532,0.92614,0.92614,0.92614,0.92776,0.92938,0.92938,0.93019,0.93101,0.93182,0.93182,0.93182,0.93182,0.93182,0.93263,0.93263,0.93344,0.93425,0.93506,0.93506,0.93588,0.93669,0.93669,0.9375,0.93912,0.93994,0.93994,0.93994,0.94237,0.94237,0.94237,0.94237,0.94318,0.94481,0.94562,0.94562,0.94562,0.94562,0.94724,0.94805,0.94805,0.94886,0.94886,0.94886,0.94886,0.94968,0.94968,0.94968,0.9513,0.95211,0.95211,0.95211,0.95211,0.95211,0.95373,0.95373,0.95373,0.95373,0.95455,0.95536,0.95617,0.95698,0.9586,0.9586,0.9586,0.95942,0.95942,0.95942,0.95942,0.96023,0.96104,0.96104,0.96104,0.96104,0.96185,0.96185,0.96347,0.96429,0.96429,0.96429,0.96429,0.9651,0.96591,0.96591,0.96591,0.96591,0.96591,0.96672,0.96672,0.96672,0.96672,0.96672,0.96753,0.96753,0.96753,0.96753,0.96834,0.96834,0.96834,0.96916,0.96997,0.96997,0.96997,0.97078,0.97159,0.97321,0.97403,0.97403,0.97403,0.97484,0.97484,0.97484,0.97484,0.97484,0.97484,0.97646,0.97727,0.97727,0.97727,0.97808,0.97808,0.97808,0.97808,0.97808,0.9789,0.9789,0.9789,0.9789,0.9789,0.9789,0.9789,0.9789,0.9789,0.9789,0.9789,0.9789,0.9789,0.97971,0.98052,0.98133,0.98133,0.98133,0.98214,0.98214,0.98214,0.98214,0.98295,0.98295,0.98295,0.98295,0.98295,0.98295,0.98295,0.98377,0.98377,0.98377,0.98377,0.98458,0.98458,0.98458,0.98458,0.98458,0.98458,0.98458,0.98458,0.98458,0.98458,0.98458,0.98458,0.98458,0.98458,0.98458,0.98458,0.98458,0.98458,0.98539,0.98539,0.98539,0.98539,0.98539,0.98539,0.98539,0.9862,0.9862,0.9862,0.9862,0.9862,0.9862,0.9862,0.9862,0.9862,0.9862,0.9862,0.9862,0.9862,0.9862,0.9862,0.9862,0.9862,0.9862,0.98701,0.98701,0.98701,0.98701,0.98701,0.98701,0.98701,0.98701,0.98701,0.98782,0.98864,0.98864,0.98945,0.98945,0.98945,0.99026,0.99026,0.99026,0.99026,0.99026,0.99107,0.99107,0.99107,0.99107,0.99107,0.99188,0.99188,0.99269,0.99269,0.99269,0.99269,0.99269,0.99269,0.99269,0.99269,0.99269,0.99269,0.99269,0.99269,0.99269,0.99269,0.99269,0.99269,0.99269,0.99269,0.99269,0.99432,0.99432,0.99432,0.99513,0.99513,0.99513,0.99513,0.99513,0.99513,0.99513,0.99594,0.99675,0.99675,0.99675,0.99675,0.99675,0.99675,0.99675,0.99756,0.99756,0.99756,0.99756,0.99756,0.99838,0.99838,0.99919,0.99919,0.99919,0.99919,0.99919,0.99919,0.99919,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]};
function renderContext(h,r){
 const panel=$("historical-context");if(!panel)return;panel.hidden=true;
 const base=h.event_rate,p=r.probability,s=contextDistribution;
 if(r.signal==="no_signal"||!Number.isFinite(p)||p<0||p>1||h.available!==s.n||h.test_start!=="2022-01-28"||h.test_end!=="2026-12-01")return;
 $("context-today").textContent=pct(p);$("context-mean").textContent=pct(s.mean);$("context-median").textContent=pct(s.median);$("context-mode").textContent=pct(s.mode);
 const svg=$("context-chart"),ns="http://www.w3.org/2000/svg",add=(tag,attrs,txt)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(txt!==undefined)e.textContent=txt;svg.append(e);return e;};
 svg.replaceChildren();const x=v=>18+324*v,y=v=>138-112*v/Math.max(...s.curve);
 const line=s.curve.map((v,i)=>(i?"L":"M")+x(i/(s.curve.length-1)).toFixed(2)+" "+y(v).toFixed(2)).join(" ");
 add("path",{d:line+" L342 138 L18 138 Z",fill:"#e5edf5"});
 add("path",{d:line,fill:"none",stroke:"#829ab1","stroke-width":"1.8","stroke-linejoin":"round"});
 add("line",{x1:18,x2:342,y1:138,y2:138,stroke:"#a1adb9"});
 for(let i=0;i<=5;i++){const a=x(i/5);add("line",{x1:a,x2:a,y1:138,y2:143,stroke:"#a1adb9"});add("text",{x:a,y:156,"text-anchor":"middle",fill:"#586a7d","font-size":"10"},(i*20)+"%");}
 const marks=[{v:s.mean,c:"#586a7d",dash:"5 3"},{v:s.median,c:"#788c9e",dash:"2 3"},{v:s.mode,c:"#a0a9b4",dash:"1 3"},{v:p,c:r.signal==="large"?"#c55e16":"#286397",dash:""}];
 for(const m of marks){const at=x(m.v);add("line",{x1:at,x2:at,y1:18,y2:138,stroke:m.c,"stroke-width":m.dash?1.5:2.5,"stroke-dasharray":m.dash});}
 add("circle",{cx:x(p),cy:138,r:4,fill:marks[3].c,stroke:"white","stroke-width":1});
 svg.setAttribute("aria-label","Historical probability density. Today "+pct(p)+", mean "+pct(s.mean)+", median "+pct(s.median)+", estimated mode "+pct(s.mode)+".");
 const i=Math.round(p*1000),higher=Math.round((1-s.cdf[i])*100);
 $("context-summary").textContent="Today’s estimated probability is lower than on approximately "+higher+"% of historical forecasts.";
 $("context-period").textContent="Historical reference: "+count(s.n)+" forecasts · "+niceDate(h.test_start)+" – "+niceDate(h.test_end)+". Smoothed distribution.";
 $("context-frequency").textContent=Number.isFinite(base)?"Observed Large Range frequency in the same sample: "+pct(base)+".":"";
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
