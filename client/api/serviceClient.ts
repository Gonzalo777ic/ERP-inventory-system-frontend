import type { AxiosInstance, AxiosRequestConfig } from "axios";
import { storeApiBase } from "./apiBases";
import { http } from "./http";
import { httpStore } from "./httpStore";

/** Servicios que publican los mismos contratos de búsqueda, colaboración y tablero. */
export type ServiceSource = "inventory" | "commercial";

export const SERVICE_SOURCES: ServiceSource[] = ["inventory", "commercial"];

export const SERVICE_LABELS: Record<ServiceSource, string> = {
  inventory: "Inventario y compras",
  commercial: "Ventas y contabilidad",
};

function target(source: ServiceSource, path: string): { client: AxiosInstance; url: string } {
  return source === "inventory" ? { client: http, url: path } : { client: httpStore, url: `${storeApiBase()}${path}` };
}

export async function serviceGet<T>(source: ServiceSource, path: string, config?: AxiosRequestConfig): Promise<T> {
  const { client, url } = target(source, path);
  return (await client.get<T>(url, config)).data;
}

export async function servicePost<T>(source: ServiceSource, path: string, body: unknown): Promise<T> {
  const { client, url } = target(source, path);
  return (await client.post<T>(url, body)).data;
}

export async function serviceDelete(source: ServiceSource, path: string): Promise<void> {
  const { client, url } = target(source, path);
  await client.delete(url);
}

/** Solo acepta rutas internas del ERP. */
export function internalRoute(link: string | null | undefined): string | null {
  if (!link || !link.startsWith("/") || link.startsWith("//") || link.includes("\\")) return null;
  return link;
}
