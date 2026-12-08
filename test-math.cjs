const assert=require('node:assert/strict');
const M=require('./docs/math.js');
let checks=0;
function near(actual,expected,tolerance=1e-10){assert.ok(Math.abs(actual-expected)<=tolerance,`${actual} != ${expected}`);checks++;}
const d=M.distribution([1,3,6,10]);
near(d.mean,5);near(d.gap,3.75);near(d.gini,.375);
assert.deepEqual(d.gaps,[[0,2,5,9],[2,0,3,7],[5,3,0,4],[9,7,4,0]]);
assert.deepEqual(d.lorenz,[{x:0,y:0},{x:.25,y:.05},{x:.5,y:.2},{x:.75,y:.5},{x:1,y:1}]);
const r=M.redistribute([1,3,6,10],.3,true);
near(r.after.gini,.375);near(r.final.gini,.2625);near(r.transfer,1.5);near(r.final.mean,5);near(r.revenue,6);
near(M.distribution([5,5,5,5]).gini,0);near(M.distribution([0,0,0,10]).gini,.75);
assert.equal(M.distribution([0,0]).gini,null);assert.equal(M.distribution([0,0]).lorenz,null);
near(M.distribution([5]).gini,0);near(M.distribution([-2,2,10]).gini,.8);
const tax=M.tax(45000);near(tax.total,281.38);near(tax.average,281.38/45000);near(tax.marginal,.0264);near(tax.net,44718.62);
near(M.tax(0).total,0);near(M.tax(0).average,0);near(M.tax(0).marginal,0);
near(M.tax(15000).total,0);near(M.tax(15000).marginal,0);
near(M.tax(100000).total,2736.58);near(M.tax(100000).marginal,.066);
near(M.tax(783200).marginal,.132);near(M.tax(800000).marginal,.115);
// Independent cumulative schedule and continuity checks at every threshold.
let cumulative=0;
for(let i=1;i<M.breaks.length-1;i++){
  cumulative+=(M.breaks[i]-M.breaks[i-1])*M.rates[i-1];
  near(M.tax(M.breaks[i]).total,cumulative,1e-8);
  near(M.tax(M.breaks[i]+.01).total-M.tax(M.breaks[i]).total,.01*M.rates[i],1e-8);
  near(M.tax(M.breaks[i]).total-M.tax(M.breaks[i]-.01).total,.01*M.rates[i-1],1e-8);
}
// Gini invariance and the redistribution identity across deterministic samples.
for(let n=1;n<=100;n++){
  const values=Array.from({length:n},(_,i)=>(i*i*37+11)%97),rate=(n%61)/100;
  const x=M.redistribute(values,rate,true);
  near(x.before.gini,x.after.gini);near(x.final.gini,(1-rate)*x.before.gini);near(x.final.mean,x.before.mean);
  const area=x.before.lorenz.slice(1).reduce((sum,p,i)=>sum+(p.x-x.before.lorenz[i].x)*(p.y+x.before.lorenz[i].y)/2,0);
  near(x.before.gini,1-2*area);
}
assert.deepEqual(M.parseIncomes('1, abc, 2'),[1,2]);
assert.deepEqual(M.parseIncomes('1; 2.5, 3, 4'),[1,2.5,3,4]);
for(const text of ['', 'abc','Infinity',Array(101).fill('1').join(','),'1e309'])assert.throws(()=>M.parseIncomes(text));
for(const y of [-1,NaN,Infinity])assert.throws(()=>M.tax(y));
// Tutorial 5: analytical special case, endpoints and the MEB = 1 optimum.
const quadratic=M.laffer(.5,2);
near(quadratic.chosen.tauStar,.5);near(quadratic.chosen.revenueStar,.25);
near(quadratic.chosen.points[250].revenue,.25);near(quadratic.chosen.points[250].meb,1);
near(quadratic.baseline.tauStar,100/119);
const originalBaseline=M.laffer(.1,1.9).baseline;
for(const [epsilon,a] of [[.1,1],[.1,1.9],[.1,2.5],[.57,1.6],[1,1],[1,2.5]]){
  const model=M.laffer(epsilon,a),c=model.chosen;
  assert.deepEqual(model.baseline,originalBaseline);
  assert.equal(c.points.length,501);
  near(c.points[0].tau,0);near(c.points[500].tau,1);
  near(c.points[0].revenue,0);near(c.points[500].revenue,0);
  near(c.points[0].meb,0);assert.equal(c.points[500].meb,Infinity);
  near(c.tauStar/(1-c.tauStar)*epsilon*a,1);
  assert.ok(c.points.every(p=>Number.isFinite(p.revenue)&&p.revenue>=0&&p.revenue<=c.revenueStar+1e-12));
  assert.ok(c.points.slice(0,-1).every((p,i)=>Number.isFinite(p.meb)&&(i===0||p.meb>c.points[i-1].meb)));
  const dt=1e-6,R=t=>t*Math.pow(1-t,epsilon*a);
  assert.ok(R(c.tauStar)>R(c.tauStar-dt)&&R(c.tauStar)>R(c.tauStar+dt));
}
assert.ok(M.laffer(1,1.9).chosen.tauStar<M.laffer(.1,1.9).chosen.tauStar);
assert.ok(M.laffer(.1,2.5).chosen.tauStar<M.laffer(.1,1).chosen.tauStar);
for(const args of [[0,1.9],[-1,1.9],[NaN,1.9],[.1,0],[.1,Infinity]])assert.throws(()=>M.laffer(...args));
console.log(`Passed ${checks} numerical checks plus parsing, matrix and Laffer curve assertions.`);
