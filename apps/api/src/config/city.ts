export interface Neighbourhood {
  name: string;
  lat: number;
  lng: number;
}

export interface CityConfig {
  id: string;
  name: string;
  centre: { lat: number; lng: number };
  neighbourhoods: Neighbourhood[];
}

export const CITIES: Record<string, CityConfig> = {
  'delhi-ncr': {
    id: 'delhi-ncr',
    name: 'Delhi NCR',
    centre: { lat: 28.6139, lng: 77.2090 },
    neighbourhoods: [
      { name: 'Hauz Khas', lat: 28.5494, lng: 77.2001 },
      { name: 'Connaught Place', lat: 28.6315, lng: 77.2167 },
      { name: 'Saket', lat: 28.5245, lng: 77.2066 },
      { name: 'Greater Kailash', lat: 28.5482, lng: 77.2421 },
      { name: 'Vasant Kunj', lat: 28.5293, lng: 77.1538 },
      { name: 'Dwarka', lat: 28.5921, lng: 77.0460 },
      { name: 'Rohini', lat: 28.7325, lng: 77.1199 },
      { name: 'Noida Sec 18', lat: 28.5708, lng: 77.3261 },
      { name: 'Indirapuram', lat: 28.6415, lng: 77.3714 },
      { name: 'Gurugram CyberHub', lat: 28.4950, lng: 77.0895 },
    ],
  },
  bengaluru: {
    id: 'bengaluru',
    name: 'Bengaluru',
    centre: { lat: 12.9716, lng: 77.5946 },
    neighbourhoods: [
      { name: 'Indiranagar', lat: 12.9784, lng: 77.6408 },
      { name: 'Koramangala', lat: 12.9352, lng: 77.6245 },
      { name: 'HSR Layout', lat: 12.9121, lng: 77.6446 },
      { name: 'Whitefield', lat: 12.9698, lng: 77.7500 },
      { name: 'Jayanagar', lat: 12.9308, lng: 77.5838 },
      { name: 'Malleshwaram', lat: 13.0031, lng: 77.5643 },
      { name: 'Bellandur', lat: 12.9279, lng: 77.6762 },
      { name: 'MG Road', lat: 12.9756, lng: 77.6066 },
      { name: 'Hebbal', lat: 13.0358, lng: 77.5970 },
      { name: 'JP Nagar', lat: 12.9063, lng: 77.5857 },
    ],
  },
  mumbai: {
    id: 'mumbai',
    name: 'Mumbai',
    centre: { lat: 19.0760, lng: 72.8777 },
    neighbourhoods: [
      { name: 'Bandra West', lat: 19.0596, lng: 72.8295 },
      { name: 'Andheri West', lat: 19.1364, lng: 72.8296 },
      { name: 'Powai', lat: 19.1176, lng: 72.9060 },
      { name: 'Lower Parel', lat: 18.9977, lng: 72.8286 },
      { name: 'Dadar', lat: 19.0178, lng: 72.8478 },
      { name: 'Juhu', lat: 19.1075, lng: 72.8263 },
      { name: 'Malad', lat: 19.1874, lng: 72.8484 },
      { name: 'Colaba', lat: 18.9067, lng: 72.8147 },
      { name: 'Chembur', lat: 19.0522, lng: 72.9005 },
      { name: 'Thane West', lat: 19.2183, lng: 72.9781 },
    ],
  },
};

export function getCityConfig(): CityConfig {
  const key = (process.env.DEMO_CITY || 'delhi-ncr').toLowerCase();
  return CITIES[key] || CITIES['delhi-ncr'];
}
