// From source/ with dependencies installed: npx tsx --test tests/analytics.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { runForecast, validateWeek, pCurve, pAny, type Opts } from "../src/lib/forecast";
import { overview, hist, cnProjection } from "../src/lib/domain";
import { app, parseHash } from "../src/lib/store";
import { econ, econDefaults } from "../src/lib/gtm";
import { setLangRaw, dayLbl, D } from "../src/lib/i18n";

const opts: Opts = { h:14, conf:90, shift:0, vol:1, seed:7 };
const close = (x:number,y:number) => assert.ok(Math.abs(x-y) < 1e-7, x+" ≠ "+y);

test("KPI, 24h window and yesterday baseline agree with the charts", ()=>{
  const a=overview(), daily=hist().pay;
  assert.equal(daily.at(-1),a.n);
  close(a.dN,100*(a.n/daily.at(-2)!-1));
  close(a.dUsd,100*(a.week.at(-1)!/a.week.at(-2)!-1));
  close(a.mixCny,100*a.nCny/(a.nCny+a.nUsd));
});
test("cumulative odds count each path only once",()=>{
  const paths=[[2,3,2],[0,1,3],[0,0,0],[0,3,0]];
  const hit=(v:number)=>v>=2;
  const curve=pCurve(paths,hit);
  assert.deepEqual(curve,[25,50,75]);
  curve.forEach((p,i)=>close(p,100*pAny(paths,hit,i+1)));
  assert.deepEqual(pCurve([],hit),[]);
});
test("rolling predictions cannot use their target",()=>{
  const inputs=Array(29).fill(42);
  const check=validateWeek([...inputs,49],7);
  assert.equal(check.n,7);
  close(check.mae,1);
  close(check.reference,1);
});
test("forecast horizon, date labels, ordered bands and first-week narrative",()=>{
  for(const [h,conf,lang] of [[7,80,"pt"],[14,90,"en"],[30,95,"zh"]] as const){
    setLangRaw(lang);
    const f=runForecast({...opts,h,conf});
    assert.equal(f.fut[0],dayLbl(Date.now()+D));
    assert.equal(f.fut.length,h);
    assert.ok(f.fx.ES>=f.fx.VaR && f.fx.VaR>=0);
    for(const s of f.series){
      assert.ok(s.lo<=s.end && s.end<=s.hi);
      const total=(a:number[])=>a.reduce((sum,n)=>sum+n,0);
      close(s.chg,100*(total(s.fan.q[50].slice(0,7))/total(s.hist.slice(-7))-1));
      if(s.curve) assert.ok(s.curve.every((x,i,a)=>x>=0 && x<=100 && (!i||x>=a[i-1])));
    }
    assert.ok(f.events.every(e=>e.p>=0 && e.p<=1));
  }
});
test("volume shock changes payments and liquidity, not FX paths or stored data",()=>{
  const before=JSON.stringify(app.S);
  const base=runForecast(opts), shock=runForecast({...opts,shift:25});
  close(base.liq.hrs,cnProjection().hrs);
  close(shock.growth.next7[50],base.growth.next7[50]*1.25);
  close(shock.liq.hrs,base.liq.hrs/1.25);
  assert.deepEqual(shock.fx.paths,base.fx.paths);
  assert.equal(before,JSON.stringify(app.S));
});
test("GTM net result reconciles and loss-making unit economics cannot break even",()=>{
  const e=econDefaults(), r=econ(e);
  close(r.gross-r.bank-r.payout-r.fixedY,r.net);
  close(econ({...e,vol:r.beVol}).net,0);
  assert.equal(econ({...e,spread:0.2,nx:10,ticket:5,cost:40}).beVol,Infinity);
});
test("valid routes resolve, malformed console links are rejected",()=>{
  assert.equal(parseHash("#console-fx")?.mod,"fx");
  assert.equal(parseHash("#console-all")?.mod,"all");
  assert.equal(parseHash("#console-unknown"),null);
});
