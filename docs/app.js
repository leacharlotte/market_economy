'use strict';
const $=id=>document.getElementById(id),M=window.LabMath;
const tabIds=['gini','tax','laffer'];
const state={incomes:[1,3,6,10],comparisonIncomes:[2,4,6,8],comparing:false,rate:0,transfer:false,tab:'gini',error:null,comparisonError:null};
const num=(value,digits=3)=>value===null||!Number.isFinite(value)?'NA':value.toLocaleString('en-US',{minimumFractionDigits:0,maximumFractionDigits:digits,useGrouping:false});
const money=(value,digits=2)=>value.toLocaleString('en-US',{minimumFractionDigits:0,maximumFractionDigits:digits}).replaceAll(',',' ');
function selectTab(tab,focus=false){
  state.tab=tab;
  for(const t of tabIds){const active=t===tab;$(t+'-panel').hidden=!active;$(t+'-tab').setAttribute('aria-selected',String(active));$(t+'-tab').tabIndex=active?0:-1;}
  if(focus)$(tab+'-tab').focus();
  history.replaceState(null,'','#'+tab);
}
for(const t of tabIds){
  $(t+'-tab').addEventListener('click',()=>selectTab(t));
  $(t+'-tab').addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const index=e.key==='Home'?0:e.key==='End'?tabIds.length-1:(tabIds.indexOf(t)+(e.key==='ArrowRight'?1:-1)+tabIds.length)%tabIds.length;selectTab(tabIds[index],true);}});
}
window.addEventListener('hashchange',()=>{if(tabIds.includes(location.hash.slice(1)))selectTab(location.hash.slice(1));});
function path(points,X,Y){return points.map((p,i)=>`${i?'L':'M'}${X(p.x)},${Y(p.y)}`).join(' ');}
function incomeProfiles(){
  return [
    {id:1,values:state.incomes,error:state.error,color:'#5279bf'},
    ...(state.comparing?[{id:2,values:state.comparisonIncomes,error:state.comparisonError,color:'#c47a35'}]:[])
  ].map(p=>({...p,label:`Profile ${p.id}`,result:p.error?null:M.redistribute(p.values,state.rate,state.transfer)}));
}
function lorenzPointTooltips(series,X,Y,left,right,top,bottom,mobile){
  // Coincident points share one target, including the pre-tax/flat-tax curves.
  const unique=new Map();
  for(const s of series)for(const p of s.d.lorenz){
    const key=`${p.x.toFixed(10)},${p.y.toFixed(10)}`;
    const description=`${state.comparing?s.profile.label+', ':''}${s.label}`;
    if(unique.has(key))unique.get(key).descriptions.push(description);
    else unique.set(key,{...p,descriptions:[description]});
  }
  return [...unique.values()].map(p=>{
    const x=X(p.x),y=Y(p.y),text=`(${num(p.x)}, ${num(p.y)})`;
    const font=mobile?19:15,width=text.length*font*.6+24,height=font+22;
    const boxX=Math.max(left,Math.min(right-width,x-width/2));
    const boxY=y-height-13<top?y+13:y-height-13;
    const description=`${p.descriptions.join('; ')}. Population share ${num(p.x)}, income share ${num(p.y)}.`;
    return `<g class="lorenz-point" tabindex="0" role="img" aria-label="${description}"><circle class="point-hit" cx="${x}" cy="${y}" r="10"/><circle class="point-focus" cx="${x}" cy="${y}" r="6"/><g class="point-tooltip" aria-hidden="true" transform="translate(${boxX},${boxY})"><rect width="${width}" height="${height}" rx="6"/><text x="${width/2}" y="${height/2}" text-anchor="middle" dominant-baseline="middle">${text}</text></g></g>`;
  }).join('');
}
function renderLorenz(profiles){
  const series=profiles.flatMap(p=>p.result?[
    {profile:p,d:p.result.before,color:state.comparing?p.color:'#5279bf',label:'Pre-tax',dash:''},
    {profile:p,d:p.result.after,color:state.comparing?p.color:'#c47a35',label:'After tax',dash:'7 5'},
    ...(p.result.final?[{profile:p,d:p.result.final,color:state.comparing?p.color:'#168277',label:'After tax + transfer',dash:state.comparing?'2 5':''}]:[])
  ].filter(s=>s.d.lorenz):[]);
  const notes=profiles.filter(p=>p.result&&!p.result.before.lorenz).map(p=>`${state.comparing?p.label+': ':''}The Lorenz curve is undefined when total income is zero.`);
  $('lorenz-notes').textContent=notes.join(' ');
  $('lorenz-legend').hidden=series.length===0;
  $('lorenz-legend').innerHTML=profiles.map(p=>{
    const items=series.filter(s=>s.profile.id===p.id).map(s=>`<span><i class="line" style="border-color:${s.color};border-top-style:${s.dash==='2 5'?'dotted':s.dash?'dashed':'solid'}"></i>${s.label}</span>`).join('');
    return items?`<div class="legend-group">${state.comparing?`<strong class="profile-heading profile-${p.id}">${p.label}</strong>`:''}${items}</div>`:'';
  }).join('');
  if(!series.length){$('lorenz-chart').innerHTML='';$('lorenz-chart').setAttribute('aria-label',notes.join(' ')||'No valid income profile to display.');return;}
  const all=series.flatMap(s=>s.d.lorenz.map(p=>p.y)),low=Math.min(0,...all),high=Math.max(1,...all);
  const mobile=window.matchMedia('(max-width:700px)').matches;
  const left=mobile?88:95,size=mobile?310:400,bottom=25+size,right=left+size,center=left+size/2;
  const X=x=>left+x*size,Y=y=>bottom-(y-low)/(high-low)*size;
  let svg=`<svg viewBox="0 0 ${mobile?440:600} ${mobile?410:500}" role="group" aria-label="Lorenz curve points">`;
  for(let i=0;i<=4;i++){
    const x=i/4,y=low+(high-low)*i/4;
    svg+=`<line x1="${left}" y1="${Y(y)}" x2="${right}" y2="${Y(y)}" stroke="#e3ebee"/><line x1="${X(x)}" y1="25" x2="${X(x)}" y2="${bottom}" stroke="#edf2f4"/><text x="${X(x)}" y="${bottom+26}" text-anchor="middle">${num(x,2)}</text><text x="${left-12}" y="${Y(y)+5}" text-anchor="end">${num(y,2)}</text>`;
  }
  svg+=`<path d="M${X(0)},${Y(0)} L${X(1)},${Y(1)}" fill="none" stroke="#9caeb6" stroke-dasharray="6 5" stroke-width="1.5"/>`;
  for(const s of series){
    svg+=`<path d="${path(s.d.lorenz,X,Y)}" fill="none" stroke="${s.color}" stroke-width="3" ${s.dash?`stroke-dasharray="${s.dash}"`:''}/>`;
    for(const p of s.d.lorenz)svg+=state.comparing&&s.profile.id===2
      ?`<rect x="${X(p.x)-3.3}" y="${Y(p.y)-3.3}" width="6.6" height="6.6" fill="white" stroke="${s.color}" stroke-width="2"/>`
      :`<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="3.3" fill="white" stroke="${s.color}" stroke-width="2"/>`;
  }
  svg+=lorenzPointTooltips(series,X,Y,left,right,25,bottom,mobile);
  svg+=`<text x="${center}" y="${bottom+65}" text-anchor="middle" class="axis-title">Cumulative share of population</text><text x="24" y="${25+size/2}" transform="rotate(-90 24 ${25+size/2})" text-anchor="middle" class="axis-title">Cumulative share of income</text></svg>`;
  $('lorenz-chart').innerHTML=svg;
  $('lorenz-chart').setAttribute('aria-label',series.map(s=>`${state.comparing?s.profile.label+', ':''}${s.label}: Gini ${num(s.d.gini)}`).concat(notes).join('. '));
}
function renderProfileSummary(p){
  const heading=state.comparing?`<h4 class="profile-heading profile-${p.id}">${p.label}</h4>`:'';
  if(p.error)return `<div class="profile-summary">${heading}<p class="input-error">Please correct the income values for ${p.label.toLowerCase()}.</p></div>`;
  const r=p.result,sections=[['Pre-tax',r.before],['After flat tax (no transfer)',r.after],...(r.final?[['After flat tax + equal transfer',r.final]]:[])];
  return `<div class="profile-summary">${heading}<div class="summary-inputs"><div><span>Original (pre-tax) incomes</span><strong class="income-values">${p.values.map(v=>num(v,6)).join(', ')}</strong></div><div><span>Flat tax rate</span><strong>${num(state.rate*100,0)}<small>%</small></strong></div></div><p class="summary-note">${state.transfer?'Tax revenue is redistributed equally as a lump-sum transfer.':'Tax revenue is NOT redistributed (only a flat tax is applied).'}</p><div class="table-scroll"><table class="summary-table" aria-label="${p.label} summary"><thead><tr><th scope="col"></th><th scope="col">Mean income</th><th scope="col">Expected income gap</th><th scope="col">Gini</th></tr></thead><tbody>${sections.map(([label,d],i)=>`<tr class="regime-${i}"><th scope="row">${label}</th><td>${num(d.mean)}</td><td>${d.mean===0?'NA':num(d.gap)}</td><td class="gini-value">${num(d.gini)}</td></tr>`).join('')}</tbody></table></div></div>`;
}
function renderPairwise(p){
  const d=p.result?.before;
  return !d||d.mean===0?'':'<thead><tr><th scope="col"></th>'+d.values.map((v,i)=>`<th scope="col">Person ${i+1}</th>`).join('')+'</tr></thead><tbody>'+d.gaps.map((row,i)=>`<tr><th scope="row">Person ${i+1}</th>${row.map(v=>`<td>${num(v,3)}</td>`).join('')}</tr>`).join('')+'</tbody>';
}
function renderGini(){
  $('rate-value').textContent=num(state.rate*100,0);
  $('tax-rate').style.setProperty('--fill',`${state.rate/0.6*100}%`);
  $('gini-panel').classList.toggle('comparing',state.comparing);
  $('second-profile').hidden=!state.comparing;
  $('add-profile').hidden=state.comparing;
  $('add-profile').setAttribute('aria-expanded',String(state.comparing));
  $('incomes-label').textContent=state.comparing?'Profile 1 incomes:':'Original incomes:';
  for(const [input,error] of [['incomes',state.error],['incomes-2',state.comparisonError]]){
    $(input).setAttribute('aria-invalid',String(Boolean(error)));
    $(input+'-error').hidden=!error;
    $(input+'-error').textContent=error||'';
  }
  const profiles=incomeProfiles();
  $('gini-summary').innerHTML=profiles.map(renderProfileSummary).join('');
  $('pairwise-profile-1').hidden=!state.comparing;
  $('pairwise-second').hidden=!state.comparing;
  $('pairwise-table').innerHTML=renderPairwise(profiles[0]);
  $('pairwise-table').setAttribute('aria-label','Profile 1 pairwise income gaps');
  $('pairwise-table-2').innerHTML=state.comparing?renderPairwise(profiles[1]):'';
  $('pairwise-table-2').setAttribute('aria-label','Profile 2 pairwise income gaps');
  renderLorenz(profiles);
}
function updateIncomeProfiles(){
  for(const [input,values,error] of [['incomes','incomes','error'],...(state.comparing?[['incomes-2','comparisonIncomes','comparisonError']]:[])]){
    try{state[values]=M.parseIncomes($(input).value);state[error]=null;}catch(e){state[error]=e.message;}
  }
  renderGini();
}
$('income-form').addEventListener('submit',e=>{e.preventDefault();updateIncomeProfiles();});
$('add-profile').addEventListener('click',()=>{state.comparing=true;updateIncomeProfiles();$('incomes-2').focus();});
$('remove-profile').addEventListener('click',()=>{state.comparing=false;state.comparisonError=null;renderGini();$('add-profile').focus();});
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
let resizeFrame;window.addEventListener('resize',()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{renderLorenz(incomeProfiles());});});
renderGini();renderTax();selectTab(tabIds.includes(location.hash.slice(1))?location.hash.slice(1):'gini');
