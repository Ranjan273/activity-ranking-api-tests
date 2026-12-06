# Activity Ranking API — City-Based Weather Forecast Integration

Spec-first BDD suite. No implementation exists yet. **Tests are expected to be RED** against the absent API. A meaningful red state that pins down intended behaviour is the goal.

## Feature Ticket Summary
As a user, I want to enter a city/town name and receive a ranked list of activities (Skiing, Surfing, Outdoor Sightseeing, Indoor Sightseeing) for the next 7 days, based on weather conditions.

- API accepts city/town name. Partial name returns list of possible matches.
- Fetches 7-day weather data using Open-Meteo.
- Ranks each day for each activity based on weather suitability.
- Response per day per activity: Date, Activity name, Suitability measure, Reasoning e.g. "High snowfall expected", "Clear skies and 22°C".

API is tested, not UI, but front-end user experience is considered (clear errors, disambiguation, stable ordering).

## API Contract Tested Against (Assumed — documented, not yet implemented)

### 1. Search / Disambiguation
`GET /api/v1/cities?query={partial}`
- 200: `{ "matches": [{ "city": "Hyderabad", "region": "Telangana", "country": "IN", "latitude": 17.385, "longitude": 78.4867, "score": 0.98 }] }`
- Empty query / <2 chars => 400 `{ "error": "VALIDATION_ERROR", "message": "query must be at least 2 characters" }`
- No match => 200 with `matches: []`

### 2. Rankings
`GET /api/v1/rankings?city={city}` OR `?latitude=&longitude=&city=`
- 200:
```json
{
  "city": "Chamonix",
  "resolvedCity": "Chamonix, FR",
  "latitude": 45.9237, "longitude": 6.8694,
  "forecastDays": 7,
  "days": [
    {
      "date": "2026-12-10",
      "activities": [
        { "activity": "Skiing", "suitability": 92, "label": "Excellent", "reasoning": "High snowfall expected, -4°C" },
        { "activity": "Surfing", "suitability": 12, "label": "Poor", "reasoning": "No swell, -4°C" },
        { "activity": "Outdoor Sightseeing", "suitability": 68, "label": "Good", "reasoning": "Clear skies and 2°C" },
        { "activity": "Indoor Sightseeing", "suitability": 45, "label": "Fair", "reasoning": "Cold but dry" }
      ]
    }
  ]
}
```
Rules pinned by tests:
- Exactly 7 days, dates consecutive, starting today/tomorrow per contract (see feature: no past dates, no gaps).
- Exactly 4 activities per day, same set each day.
- `suitability` integer 0-100. `label` in Excellent|Good|Fair|Poor. `reasoning` non-empty, mentions a weather driver.
- Activities sorted descending by suitability per day.
- Unknown city => 404 `{ "error": "CITY_NOT_FOUND" }`. Missing city => 400. Open-Meteo failure => 502 `{ "error": "WEATHER_PROVIDER_UNAVAILABLE" }`.

### Suitability Heuristics (documented assumptions, tested via mock)
- Skiing: high when snowfall>5mm and temp -10..0°C, penalised by rain/wind>50km/h.
- Surfing: high when temp 18-28°C, wind 15-35km/h, no storm, penalised by cold/rain.
- Outdoor Sightseeing: high when 15-25°C, precipitation<1mm, wind<30km/h, clear.
- Indoor Sightseeing: inverse — rises when outdoor is Poor (rain, extreme cold/heat), never 0.
These are NOT asserted as exact formulas against real weather (flaky). They are asserted as directional ranking invariants via mocked Open-Meteo fixtures (see features/ranking-rules.feature).

