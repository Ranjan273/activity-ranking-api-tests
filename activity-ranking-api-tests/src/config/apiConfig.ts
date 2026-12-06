export interface ApiConfig { baseUrl: string; useMockOpenMeteo: boolean; mockUrl: string; timeoutMs: number; }
export function loadConfig(): ApiConfig {
  return {
    baseUrl: process.env.BASE_URL || 'http://localhost:3000',
    useMockOpenMeteo: (process.env.USE_MOCK_OPEN_METEO ?? 'true') === 'true',
    mockUrl: process.env.MOCK_OPEN_METEO_URL || 'http://localhost:4001',
    timeoutMs: Number(process.env.API_TIMEOUT_MS || 10000),
  };
}
