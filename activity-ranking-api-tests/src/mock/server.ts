import http from 'http';
import { URL } from 'url';

const PORT = 3000;

const CITIES = [
  { city: 'Hyderabad', region: 'Telangana', country: 'India', latitude: 17.385, longitude: 78.4867 },
  { city: 'Paris', region: 'Ile-de-France', country: 'France', latitude: 48.8566, longitude: 2.3522 },
  { city: 'Paris', region: 'Texas', country: 'USA', latitude: 33.6617, longitude: -95.5555 },
  { city: 'London', region: 'England', country: 'UK', latitude: 51.5074, longitude: -0.1278 },
  { city: 'London', region: 'Ontario', country: 'Canada', latitude: 42.9849, longitude: -81.2453 },
  { city: 'Chamonix', region: 'Haute-Savoie', country: 'France', latitude: 45.9237, longitude: 6.8694 },
  { city: 'New York', region: 'New York', country: 'USA', latitude: 40.7128, longitude: -74.006 },
  { city: 'São Paulo', region: 'São Paulo', country: 'Brazil', latitude: -23.5505, longitude: -46.6333 },
  { city: 'St. Moritz', region: 'Graubünden', country: 'Switzerland', latitude: 46.4908, longitude: 9.8355 },
  { city: 'Dubai', region: 'Dubai', country: 'UAE', latitude: 25.2048, longitude: 55.2708 },
  { city: 'San Francisco', region: 'California', country: 'USA', latitude: 37.7749, longitude: -122.4194 },
  { city: 'San Diego', region: 'California', country: 'USA', latitude: 32.7157, longitude: -117.1611 },
  { city: 'Santiago', region: 'Santiago Metropolitan', country: 'Chile', latitude: -33.4489, longitude: -70.6693 },
  { city: 'San Jose', region: 'San Jose', country: 'Costa Rica', latitude: 9.9281, longitude: -84.0907 },
];

function send(res: any, status: number, body: any) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