## How Open-Meteo Dependency Is Handled
1. **Default in CI: Mocked.** `USE_MOCK_OPEN_METEO=true` starts a local stub (`src/mock/openMeteoMockServer.ts`) returning deterministic fixtures in `src/mock/fixtures/`. Tests are deterministic, fast, no API key, no rate limits.
2. **Real provider: opt-in.** `USE_MOCK_OPEN_METEO=false` hits real Open-Meteo geocoding + forecast. Only `@live` tag uses it, excluded from CI by default.
3. **Failure injection:** Mock can return 500 / timeout / malformed JSON via `?scenario=` to test 502 handling and retries. No real outage needed.
4. **Contract check:** Pact-style schema assertions on every response, not exact weather values.

## Project Structure
```
features/                 Gherkin (business language)
  city-search.feature
  rankings.feature
  ranking-rules.feature
  errors-and-edge-cases.feature
  contract.feature
src/
  support/world.ts        CustomWorld, shared state
  support/hooks.ts        Before/After, mock lifecycle
  steps/                  Step definitions
  api/rankingClient.ts    Playwright APIRequestContext wrapper (Playwright used as API client)
  api/openMeteoClient.ts  Real vs mock switch
  mock/openMeteoMockServer.ts + fixtures/
.github/workflows/ci.yml  GitHub Actions
```

## Run
```bash
npm install
npx playwright install --with-deps chromium  # needed only for APIRequestContext
npm test
# Smoke only
npm run test:smoke
# Against a real local API
BASE_URL=http://localhost:3000 USE_MOCK_OPEN_METEO=false npm test
```

## Omissions / Trade-offs
- No UI tests — ticket is API-only. Front-end concerns are covered via API error messages, disambiguation and ordering.
- No exact suitability formula — spec gives no formula, so tests assert ordering/invariants, not exact scores, to avoid brittle tests.
- No auth — ticket mentions none. If auth is added, add 401/403 feature.
- No pagination — 7 days fixed.
- No performance/SLO assertions beyond timeout (10s) and response-time logging — would need agreed SLO.
- Timezone: dates are local to city. Tests assert ISO date format and consecutiveness, not timezone conversion.

## Mock Server — How To Run

The tests do **not** call the real API. They call a local mock API on `http://localhost:3000`.

If the mock is not running, every test fails with:

connect ECONNREFUSED 127.0.0.1:3000
1. Start the mock server (Terminal 1 — keep it open)

```powershell
npm run mock
Mock API listening on http://localhost:3000
Do not close this terminal. If you close it, the mock stops and tests will fail with ECONNREFUSED.  

2. Verify the mock is up (Terminal 2)
powershell
Invoke-WebRequest http://localhost:3000/api/v1/cities?query=Hyderabad
You should get JSON back with matches. If you get an error here, do not run npm test yet — fix the mock first.

3. Run the tests (Terminal 2)
powershell
npm test
After changing the mock
The mock does not auto-reload. After any change to src/mock/server.ts:
# Terminal 1 - press Ctrl+C to stop, then:
npm run mock

# Terminal 2
npm test

If you only re-run npm test without restarting the mock, your old mock code is still running.

What the mock provides
Endpoint
Used for
GET /api/v1/cities?query={name}

City search, ambiguous names, validation errors
GET /api/v1/rankings?city={name}

Rankings, 7 days, 4 activities per day
GET /api/v1/rankings?city={name}&mockScenario={scenario}

Mocked weather scenarios
GET /api/v1/unknown

Unknown route returns 404 JSON
Mock scenarios: snowy-alpine, clear-warm, stormy, hot-dry, provider-500, provider-timeout

Common mock problems
Problem
Fix
ECONNREFUSED 127.0.0.1:3000

Mock not started. Run npm run mock in Terminal 1 and leave it open.

npm run mock exits immediately

Check package.json — "mock" must point to src/mock/server.ts, not openMeteoMock.ts.

Tests still fail after fixing server.ts

You forgot to restart the mock. Press Ctrl+C in Terminal 1, run npm run mock again.

Port 3000 already in use
Another mock is already running. Close the old Terminal 1, or stop it with Ctrl+C.