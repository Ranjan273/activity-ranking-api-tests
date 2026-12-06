import { APIRequestContext } from 'playwright';
import { CustomWorld, LastResponse } from '../support/world';

async function timed<T>(fn: () => Promise<T>): Promise<{ result: T; ms: number }> {
  const s = Date.now(); const result = await fn(); return { result, ms: Date.now() - s };
}
function toLast(res: any, body: any, ms: number, url: string): LastResponse {
  return { status: res.status(), body, headers: res.headers(), durationMs: ms, url };
}
export async function searchCities(world: CustomWorld, query: string) {
  const { result: res, ms } = await timed(() => world.api.get(`/api/v1/cities?query=${encodeURIComponent(query)}`));
  const body = await res.json().catch(() => null);
  world.lastResponse = toLast(res, body, ms, res.url());
  return world.lastResponse;
}
export async function getRankings(world: CustomWorld, params: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  const { result: res, ms } = await timed(() => world.api.get(`/api/v1/rankings?${qs}`));
  const body = await res.json().catch(() => null);
  world.lastResponse = toLast(res, body, ms, res.url());
  return world.lastResponse;
}
export async function getUnknownRoute(world: CustomWorld, path: string) {
  const { result: res, ms } = await timed(() => world.api.get(path));
  const body = await res.json().catch(() => null);
  world.lastResponse = toLast(res, body, ms, res.url());
  return world.lastResponse;
}
