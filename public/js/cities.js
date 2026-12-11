// Birthplaces offered in the chart form: name, country, IANA time zone, longitude (east +).
// Longitude only matters for the optional true-solar-time setting, so one decimal is plenty.
export const CITIES = [
  ['Taipei', 'Taiwan', 'Asia/Taipei', 121.6], ['Kaohsiung', 'Taiwan', 'Asia/Taipei', 120.3], ['Taichung', 'Taiwan', 'Asia/Taipei', 120.7],
  ['Tainan', 'Taiwan', 'Asia/Taipei', 120.2], ['Hsinchu', 'Taiwan', 'Asia/Taipei', 121.0], ['Hualien', 'Taiwan', 'Asia/Taipei', 121.6],
  ['Hong Kong', 'Hong Kong', 'Asia/Hong_Kong', 114.2], ['Macau', 'Macau', 'Asia/Macau', 113.5],
  ['Beijing', 'China', 'Asia/Shanghai', 116.4], ['Shanghai', 'China', 'Asia/Shanghai', 121.5], ['Guangzhou', 'China', 'Asia/Shanghai', 113.3],
  ['Shenzhen', 'China', 'Asia/Shanghai', 114.1], ['Chengdu', 'China', 'Asia/Shanghai', 104.1], ['Chongqing', 'China', 'Asia/Shanghai', 106.5],
  ['Wuhan', 'China', 'Asia/Shanghai', 114.3], ['Xi’an', 'China', 'Asia/Shanghai', 108.9], ['Hangzhou', 'China', 'Asia/Shanghai', 120.2],
  ['Nanjing', 'China', 'Asia/Shanghai', 118.8], ['Tianjin', 'China', 'Asia/Shanghai', 117.2], ['Shenyang', 'China', 'Asia/Shanghai', 123.4],
  ['Harbin', 'China', 'Asia/Shanghai', 126.6], ['Kunming', 'China', 'Asia/Shanghai', 102.7], ['Xiamen', 'China', 'Asia/Shanghai', 118.1],
  ['Fuzhou', 'China', 'Asia/Shanghai', 119.3], ['Qingdao', 'China', 'Asia/Shanghai', 120.4], ['Changsha', 'China', 'Asia/Shanghai', 112.9],
  ['Zhengzhou', 'China', 'Asia/Shanghai', 113.6], ['Lhasa', 'China', 'Asia/Shanghai', 91.1], ['Urumqi', 'China', 'Asia/Shanghai', 87.6],
  ['Singapore', 'Singapore', 'Asia/Singapore', 103.8], ['Kuala Lumpur', 'Malaysia', 'Asia/Kuala_Lumpur', 101.7], ['Penang', 'Malaysia', 'Asia/Kuala_Lumpur', 100.3],
  ['Bangkok', 'Thailand', 'Asia/Bangkok', 100.5], ['Jakarta', 'Indonesia', 'Asia/Jakarta', 106.8], ['Manila', 'Philippines', 'Asia/Manila', 121.0],
  ['Ho Chi Minh City', 'Vietnam', 'Asia/Ho_Chi_Minh', 106.7], ['Hanoi', 'Vietnam', 'Asia/Bangkok', 105.8],
  ['Tokyo', 'Japan', 'Asia/Tokyo', 139.7], ['Osaka', 'Japan', 'Asia/Tokyo', 135.5], ['Seoul', 'South Korea', 'Asia/Seoul', 127.0], ['Busan', 'South Korea', 'Asia/Seoul', 129.1],
  ['Mumbai', 'India', 'Asia/Kolkata', 72.9], ['Delhi', 'India', 'Asia/Kolkata', 77.2], ['Bangalore', 'India', 'Asia/Kolkata', 77.6],
  ['Dubai', 'United Arab Emirates', 'Asia/Dubai', 55.3], ['Istanbul', 'Turkey', 'Europe/Istanbul', 29.0], ['Tel Aviv', 'Israel', 'Asia/Jerusalem', 34.8],
  ['Sydney', 'Australia', 'Australia/Sydney', 151.2], ['Melbourne', 'Australia', 'Australia/Melbourne', 145.0], ['Brisbane', 'Australia', 'Australia/Brisbane', 153.0],
  ['Perth', 'Australia', 'Australia/Perth', 115.9], ['Adelaide', 'Australia', 'Australia/Adelaide', 138.6], ['Auckland', 'New Zealand', 'Pacific/Auckland', 174.8],
  ['London', 'United Kingdom', 'Europe/London', -0.1], ['Manchester', 'United Kingdom', 'Europe/London', -2.2], ['Edinburgh', 'United Kingdom', 'Europe/London', -3.2],
  ['Dublin', 'Ireland', 'Europe/Dublin', -6.3], ['Paris', 'France', 'Europe/Paris', 2.4], ['Lyon', 'France', 'Europe/Paris', 4.8], ['Marseille', 'France', 'Europe/Paris', 5.4],
  ['Toulouse', 'France', 'Europe/Paris', 1.4], ['Bordeaux', 'France', 'Europe/Paris', -0.6], ['Lille', 'France', 'Europe/Paris', 3.1], ['Nice', 'France', 'Europe/Paris', 7.3],
  ['Brussels', 'Belgium', 'Europe/Brussels', 4.4], ['Amsterdam', 'Netherlands', 'Europe/Amsterdam', 4.9], ['Geneva', 'Switzerland', 'Europe/Zurich', 6.1],
  ['Zurich', 'Switzerland', 'Europe/Zurich', 8.5], ['Luxembourg', 'Luxembourg', 'Europe/Luxembourg', 6.1], ['Berlin', 'Germany', 'Europe/Berlin', 13.4],
  ['Munich', 'Germany', 'Europe/Berlin', 11.6], ['Hamburg', 'Germany', 'Europe/Berlin', 10.0], ['Frankfurt', 'Germany', 'Europe/Berlin', 8.7],
  ['Vienna', 'Austria', 'Europe/Vienna', 16.4], ['Madrid', 'Spain', 'Europe/Madrid', -3.7], ['Barcelona', 'Spain', 'Europe/Madrid', 2.2],
  ['Lisbon', 'Portugal', 'Europe/Lisbon', -9.1], ['Rome', 'Italy', 'Europe/Rome', 12.5], ['Milan', 'Italy', 'Europe/Rome', 9.2],
  ['Copenhagen', 'Denmark', 'Europe/Copenhagen', 12.6], ['Stockholm', 'Sweden', 'Europe/Stockholm', 18.1], ['Oslo', 'Norway', 'Europe/Oslo', 10.8],
  ['Helsinki', 'Finland', 'Europe/Helsinki', 24.9], ['Warsaw', 'Poland', 'Europe/Warsaw', 21.0], ['Prague', 'Czechia', 'Europe/Prague', 14.4],
  ['Budapest', 'Hungary', 'Europe/Budapest', 19.0], ['Athens', 'Greece', 'Europe/Athens', 23.7], ['Moscow', 'Russia', 'Europe/Moscow', 37.6],
  ['Casablanca', 'Morocco', 'Africa/Casablanca', -7.6], ['Cairo', 'Egypt', 'Africa/Cairo', 31.2], ['Lagos', 'Nigeria', 'Africa/Lagos', 3.4],
  ['Nairobi', 'Kenya', 'Africa/Nairobi', 36.8], ['Johannesburg', 'South Africa', 'Africa/Johannesburg', 28.0], ['Cape Town', 'South Africa', 'Africa/Johannesburg', 18.4],
  ['New York', 'United States', 'America/New_York', -74.0], ['Boston', 'United States', 'America/New_York', -71.1], ['Washington, D.C.', 'United States', 'America/New_York', -77.0],
  ['Philadelphia', 'United States', 'America/New_York', -75.2], ['Miami', 'United States', 'America/New_York', -80.2], ['Atlanta', 'United States', 'America/New_York', -84.4],
  ['Chicago', 'United States', 'America/Chicago', -87.6], ['Houston', 'United States', 'America/Chicago', -95.4], ['Dallas', 'United States', 'America/Chicago', -96.8],
  ['Denver', 'United States', 'America/Denver', -105.0], ['Phoenix', 'United States', 'America/Phoenix', -112.1], ['Los Angeles', 'United States', 'America/Los_Angeles', -118.2],
  ['San Francisco', 'United States', 'America/Los_Angeles', -122.4], ['San Jose', 'United States', 'America/Los_Angeles', -121.9], ['Seattle', 'United States', 'America/Los_Angeles', -122.3],
  ['Honolulu', 'United States', 'Pacific/Honolulu', -157.9], ['Toronto', 'Canada', 'America/Toronto', -79.4], ['Montreal', 'Canada', 'America/Toronto', -73.6],
  ['Vancouver', 'Canada', 'America/Vancouver', -123.1], ['Calgary', 'Canada', 'America/Edmonton', -114.1], ['Mexico City', 'Mexico', 'America/Mexico_City', -99.1],
  ['São Paulo', 'Brazil', 'America/Sao_Paulo', -46.6], ['Rio de Janeiro', 'Brazil', 'America/Sao_Paulo', -43.2], ['Buenos Aires', 'Argentina', 'America/Argentina/Buenos_Aires', -58.4],
  ['Santiago', 'Chile', 'America/Santiago', -70.7], ['Lima', 'Peru', 'America/Lima', -77.0], ['Bogotá', 'Colombia', 'America/Bogota', -74.1],
].map(([name, country, timeZone, longitude]) => ({ name, country, timeZone, longitude, label: `${name}, ${country}` }));

export function findCity(label) {
  if (!label) return null;
  const q = label.trim().toLowerCase();
  return CITIES.find((c) => c.label.toLowerCase() === q) || CITIES.find((c) => c.name.toLowerCase() === q) || null;
}
