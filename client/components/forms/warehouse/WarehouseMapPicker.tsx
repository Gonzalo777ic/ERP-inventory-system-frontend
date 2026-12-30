import { useEffect, useRef, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { Loader2, MapPin } from "lucide-react";
import { MAP_CONFIG, reverseGeocode } from "@/api/geocoding";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import type { WarehouseFormValues } from "./warehouseFormModel";

type LatLng = [number, number];
type MapClick = { latlng: { lat: number; lng: number } };

interface LeafletMap {
  on(event: "click", handler: (event: MapClick) => void): void;
  off(event: "click", handler: (event: MapClick) => void): void;
  setView(center: LatLng, zoom: number): void;
  getZoom(): number;
  remove(): void;
}

interface LeafletLayer {
  addTo(map: LeafletMap): this;
}

interface LeafletMarker extends LeafletLayer {
  setLatLng(position: LatLng): void;
  remove(): void;
}

interface Leaflet {
  map(container: HTMLElement, options: { center: LatLng; zoom: number; attributionControl: boolean }): LeafletMap;
  tileLayer(url: string, options: { maxZoom: number }): LeafletLayer;
  marker(position: LatLng): LeafletMarker;
}

declare global {
  interface Window {
    L?: Leaflet;
  }
}

const COORDINATE_DECIMALS = 6;

function loadLeaflet(): Promise<void> {
  if (window.L) return Promise.resolve();
  const cssLink = document.createElement("link");
  cssLink.rel = "stylesheet";
  cssLink.href = MAP_CONFIG.leafletCss;
  document.head.appendChild(cssLink);
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = MAP_CONFIG.leafletScript;
    script.onload = () => resolve();
    script.onerror = reject;
    document.body.appendChild(script);
  });
}

function Coordinate({ label, value }: { label: string; value?: number | null }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input
        aria-label={label}
        readOnly
        value={value != null ? value.toFixed(COORDINATE_DECIMALS) : "N/A"}
        className="bg-muted"
      />
    </div>
  );
}

interface WarehouseMapPickerProps {
  form: UseFormReturn<WarehouseFormValues>;
  initialPosition: LatLng | null;
}

export function WarehouseMapPicker({ form, initialPosition }: WarehouseMapPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  const latitude = form.watch("latitude");
  const longitude = form.watch("longitude");

  useEffect(() => {
    let mounted = true;
    loadLeaflet()
      .then(() => mounted && setLoaded(true))
      .catch((err: unknown) => {
        console.error("Error cargando Leaflet:", err);
        toast.error("Mapa", { description: "No se pudo cargar la librería de mapas." });
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const leaflet = window.L;
    if (!loaded || !leaflet || !containerRef.current) return;

    const map = leaflet.map(containerRef.current, {
      center: initialPosition ?? MAP_CONFIG.defaultCenter,
      zoom: MAP_CONFIG.defaultZoom,
      attributionControl: false,
    });
    leaflet.tileLayer(MAP_CONFIG.tiles, { maxZoom: MAP_CONFIG.maxZoom }).addTo(map);
    let marker = initialPosition ? leaflet.marker(initialPosition).addTo(map) : null;
    let geocoding = false;
    let disposed = false;

    const updateLocation = async (position: LatLng, userAction: boolean) => {
      if (geocoding) return;
      geocoding = true;
      if (marker) marker.setLatLng(position);
      else marker = leaflet.marker(position).addTo(map);
      if (userAction) map.setView(position, map.getZoom());

      const options = { shouldValidate: false, shouldDirty: userAction };
      form.setValue("latitude", position[0], options);
      form.setValue("longitude", position[1], options);
      form.clearErrors(["latitude", "longitude"]);
      form.setValue("locationAddress", "Buscando dirección...", options);

      const address = await reverseGeocode(...position);
      geocoding = false;
      if (disposed) return;
      form.setValue("locationAddress", address, { shouldValidate: true, shouldDirty: userAction });
    };

    const onClick = (event: MapClick) => void updateLocation([event.latlng.lat, event.latlng.lng], true);
    map.on("click", onClick);
    if (initialPosition) void updateLocation(initialPosition, false);

    return () => {
      disposed = true;
      map.off("click", onClick);
      marker?.remove();
      map.remove();
    };
  }, [loaded, form, initialPosition]);

  return (
    <div>
      <p className="mb-2 flex items-center gap-2 text-sm font-medium">
        <MapPin className="h-4 w-4 text-primary" aria-hidden />
        Ubicación en el mapa (haz clic para seleccionar)
      </p>
      <div className="relative">
        <div ref={containerRef} className="h-80 w-full overflow-hidden rounded-lg border border-border bg-muted" />
        {!loaded && (
          <div className="absolute inset-0 flex items-center justify-center gap-2 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Cargando mapa interactivo…</span>
          </div>
        )}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4">
        <Coordinate label="Latitud" value={latitude} />
        <Coordinate label="Longitud" value={longitude} />
      </div>
    </div>
  );
}
