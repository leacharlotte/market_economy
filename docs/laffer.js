(function(){
  'use strict';
  const get=id=>document.getElementById(id),math=window.LabMath;
  const settings={epsilon:0.1,a:1.9,view:'revenue'};
  const views=['revenue','meb'];
  const format=value=>Number(value.toFixed(3)).toString();

  function selectView(view,focus=false){
    settings.view=view;
    for(const v of views){
      const active=v===view;
      get(v+'-view-panel').hidden=!active;
      get(v+'-view-tab').setAttribute('aria-selected',String(active));
      get(v+'-view-tab').tabIndex=active?0:-1;
    }
    if(focus)get(view+'-view-tab').focus();
  }
  for(const view of views){
    get(view+'-view-tab').addEventListener('click',()=>selectView(view));
    get(view+'-view-tab').addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();
      selectView(e.key==='Home'?'revenue':e.key==='End'?'meb':view==='revenue'?'meb':'revenue',true);
    });
  }

  function drawChart(model,kind){
    const mobile=window.matchMedia('(max-width:700px)').matches;
    const width=mobile?440:720,height=mobile?360:440;
    const left=mobile?66:76,right=width-24,top=20,bottom=height-76;
    const series=[{...model.baseline,color:'#252b33',name:'Baseline'},{...model.chosen,color:'#5279bf',name:'Chosen'}];
    const yMax=kind==='meb'?5:1.05*Math.max(...series.flatMap(s=>s.points.map(p=>p.revenue)));
    const X=tau=>left+tau*(right-left),Y=value=>bottom-value/yMax*(bottom-top);
    const clip=kind+'-plot-clip';
    let svg=`<svg viewBox="0 0 ${width} ${height}" aria-hidden="true"><defs><clipPath id="${clip}"><rect x="${left}" y="${top}" width="${right-left}" height="${bottom-top}"/></clipPath></defs>`;
    for(let i=0;i<=4;i++){
      const tau=i/4;
      svg+=`<line x1="${X(tau)}" y1="${top}" x2="${X(tau)}" y2="${bottom}" class="plot-grid"/><text x="${X(tau)}" y="${bottom+27}" text-anchor="middle">${format(tau)}</text>`;
    }
    const yStep=kind==='meb'?1:0.1;
    for(let i=0;i*yStep<=yMax+1e-10;i++){
      const value=i*yStep;
      svg+=`<line x1="${left}" y1="${Y(value)}" x2="${right}" y2="${Y(value)}" class="plot-grid"/><text x="${left-12}" y="${Y(value)+5}" text-anchor="end">${format(value)}</text>`;
    }
    svg+=`<g clip-path="url(#${clip})">`;
    if(kind==='meb')svg+=`<line x1="${left}" y1="${Y(1)}" x2="${right}" y2="${Y(1)}" stroke="#798b93" stroke-width="1.5" stroke-dasharray="6 5"/>`;
    for(const s of series){
      // MEB tends to infinity at tau = 1; clip the finite curve to the 0–5 view.
      const points=s.points.filter(p=>Number.isFinite(p[kind]));
      const d=points.map((p,i)=>`${i?'L':'M'}${X(p.tau)},${Y(p[kind])}`).join(' ');
      svg+=`<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.7"/>`;
      svg+=`<line x1="${X(s.tauStar)}" y1="${top}" x2="${X(s.tauStar)}" y2="${bottom}" stroke="${s.color}" stroke-width="1.5" stroke-dasharray="${kind==='revenue'&&s.name==='Baseline'?'6 5':'2 5'}"/>`;
      svg+=`<circle cx="${X(s.tauStar)}" cy="${Y(kind==='meb'?1:s.revenueStar)}" r="4.5" fill="${s.color}"/>`;
    }
    svg+=`</g><text x="${(left+right)/2}" y="${height-12}" text-anchor="middle" class="axis-title">Top marginal tax rate τ</text><text x="20" y="${(top+bottom)/2}" text-anchor="middle" transform="rotate(-90 20 ${(top+bottom)/2})" class="axis-title">${kind==='meb'?'MEB(τ)':'Tax revenue R(τ)'}</text></svg>`;
    get(kind+'-chart').innerHTML=svg;
    get(kind+'-chart').setAttribute('aria-label',`${kind==='meb'?'MEB curve, shown from 0 to 5':'Laffer curve'}. Baseline: epsilon 0.10, a 1.90, revenue-maximizing tax rate ${model.baseline.tauStar.toFixed(3)}. Chosen: epsilon ${settings.epsilon.toFixed(2)}, a ${settings.a.toFixed(2)}, revenue-maximizing tax rate ${model.chosen.tauStar.toFixed(3)}.`);
  }

  function render(){
    const model=math.laffer(settings.epsilon,settings.a);
    get('epsilon-value').textContent=settings.epsilon.toFixed(2);
    get('a-value').textContent=settings.a.toFixed(1);
    get('laffer-epsilon').style.setProperty('--fill',`${(settings.epsilon-.1)/.9*100}%`);
    get('laffer-a').style.setProperty('--fill',`${(settings.a-1)/1.5*100}%`);
    get('laffer-parameters').innerHTML=`<span>Baseline: ε = 0.10, a = 1.90</span><span>Second curve: ε = ${settings.epsilon.toFixed(2)}, a = ${settings.a.toFixed(2)}</span>`;
    get('laffer-summary').innerHTML=`<div class="tax-metric"><span>Baseline</span><strong>${model.baseline.tauStar.toFixed(3)}</strong></div><div class="tax-metric"><span>Chosen parameters</span><strong>${model.chosen.tauStar.toFixed(3)}</strong></div>`;
    for(const kind of views)drawChart(model,kind);
  }
  for(const [id,key] of [['laffer-epsilon','epsilon'],['laffer-a','a']])get(id).addEventListener('input',e=>{settings[key]=Number(e.target.value);render();});
  let frame;
  window.addEventListener('resize',()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(render);});
  render();
})();
