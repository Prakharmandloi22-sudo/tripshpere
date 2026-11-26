// Mock & Real Geocoding and Location Intelligence Service (Assessment 08)
class GeoService {
  static destinationCoordinates = {
    'paris': { lat: 48.8566, lon: 2.3522, country: 'France', bounds: [48.8155, 2.2241, 48.9021, 2.4699] },
    'tokyo': { lat: 35.6762, lon: 139.6503, country: 'Japan', bounds: [35.5000, 139.5000, 35.8000, 139.9000] },
    'new york': { lat: 40.7128, lon: -74.0060, country: 'United States', bounds: [40.4773, -74.2590, 40.9175, -73.7002] },
    'london': { lat: 51.5074, lon: -0.1278, country: 'United Kingdom', bounds: [51.2867, -0.5103, 51.6918, 0.3340] },
    'rome': { lat: 41.9028, lon: 12.4964, country: 'Italy', bounds: [41.7700, 12.3500, 42.0200, 12.6200] }
  };

  static async geocode(query) {
    if (!query) return null;
    const clean = query.trim().toLowerCase();
    for (const [city, data] of Object.entries(this.destinationCoordinates)) {
      if (clean.includes(city) || city.includes(clean)) {
        return {
          formattedAddress: `${city.charAt(0).toUpperCase() + city.slice(1)}, ${data.country}`,
          latitude: data.lat,
          longitude: data.lon,
          country: data.country
        };
      }
    }

    // Default fallback coordinate
    return {
      formattedAddress: query,
      latitude: 48.8566,
      longitude: 2.3522,
      country: 'Global'
    };
  }
}

module.exports = GeoService;
