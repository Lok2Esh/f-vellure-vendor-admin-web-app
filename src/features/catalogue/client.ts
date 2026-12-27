import { z } from "zod";
import { apiRequest } from "@/platform/api/client";
import { CatalogueInput, CatalogueRecord, Resource, recordSchemas } from "./contracts";

const LOOPBACK = "http://127.0.0.1:4100";
export type CatalogueTransport = { token?: string };
export function cataloguePhoto(url: string, transport: CatalogueTransport): string | undefined {
  const match = /^\/api\/(?:v1\/catalog\/)?photos\/([a-zA-Z0-9_.-]+\.(jpg|jpeg|png|webp))$/i.exec(url);
  if (!match) return undefined;
  return transport.token ? LOOPBACK + "/api/photos/" + match[1] : "/api/admin/catalog/photos/" + match[1];
}
async function call(resource: Resource, transport: CatalogueTransport, method: string, id?: string, input?: CatalogueInput) {
  const path = "/api/admin/catalog/" + resource + (id ? "/" + encodeURIComponent(id) : "");
  const headers: HeadersInit = { Accept: "application/json", "Content-Type": "application/json" };
  const init: RequestInit = { method, headers, cache: "no-store", body: input ? JSON.stringify(input) : undefined };
  let response: Response;
  if (transport.token) {
    headers.Authorization = "Bearer " + transport.token;
    response = await fetch(LOOPBACK + path, { ...init, signal: AbortSignal.timeout(10000), redirect: "error" });
    if (!response.ok) {
      const value = await response.json().catch(() => null);
      throw new Error(typeof value?.error === "string" ? value.error : "Catalogue request failed.");
    }
  } else response = await apiRequest(path, init);
  const schema: z.ZodType<CatalogueRecord> = recordSchemas[resource];
  const parsed = z.object({ data: method === "GET" ? z.array(schema) : schema }).safeParse(await response.json());
  if (!parsed.success) throw new Error("The catalogue API returned unexpected data.");
  return parsed.data.data;
}
export const listCatalogue = async (resource: Resource, transport: CatalogueTransport) => await call(resource, transport, "GET") as CatalogueRecord[];
export const createCatalogue = async (resource: Resource, transport: CatalogueTransport, input: CatalogueInput) => await call(resource, transport, "POST", undefined, input) as CatalogueRecord;
export const updateCatalogue = async (resource: Resource, transport: CatalogueTransport, id: string, input: CatalogueInput) => await call(resource, transport, "PATCH", id, input) as CatalogueRecord;
export const deactivateCatalogue = async (resource: Resource, transport: CatalogueTransport, id: string) => await call(resource, transport, "DELETE", id) as CatalogueRecord;
