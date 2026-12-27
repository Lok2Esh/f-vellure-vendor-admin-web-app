import { z } from "zod";
import type { Category, Listing, ServiceRequest } from "../../../../vellure-backend/local-pilot/models";

export type { Category, Listing, ServiceRequest };
export type Decision = Extract<Listing["status"], "approved" | "rejected">;
export type RoadmapItem = { title: string; description: string };
export type Overview = { listings: Listing[]; requests: ServiceRequest[] };
const BASE = "http://127.0.0.1:4100";
const s = z.string();
const amount = z.number().int().nonnegative();
export const photoPath = s.regex(/^\/api\/photos\/[a-zA-Z0-9_.-]+\.(jpg|jpeg|png|webp)$/i);
const category = z.object({
  id: s, parentId: s.nullable(), name: s, status: z.enum(["active", "coming-soon"]), selectable: z.boolean(),
}) satisfies z.ZodType<Category>;
const serviceType = z.enum(["venue", "catering", "decor", "photography", "transport", "mehndi", "music"]);
const weddingFunction = z.enum(["mehndi", "ladies-sangeet", "wedding", "reception", "engagement"]);
const listing = z.object({
  id: s, title: s, description: s, city: s, categoryId: s, pricePaise: amount, photos: z.array(photoPath),
  status: z.enum(["pending", "approved", "rejected"]), vendorName: s, createdAt: s, vendorId: s.optional(), serviceType: serviceType.optional(), functionIds: z.array(weddingFunction).optional(),
}) satisfies z.ZodType<Listing>;
const request = z.object({
  id: s, listing, eventDate: s, guests: z.number().int().positive(), note: s,
  status: z.enum(["pending", "accepted", "declined", "booked"]), listedPricePaise: amount, weddingId: s.optional(), functionId: weddingFunction.optional(),
  offer: z.object({ pricePaise: amount, status: z.enum(["proposed", "agreed"]) }).nullable(),
  payment: z.object({ status: z.enum(["paid", "failed"]), simulated: z.literal(true),
    reference: s, pricePaise: amount, createdAt: s }).nullable(), createdAt: s,
}) satisfies z.ZodType<ServiceRequest>;
const roadmap = z.object({ title: s, description: s }) satisfies z.ZodType<RoadmapItem>;

class PilotError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}
async function call<T>(path: string, schema: z.ZodType<T>, token?: string, body?: Record<string, string>) {
  const headers = new Headers({ Accept: "application/json" });
  if (token) headers.set("Authorization", "Bearer " + token);
  if (body) headers.set("Content-Type", "application/json");
  const res = await fetch(BASE + "/api" + path, {
    headers, method: body ? "POST" : "GET", body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(6500), cache: "no-store", redirect: "error",
  });
  const json: unknown = await res.json();
  if (!res.ok) {
    const error = z.object({ error: s }).safeParse(json);
    throw new PilotError(error.success ? error.data.error : "The local pilot could not complete this action.", res.status);
  }
  const valid = z.object({ data: schema }).safeParse(json);
  if (!valid.success) throw new PilotError("The local API returned unexpected data.", res.status);
  return valid.data.data;
}

export const openAdminSession = () => call("/session", z.object({ token: s.min(1) }), undefined, { role: "admin" });
export const getCategories = () => call("/categories", z.array(category));
export const getOverview = (token: string) => call("/admin/overview", z.object({ listings: z.array(listing), requests: z.array(request) }), token);
export const getRoadmap = (token: string) => call("/admin/roadmap", z.array(roadmap), token);
export const decideListing = (token: string, id: string, decision: Decision) =>
  call("/admin/listings/" + encodeURIComponent(id) + "/decision", listing, token, { decision });

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 });
export function formatPaise(paise: number) { return inr.format(paise / 100); }
export function apiPhoto(path: string) { return photoPath.safeParse(path).success ? BASE + path : undefined; }
export function errorMessage(error: unknown) {
  if (error instanceof PilotError) return error.message;
  return "The local backend is unavailable. Start the Vellure pilot on port 4100 and retry.";
}