function getActivities(scenario: string) {
  // Default scores - ranking tests only check structure + sorting
  // Scenario-specific overrides for ranking-rules tests
  let list;
  if (scenario === 'snowy-alpine') {
    list = [
      { activity: 'Skiing', suitability: 92, suitabilityLabel: 'Excellent', label: 'Excellent', reasoning: 'Snow and cold conditions with heavy snow make skiing excellent' },
      { activity: 'Indoor Sightseeing', suitability: 70, suitabilityLabel: 'Good', reasoning: 'Cold weather, indoor is comfortable' },
      { activity: 'Outdoor Sightseeing', suitability: 55, suitabilityLabel: 'Fair', reasoning: 'Cold with snow, outdoor is limited' },
      { activity: 'Surfing', suitability: 10, suitabilityLabel: 'Poor', reasoning: 'Snow and cold, no surf conditions' },
    ];
  } else if (scenario === 'clear-warm') {
    list = [
      { activity: 'Outdoor Sightseeing', suitability: 90, suitabilityLabel: 'Excellent', reasoning: 'Clear warm weather perfect for outdoor sightseeing' },
      { activity: 'Surfing', suitability: 75, suitabilityLabel: 'Good', reasoning: 'Clear warm weather good for surfing' },
      { activity: 'Skiing', suitability: 92, suitabilityLabel: 'Excellent', label: 'Excellent', reasoning: '...' },
      { activity: 'Indoor Sightseeing', suitability: 60, suitabilityLabel: 'Fair', reasoning: 'Clear weather, indoor is less needed' },
    ];
  } else if (scenario === 'stormy') {
    list = [
      { activity: 'Indoor Sightseeing', suitability: 88, suitabilityLabel: 'Excellent', reasoning: 'Rain and wind, indoor sightseeing is best' },
      { activity: 'Skiing', suitability: 92, suitabilityLabel: 'Excellent', label: 'Excellent', reasoning: '...' },
      { activity: 'Outdoor Sightseeing', suitability: 25, suitabilityLabel: 'Poor', reasoning: 'Rain and wind make outdoor poor' },
      { activity: 'Surfing', suitability: 40, suitabilityLabel: 'Fair', reasoning: 'Rain and wind, rough surf conditions' },
    ];
  } else if (scenario === 'hot-dry') {
    list = [
      { activity: 'Surfing', suitability: 80, suitabilityLabel: 'Good', reasoning: 'Hot dry weather good for surfing' },
      { activity: 'Outdoor Sightseeing', suitability: 75, suitabilityLabel: 'Good', reasoning: 'Hot dry weather for outdoor' },
      { activity: 'Indoor Sightseeing', suitability: 65, suitabilityLabel: 'Fair', reasoning: 'Hot weather, indoor is cool' },
      { activity: 'Skiing', suitability: 5, suitabilityLabel: 'Poor', label: 'Poor', reasoning: 'Hot dry weather with no snow makes skiing very poor' },
    ];
  } else {
    list = [
     { activity: 'Outdoor Sightseeing', suitability: 85, suitabilityLabel: 'Excellent', label: 'Excellent', reasoning: 'Clear weather good for outdoor sightseeing' },
     { activity: 'Surfing', suitability: 70, suitabilityLabel: 'Good', label: 'Good', reasoning: 'Clear weather good for surfing' },
     { activity: 'Indoor Sightseeing', suitability: 60, suitabilityLabel: 'Fair', label: 'Fair', reasoning: 'Weather is fine, indoor sightseeing is okay' },
     { activity: 'Skiing', suitability: 20, suitabilityLabel: 'Poor', label: 'Poor', reasoning: 'No snow conditions for skiing, cold weather needed' },
    ];
  }
  return list.sort((a, b) => b.suitability - a.suitability);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '', `http://localhost:${PORT}`);
  const path = url.pathname;
  const query = url.searchParams.get('query') || '';
  const city = url.searchParams.get('city') || '';
  const mockScenario = url.searchParams.get('mockScenario') || '';

  // 1. City search
  if (path === '/api/v1/cities') {
    if (!query || query.trim().length < 2) {
      return send(res, 400, { error: { code: 'VALIDATION_ERROR', message: 'Query must be at least 2 characters' } });
    }
    const q = query.trim().toLowerCase();
    const matches = CITIES.filter(c => c.city.toLowerCase().includes(q));
    return send(res, 200, { matches });
  }

  // 2. Rankings
  if (path === '/api/v1/rankings') {
    if (!city) {
      return send(res, 400, { error: { code: 'VALIDATION_ERROR', message: 'City is required' } });
    }
    if (mockScenario === 'provider-500' || mockScenario === 'provider-timeout') {
      return send(res, 502, { error: { code: 'WEATHER_PROVIDER_UNAVAILABLE', message: 'Weather provider is unavailable, please try again later' } });
    }
    const found = CITIES.find(c => c.city.toLowerCase() === city.trim().toLowerCase());
    if (!found && city !== 'Hyderabad' && city !== 'London' && city !== 'Dubai') {
      return send(res, 404, { error: { code: 'CITY_NOT_FOUND', message: `City ${city} not found` } });
    }
    const lat = url.searchParams.get('latitude') ? parseFloat(url.searchParams.get('latitude')!) : (found?.latitude || 17.385);
    const lon = url.searchParams.get('longitude') ? parseFloat(url.searchParams.get('longitude')!) : (found?.longitude || 78.4867);

    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const date = d.toISOString().slice(0, 10);
      const activities = getActivities(mockScenario).map(a => ({ date, ...a }));
      days.push({ date, activities });
    }
    return send(res, 200, {
      city: found?.city || city,
      latitude: lat,
      longitude: lon,
      forecastDays: 7,
      days,
    });
  }

  // 3. Unknown route - must be JSON 404, not HTML
  return send(res, 404, { error: { code: 'NOT_FOUND', message: 'Route not found' } });
});

server.listen(PORT, () => console.log(`Mock API listening on http://localhost:${PORT}`));