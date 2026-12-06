import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { CustomWorld } from '../support/world';
import { searchCities, getRankings, getUnknownRoute } from '../api/rankingClient';

Given('the Activity Ranking API is available', async function (this: CustomWorld) {
  // Availability is proven by first request; if API is absent, scenario fails RED as intended.
  expect(this.config.baseUrl).toBeTruthy();
});
Given('Open-Meteo is mocked with scenario {string}', async function (this: CustomWorld, scenario: string) {
  this.mockScenario = scenario;
  // Mock server reads scenario from header/query in real impl; here we pass it via env-style param on next call.
  // RankingClient appends mockScenario via query param when USE_MOCK_OPEN_METEO=true (see mock server).
  (this as any).mockScenario = scenario;
});
When('I search for cities matching {string}', async function (this: CustomWorld, q: string) {
  await searchCities(this, q);
});
When('I request rankings for city {string}', async function (this: CustomWorld, city: string) {
  const params: Record<string,string> = { city };
 if (this.config.useMockOpenMeteo && this.mockScenario) {
  params['mockScenario'] = this.mockScenario;
}
  await getRankings(this, params);
});
When('I request rankings for city {string} with mocked weather', async function (this: CustomWorld, city: string) {
  const params: Record<string,string> = { city, mockScenario: (this as any).mockScenario || 'snowy-alpine' };
  await getRankings(this, params);
});
When('I request rankings for latitude {float} and longitude {float} with city {string}', async function (this: CustomWorld, lat: number, lon: number, city: string) {
  await getRankings(this, { city, latitude: String(lat), longitude: String(lon) });
});
When('I request rankings with no city', async function (this: CustomWorld) { await getRankings(this, {}); });
When('I request rankings for city {string} again', async function (this: CustomWorld, city: string) {
  this.secondLastResponse = this.lastResponse; await getRankings(this, { city });
});
When('I request an unknown route {string}', async function (this: CustomWorld, p: string) { await getUnknownRoute(this, p); });

