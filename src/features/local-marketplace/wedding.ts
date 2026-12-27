import type { Listing, ServiceRequest } from "./client";

type Option = { value: string; label: string };
export type WeddingRequestGroup = { id: string; requests: ServiceRequest[] };

export function humanLabel(value: string) {
  return value.replace(/[-_]+/g, " ").replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

export function vendorKey(listing: Listing) {
  return listing.vendorId || listing.vendorName;
}

export function filterOptions(listings: Listing[]) {
  const vendors = new Map<string, string>();
  const functions = new Map<string, string>();
  for (const item of listings) {
    vendors.set(vendorKey(item), item.vendorName);
    for (const id of item.functionIds ?? []) functions.set(id, humanLabel(id));
  }
  const options = (records: Map<string, string>): Option[] =>
    Array.from(records, ([value, label]) => ({ value, label })).sort((first, second) => first.label.localeCompare(second.label));
  return { vendors: options(vendors), functions: options(functions) };
}

export function splitRequests(requests: ServiceRequest[]) {
  const weddings = new Map<string, WeddingRequestGroup>();
  const standalone: ServiceRequest[] = [];
  for (const request of requests) {
    if (!request.weddingId) {
      standalone.push(request);
      continue;
    }
    const group = weddings.get(request.weddingId);
    if (group) group.requests.push(request);
    else weddings.set(request.weddingId, { id: request.weddingId, requests: [request] });
  }
  return { weddings: [...weddings.values()], standalone };
}
