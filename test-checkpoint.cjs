"use strict";
const assert = require("node:assert/strict");
const c = require("./checkpoint.js");
const key = [
  ["Lake","Pine","Not established"],["Swift","Cove","Not established"],
  [70,60,"Ash"],[50,60,"Line"],[60,60,"Neither"],[60,50,"Blue"]
];
const cases = [...c.forms,...c.transfers];
const snapshot = JSON.stringify(cases);
for(const [i,d] of cases.entries()){
  const extra=i>=2;
  assert.deepEqual(c.correct(d,extra),key[i]);
  const swapped={...d,data:d.data.slice().reverse(),names:d.names.slice().reverse()};
  const [a,b,v]=key[i];
  assert.deepEqual(c.correct(swapped,extra),extra?[b,a,v]:key[i]);
  assert.equal(c.score(d,key[i],extra).points,3);
  assert.throws(()=>c.score(d,[],extra));
  if(extra){
    for(const n of [101,-1,NaN,Infinity,""])assert.throws(()=>c.score(d,[n,b,v],true));
  }else{
    const [x,y]=c.rates(d);
    assert.equal(Math.abs(x.pooled-y.pooled),14);
    assert.equal(Math.abs(x.equal-y.equal),10);
    assert.equal(Math.sign(x.pooled-y.pooled),-Math.sign(x.equal-y.equal));
  }
}
for(let i=0;i<100;i++){
  const [a,b,d]=c.session();
  assert.notEqual(a.id,b.id);
  assert(c.transfers.some(t=>t.id===d.id));
}
const first=c.score(c.forms[0],["Tie","Tie","Not established"],false);
const end=c.score(c.forms[1],key[1],false);
const extra=c.score(c.transfers[2],[60,60,"Hill"],true);
const result=c.summary([first,end,extra]);
assert.equal(result.change,2);
assert.equal(result.transfer.points,2);
assert.equal(c.summary([end,first,extra]).change,-2);
assert.throws(()=>c.summary([first]));
assert.deepEqual(Object.keys(result),["schema","unit","before","after","transfer","change","interpretation"]);
assert.equal(JSON.stringify(cases),snapshot);
console.log("PASS | 2 parallel forms, 4 fresh cases, swapped rows, input guards and scoring");