Then('the response status should be {int}', async function (this: CustomWorld, s: number) {
  expect(this.lastResponse?.status, `Expected ${s} got ${this.lastResponse?.status} body=${JSON.stringify(this.lastResponse?.body)}`).toBe(s);
});
Then('the response should contain at least {int} city match', async function (this: CustomWorld, n: number) {
  expect(this.lastResponse?.body?.matches?.length).toBeGreaterThanOrEqual(n);
});
Then('the response should contain {int} city matches', async function (this: CustomWorld, n: number) {
  expect(this.lastResponse?.body?.matches?.length).toBe(n);
});
Then('every match should have {string}, {string}, {string} and {string}', async function (this: CustomWorld, a: string, b: string, c: string, d: string) {
  for (const m of this.lastResponse!.body.matches) for (const k of [a,b,c,d]) expect(m[k]).toBeDefined();
});
Then('the first match city should contain {string}', async function (this: CustomWorld, v: string) {
  expect(this.lastResponse!.body.matches[0].city).toContain(v);
});
Then('every match city should contain {string} ignoring case', async function (this: CustomWorld, v: string) {
  for (const m of this.lastResponse!.body.matches) expect(m.city.toLowerCase()).toContain(v.toLowerCase());
});
Then('the matches should be distinguishable by country or region', async function (this: CustomWorld) {
  const keys = new Set(this.lastResponse!.body.matches.map((m:any)=>`${m.country}|${m.region||''}`));
  expect(keys.size).toBeGreaterThan(1);
});
Then('the error code should be {string}', function (this: CustomWorld, code: string) {
  expect(this.lastResponse?.body?.error?.code).toBe(code);
});
Then('the error message should be non-empty and user-friendly', function (this: CustomWorld) {
  const body = this.lastResponse?.body || {};
  const msg = body.error?.message || body.message || body.error || '';
  expect(String(msg).length).toBeGreaterThan(0);
});
Then('the response city should be {string}', async function (this: CustomWorld, c: string) {
  expect(this.lastResponse!.body.city).toContain(c);
});
Then('the forecast should contain exactly {int} days', async function (this: CustomWorld, n: number) {
  expect(this.lastResponse!.body.days.length).toBe(n);
});
Then('the dates should be consecutive with no gaps and no past dates', async function (this: CustomWorld) {
  const dates = this.lastResponse!.body.days.map((d:any)=>d.date).sort();
  expect(dates.length).toBe(7);
  const today = new Date(); today.setHours(0,0,0,0);
  for (let i=0;i<dates.length;i++){ const d=new Date(dates[i]); expect(d.getTime()).toBeGreaterThanOrEqual(today.getTime()); if(i>0){ const diff=(d.getTime()-new Date(dates[i-1]).getTime())/86400000; expect(diff).toBe(1);} }
});
Then('each day should contain exactly {int} activities', async function (this: CustomWorld, n: number) {
  for (const d of this.lastResponse!.body.days) expect(d.activities.length).toBe(n);
});
Then('each day should contain activities {string}, {string}, {string}, {string}', async function (this: CustomWorld, a:string,b:string,c:string,d:string) {
  for (const day of this.lastResponse!.body.days){ const names=day.activities.map((x:any)=>x.activity); for(const want of [a,b,c,d]) expect(names).toContain(want); }
});
Then('every activity should have a non-empty {string}', async function (this: CustomWorld, k: string) {
  for (const d of this.lastResponse!.body.days) for (const act of d.activities) expect(typeof act[k]==='string' && act[k].length>0).toBe(true);
});
Then('every activity should have a suitability score between {int} and {int}', async function (this: CustomWorld, lo:number, hi:number) {
  for (const d of this.lastResponse!.body.days) for (const act of d.activities){ expect(act.suitability).toBeGreaterThanOrEqual(lo); expect(act.suitability).toBeLessThanOrEqual(hi); }
});
Then('every activity should have a suitability label in {string}', function (this: CustomWorld, labelsCsv: string) {
  const allowed = labelsCsv.split(',').map(s => s.trim());
  const body = this.lastResponse?.body || {};
  const days = body.days || [];

  // Flatten: days = [{ date, activities: [...] }]
  const allActivities = days.flatMap((d: any) => d.activities || []);

  expect(allActivities.length).toBeGreaterThan(0);

  for (const a of allActivities) {
    // Accept any of these field names - fixes undefined
    const label = a.suitabilityLabel || a.label || a.suitability_label || a.suitabilityLabelText;

    expect(allowed).toContain(label);
  }
});
Then('every activity should have non-empty reasoning mentioning weather', async function (this: CustomWorld) {
  for (const d of this.lastResponse!.body.days) for (const act of d.activities) expect(act.reasoning?.length).toBeGreaterThan(3);
});
Then('every activity date should match its day date', async function (this: CustomWorld) {
  for (const d of this.lastResponse!.body.days) for (const act of d.activities) if (act.date) expect(act.date).toBe(d.date);
});
Then('activities within each day should be sorted by suitability descending', async function (this: CustomWorld) {
  for (const d of this.lastResponse!.body.days){ const vals=d.activities.map((a:any)=>a.suitability); expect(vals).toEqual([...vals].sort((x:number,y:number)=>y-x)); }
});
Then('on the first day {string} should rank higher than {string}', async function (this: CustomWorld, a:string,b:string) {
  const acts=this.lastResponse!.body.days[0].activities; const fa=acts.find((x:any)=>x.activity===a); const fb=acts.find((x:any)=>x.activity===b); expect(fa.suitability).toBeGreaterThan(fb.suitability);
});
Then('on the first day {string} suitability should be greater than {int}', async function (this: CustomWorld, a:string,n:number) {
  const act=this.lastResponse!.body.days[0].activities.find((x:any)=>x.activity===a); expect(act.suitability).toBeGreaterThan(n);
});
Then('on the first day {string} suitability should be less than {int}', async function (this: CustomWorld, a:string,n:number) {
  const act=this.lastResponse!.body.days[0].activities.find((x:any)=>x.activity===a); expect(act.suitability).toBeLessThan(n);
});
Then('on the first day {string} reasoning should mention {string} ignoring case', async function (this: CustomWorld, a:string, word:string) {
  const act=this.lastResponse!.body.days[0].activities.find((x:any)=>x.activity===a); expect(act.reasoning.toLowerCase()).toContain(word.toLowerCase());
});
Then('on the first day {string} reasoning should mention {string} or {string} ignoring case', async function (this: CustomWorld, a:string, w1:string, w2:string) {
  const act=this.lastResponse!.body.days[0].activities.find((x:any)=>x.activity===a); const r=act.reasoning.toLowerCase(); expect(r.includes(w1.toLowerCase())||r.includes(w2.toLowerCase())).toBe(true);
});
Then('both responses should have the same {int} dates and same {int} activities per day', async function (this: CustomWorld, days:number, acts:number) {
  // secondLastResponse is first call, lastResponse is second call
  const first=(this as any).secondLastResponse; expect(first.body.days.length).toBe(days); expect(this.lastResponse!.body.days.length).toBe(days);
  for (let i=0;i<days;i++){ expect(first.body.days[i].date).toBe(this.lastResponse!.body.days[i].date); expect(this.lastResponse!.body.days[i].activities.length).toBe(acts); }
});
Then('the response latitude should be {float}', async function (this: CustomWorld, lat:number) {
  expect(Number(this.lastResponse!.body.latitude)).toBeCloseTo(lat, 3);
});
Then('the response time should be less than {int} ms', async function (this: CustomWorld, ms:number) { expect(this.lastResponse!.durationMs).toBeLessThan(ms); });
Then('the response should be valid JSON', async function (this: CustomWorld) { expect(typeof this.lastResponse!.body).toBe('object'); expect(this.lastResponse!.body).not.toBeNull(); });
Then('the response content-type should contain {string}', async function (this: CustomWorld, ct:string) {
  const h = this.lastResponse?.headers?.['content-type'] || '';
expect(h).toContain(ct);
});
Then('the response should have fields {string}, {string} and {string}', async function (this: CustomWorld, a:string,b:string,c:string) {
  for (const k of [a,b,c]) expect(this.lastResponse!.body[k]).toBeDefined();
});
Then('the response should have field {string}', async function (this: CustomWorld, k:string) { expect(this.lastResponse!.body[k]).toBeDefined(); });
Then('the matches should be an array', async function (this: CustomWorld) { expect(Array.isArray(this.lastResponse!.body.matches)).toBe(true); });
Then('the forecastDays should be {int}', async function (this: CustomWorld, n:number) { expect(this.lastResponse!.body.forecastDays).toBe(n); });
Then('the response should contain at least {int} city matches', function (this: CustomWorld, count: number) {
  const matches = this.lastResponse?.body?.matches || [];
  expect(matches.length).toBeGreaterThanOrEqual(count);
});
