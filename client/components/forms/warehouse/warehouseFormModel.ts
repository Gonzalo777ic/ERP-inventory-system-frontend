import { z } from "zod";
import type { WarehousePayload } from "@/api/services/warehouse";

export type Warehouse = {
  id: number;
  name: string;
  locationAddress: string;
  isMain: boolean;
};

export type EditableWarehouse = Warehouse & {
  houseNumber?: string | null;
  floor?: string | null;
};

const optionalText = z
  .union([z.string().nullable(), z.literal("")])
  .transform((value) => (value === "" ? null : value))
  .optional();

export const warehouseSchema = z.object({
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres.").max(100),
  locationAddress: z.string().min(5, "La dirección de la ubicación es obligatoria.").max(255),
  houseNumber: optionalText,
  floor: optionalText,
  latitude: z.number().nullable().optional().default(null),
  longitude: z.number().nullable().optional().default(null),
  isMain: z.boolean(),
});

export type WarehouseFormValues = z.infer<typeof warehouseSchema>;

const coordinate = (address: string, pattern: RegExp) => {
  const match = address.match(pattern);
  return match ? parseFloat(match[1]) : null;
};

export function warehouseDefaults(warehouse?: EditableWarehouse | null): WarehouseFormValues {
  if (!warehouse) {
    return { name: "", locationAddress: "", houseNumber: "", floor: "", latitude: null, longitude: null, isMain: false };
  }
  return {
    name: warehouse.name,
    locationAddress: warehouse.locationAddress,
    houseNumber: warehouse.houseNumber || "",
    floor: warehouse.floor || "",
    latitude: coordinate(warehouse.locationAddress, /Lat:(-?\d+\.\d+)/),
    longitude: coordinate(warehouse.locationAddress, /Lng:(-?\d+\.\d+)/),
    isMain: warehouse.isMain,
  };
}

export function toWarehousePayload(values: WarehouseFormValues): WarehousePayload {
  const houseNumberPart = values.houseNumber ? ` Nro. ${values.houseNumber}` : "";
  const floorPart = values.floor ? ` Piso ${values.floor}` : "";
  return {
    name: values.name,
    locationAddress: `${values.locationAddress}${houseNumberPart}${floorPart}`,
    isMain: values.isMain,
  };
}
