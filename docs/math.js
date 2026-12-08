(function (root) {
  'use strict';
  const breaks = [0,15000,32800,42900,57200,75200,81000,107400,139600,182600,783200,Infinity];
  const rates = [0,.0077,.0088,.0264,.0297,.0594,.066,.088,.11,.132,.115];
  function parseIncomes(text) {
    const values=text.replaceAll(';',',').split(',').map(v=>v.trim()).filter(Boolean).map(Number).filter(Number.isFinite);
    if(values.length>100)throw new Error('Error: Too many inputs (maximum 100 incomes allowed).');
    if(!values.length)throw new Error('Please enter at least one numeric income.');
    return values;
  }
  function distribution(values) {
    const n=values.length, total=values.reduce((a,b)=>a+b,0), mean=total/n;
    const gaps=values.map(a=>values.map(b=>Math.abs(a-b)));
    const gap=gaps.reduce((a,row)=>a+row.reduce((b,v)=>b+v,0),0)/(n*n);
    let cumulative=0;
    const lorenz=total===0?null:[{x:0,y:0},...values.slice().sort((a,b)=>a-b).map((v,i)=>({x:(i+1)/n,y:(cumulative+=v)/total}))];
    return {values,n,total,mean,gap,gaps,gini:mean===0?null:gap/(2*mean),lorenz};
  }
  function redistribute(values,rate,enabled) {
    const before=distribution(values), after=distribution(values.map(v=>(1-rate)*v));
    const transfer=enabled?rate*before.mean:0;
    return {before,after,final:enabled?distribution(after.values.map(v=>v+transfer)):null,transfer,revenue:rate*before.total};
  }
  function tax(income) {
    if (!Number.isFinite(income)||income<0) throw new Error('Please enter a non-negative taxable income.');
    const rows=rates.map((rate,i)=>({lower:breaks[i],upper:breaks[i+1],rate,amount:Math.max(0,Math.min(income,breaks[i+1])-breaks[i])}));
    rows.forEach(r=>r.tax=r.amount*r.rate);
    const total=rows.reduce((s,r)=>s+r.tax,0);
    // Match the original Shiny app: at a boundary, use the bracket below it.
    const index=income===0?0:Math.max(0,breaks.findIndex((v,i)=>i<rates.length&&income>v&&income<=breaks[i+1]));
    return {income,rows,total,average:income>0?total/income:0,marginal:rates[index],index,net:income-total};
  }
  function laffer(epsilon,a) {
    if(!Number.isFinite(epsilon)||epsilon<=0||!Number.isFinite(a)||a<=0)throw new Error('Laffer parameters must be positive and finite.');
    function curve(epsilon,a){
      const exponent=epsilon*a,tauStar=1/(1+exponent);
      const points=Array.from({length:501},(_,i)=>{
        const tau=i/500;
        return {tau,revenue:tau*Math.pow(1-tau,exponent),meb:tau===1?Infinity:tau/(1-tau)*exponent};
      });
      return {epsilon,a,tauStar,revenueStar:tauStar*Math.pow(1-tauStar,exponent),points};
    }
    return {baseline:curve(0.1,1.9),chosen:curve(epsilon,a)};
  }
  const api={breaks,rates,parseIncomes,distribution,redistribute,tax,laffer};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.LabMath=api;
})(typeof window!=='undefined'?window:globalThis);
