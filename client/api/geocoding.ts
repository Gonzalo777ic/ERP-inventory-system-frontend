const NOMINATIM_REVERSE_URL = "https://nominatim.openstreetmap.org/reverse";

export const MAP_CONFIG = {
  leafletCss: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",
  leafletScript: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js",
  tiles: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  defaultCenter: [-12.046374, -77.042793] as [number, number],
  defaultZoom: 13,
  maxZoom: 19,
};

interface NominatimAddress {
  house_number?: string;
  road?: string;
  neighbourhood?: string;
  suburb?: string;
  city?: string;
  town?: string;
  county?: string;
  state?: string;
  country?: string;
}

interface NominatimResponse {
  display_name?: string;
  address?: NominatimAddress;
}

/** Obtiene una dirección legible a partir de coordenadas. */
export const reverseGeocode = async (lat: number, lng: number): Promise<string> => {
  const url = `${NOMINATIM_REVERSE_URL}?lat=${lat}&lon=${lng}&format=json&addressdetails=1`;
  try {
    const response = await fetch(url);
    if (!response.ok) {
      console.error("Nominatim error:", response.status, response.statusText);
      return `Error servicio (${response.status} ${response.statusText})`;
    }
    const data = (await response.json()) as NominatimResponse;

    if (data.display_name && data.display_name !== "undefined") {
      return data.display_name;
    }

    if (data.address) {
      const { house_number, road, neighbourhood, suburb, city, town, county, state, country } = data.address;
      const parts = [
        [road, house_number].filter(Boolean).join(" "),
        neighbourhood || suburb,
        city || town || county,
        state,
        country,
      ].filter(Boolean);
      if (parts.length > 0) return parts.join(", ");
    }
    return "Dirección no encontrada para estas coordenadas.";
  } catch (err) {
    console.error("Reverse geocode network error:", err);
    return "Error de conexión o bloqueo (CORS/Red).";
  }
};
