const BASE_URL =
  "https://data.explore.star.fr/api/explore/v2.1/catalog/datasets";

interface GeoPoint {
  lon: number;
  lat: number;
}

export interface StarStop {
  id: string;
  code: string;
  nom: string;
  nomcommune: string;
  coordonnees: GeoPoint | null;
}

export interface StarDeparture {
  nomcourtligne: string;
  destination: string;
  nomarret: string;
  depart: string;
  arrivee: string;
  precision: string;
  idarret: string;
}

interface StarApiResponse<T> {
  total_count: number;
  results: T[];
}

function getApiKey(): string {
  const key = process.env.STAR_API_KEY;
  if (!key) {
    throw new Error("STAR_API_KEY environment variable is not set");
  }
  return key;
}

function buildHeaders(): HeadersInit {
  return {
    Authorization: `Apikey ${getApiKey()}`,
  };
}

export async function searchStops(query: string): Promise<StarStop[]> {
  const params = new URLSearchParams({
    where: `nom LIKE "${query}" AND estversionactive="Oui"`,
    select: "id,code,nom,nomcommune,coordonnees",
    limit: "20",
  });

  const url = `${BASE_URL}/tco-bus-topologie-pointsarret-td/records?${params}`;
  const response = await fetch(url, { headers: buildHeaders() });

  if (!response.ok) {
    throw new Error(`STAR API error: ${response.status} ${response.statusText}`);
  }

  const data: StarApiResponse<StarStop> = await response.json();
  return data.results;
}

export async function getNextDepartures(
  stopName: string,
  line?: string
): Promise<StarDeparture[]> {
  let whereClause = `nomarret LIKE "${stopName}"`;
  if (line) {
    whereClause += ` AND nomcourtligne="${line}"`;
  }

  const params = new URLSearchParams({
    where: whereClause,
    select:
      "nomcourtligne,destination,nomarret,depart,arrivee,precision,idarret",
    order_by: "depart ASC",
    limit: "50",
  });

  const url = `${BASE_URL}/tco-bus-circulation-passages-tr/records?${params}`;
  const response = await fetch(url, { headers: buildHeaders() });

  if (!response.ok) {
    throw new Error(`STAR API error: ${response.status} ${response.statusText}`);
  }

  const data: StarApiResponse<StarDeparture> = await response.json();
  return data.results;
}
