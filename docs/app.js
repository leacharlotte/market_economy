'use strict';
const $=id=>document.getElementById(id),M=window.LabMath;
const state={incomes:[1,3,6,10],rate:0,transfer:false,tab:'gini',error:null};
const num=(value,digits=3)=>value===null||!Number.isFinite(value)?'NA':value.toLocaleString('en-US',{minimumFractionDigits:0,maximumFractionDigits:digits,useGrouping:false});
const money=(value,digits=2)=>value.toLocaleString('en-US',{minimumFractionDigits:0,maximumFractionDigits:digits}).replaceAll(',',' ');
function selectTab(tab,focus=false){
  state.tab=tab;
  for(const t of ['gini','tax']){const active=t===tab;$(t+'-panel').hidden=!active;$(t+'-tab').setAttribute('aria-selected',String(active));$(t+'-tab').tabIndex=active?0:-1;}
  if(focus)$(tab+'-tab').focus();
  history.replaceState(null,'','#'+tab);
}
for(const t of ['gini','tax']){
  $(t+'-tab').addEventListener('click',()=>selectTab(t));
  $(t+'-tab').addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();selectTab(e.key==='Home'?'gini':e.key==='End'?'tax':state.tab==='gini'?'tax':'gini',true);}});
}
window.addEventListener('hashchange',()=>{if(['#gini','#tax'].includes(location.hash))selectTab(location.hash.slice(1));});
function path(points,X,Y){return points.map((p,i)=>`${i?'L':'M'}${X(p.x)},${Y(p.y)}`).join(' ');}
function renderLorenz(r){
  const series=[{d:r.before,color:'#5279bf',label:'Pre-tax'},{d:r.after,color:'#c47a35',label:'After tax',dash:true},...(r.final?[{d:r.final,color:'#168277',label:'After tax + transfer'}]:[])].filter(s=>s.d.lorenz);
  $('lorenz-legend').hidden=series.length===0;$('transfer-legend').hidden=!state.transfer;
  if(!series.length){$('lorenz-chart').innerHTML='';return;}
  const all=series.flatMap(s=>s.d.lorenz.map(p=>p.y)),low=Math.min(0,...all),high=Math.max(1,...all);
  const mobile=window.matchMedia('(max-width:700px)').matches;
  const left=mobile?88:95,size=mobile?310:400,bottom=25+size,right=left+size,center=left+size/2;
  const X=x=>left+x*size,Y=y=>bottom-(y-low)/(high-low)*size;
  let svg=`<svg viewBox="0 0 ${mobile?440:600} ${mobile?410:500}" aria-hidden="true">`;
  for(let i=0;i<=4;i++){
    const x=i/4,y=low+(high-low)*i/4;
    svg+=`<line x1="${left}" y1="${Y(y)}" x2="${right}" y2="${Y(y)}" stroke="#e3ebee"/><line x1="${X(x)}" y1="25" x2="${X(x)}" y2="${bottom}" stroke="#edf2f4"/><text x="${X(x)}" y="${bottom+26}" text-anchor="middle">${num(x,2)}</text><text x="${left-12}" y="${Y(y)+5}" text-anchor="end">${num(y,2)}</text>`;
  }
  svg+=`<path d="M${X(0)},${Y(0)} L${X(1)},${Y(1)}" fill="none" stroke="#9caeb6" stroke-dasharray="6 5" stroke-width="1.5"/>`;
  for(const s of series){
    svg+=`<path d="${path(s.d.lorenz,X,Y)}" fill="none" stroke="${s.color}" stroke-width="3" ${s.dash?'stroke-dasharray="6 5"':''}/>`;
    for(const p of s.d.lorenz)svg+=`<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="3.3" fill="white" stroke="${s.color}" stroke-width="2"/>`;
  }
  svg+=`<text x="${center}" y="${bottom+65}" text-anchor="middle" class="axis-title">Cumulative share of population</text><text x="24" y="${25+size/2}" transform="rotate(-90 24 ${25+size/2})" text-anchor="middle" class="axis-title">Cumulative share of income</text></svg>`;
  $('lorenz-chart').innerHTML=svg;
  $('lorenz-chart').setAttribute('aria-label',series.map(s=>`${s.label}: Gini ${num(s.d.gini)}`).join('. '));
}
function renderGini(){
  $('rate-value').textContent=num(state.rate*100,0);
  $('tax-rate').style.setProperty('--fill',`${state.rate/0.6*100}%`);
  if(state.error){$('gini-summary').textContent=state.error;$('pairwise-table').innerHTML='';$('lorenz-chart').innerHTML='';$('lorenz-legend').hidden=true;return;}
  const r=M.redistribute(state.incomes,state.rate,state.transfer);
  const sections=[['Pre-tax',r.before],['After flat tax (no transfer)',r.after],...(r.final?[['After flat tax + equal transfer',r.final]]:[])];
  $('gini-summary').innerHTML=`<div class="summary-inputs"><div><span>Original (pre-tax) incomes</span><strong class="income-values">${state.incomes.map(v=>num(v,6)).join(', ')}</strong></div><div><span>Flat tax rate</span><strong>${num(state.rate*100,0)}<small>%</small></strong></div></div><p class="summary-note">${state.transfer?'Tax revenue is redistributed equally as a lump-sum transfer.':'Tax revenue is NOT redistributed (only a flat tax is applied).'}</p><div class="table-scroll"><table class="summary-table"><thead><tr><th scope="col"></th><th scope="col">Mean income</th><th scope="col">Expected income gap</th><th scope="col">Gini</th></tr></thead><tbody>${sections.map(([label,d],i)=>`<tr class="regime-${i}"><th scope="row">${label}</th><td>${num(d.mean)}</td><td>${d.mean===0?'NA':num(d.gap)}</td><td class="gini-value">${num(d.gini)}</td></tr>`).join('')}</tbody></table></div>`;
  const d=r.before;
  $('pairwise-table').innerHTML=d.mean===0?'':'<thead><tr><th scope="col"></th>'+d.values.map((v,i)=>`<th scope="col">Person ${i+1}</th>`).join('')+'</tr></thead><tbody>'+d.gaps.map((row,i)=>`<tr><th scope="row">Person ${i+1}</th>${row.map(v=>`<td>${num(v,3)}</td>`).join('')}</tr>`).join('')+'</tbody>';
  renderLorenz(r);
}
$('income-form').addEventListener('submit',e=>{e.preventDefault();try{state.incomes=M.parseIncomes($('incomes').value);state.error=null;}catch(error){state.error=error.message;}renderGini();});
$('tax-rate').addEventListener('input',e=>{state.rate=Number(e.target.value)/100;renderGini();});
$('redistribute').addEventListener('change',e=>{state.transfer=e.target.checked;renderGini();});
function renderTax(){
  try{
    const raw=$('tax-income').value.trim();if(!raw)throw new Error('Please enter a taxable income.');
    const r=M.tax(Number(raw));
    $('tax-table').innerHTML='<thead><tr><th scope="col">Taxable Income</th><th scope="col">Marginal Tax Rate</th><th scope="col">Income in Tax Bracket</th><th scope="col">Tax Payment in Tax Bracket</th></tr></thead><tbody>'+r.rows.filter(row=>row.amount>0).map(row=>`<tr><td>${Number.isFinite(row.upper)?money(row.lower,0)+' – '+money(row.upper,0):'> '+money(row.lower,0)} CHF</td><td>${num(row.rate*100,2)} %</td><td>${money(row.amount,0)} CHF</td><td>${money(row.tax)} CHF</td></tr>`).join('')+'</tbody>';
    $('tax-summary').innerHTML=`<div class="tax-metric"><span>Total Tax Payment</span><strong>${money(r.total)}<small>CHF</small></strong></div><div class="tax-metric"><span>Average Tax Rate</span><strong>${num(r.average*100,2)}<small>%</small></strong></div><div class="tax-metric"><span>Marginal Tax Rate</span><strong>${num(r.marginal*100,2)}<small>%</small></strong></div>`;
  }catch(error){$('tax-table').innerHTML='';$('tax-summary').textContent=error.message;}
}
$('tax-income').addEventListener('input',renderTax);
let resizeFrame;window.addEventListener('resize',()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{if(!state.error)renderLorenz(M.redistribute(state.incomes,state.rate,state.transfer));});});
renderGini();renderTax();selectTab(location.hash==='#tax'?'tax':'gini');
