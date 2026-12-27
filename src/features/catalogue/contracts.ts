import { z } from "zod";

export const resources = ["cities", "celebrations", "services", "styles"] as const;
export type Resource = typeof resources[number];
const common = { id: z.string().min(1), active: z.boolean() };
export const celebrationTraditions = [{id:"hindu",name:"Hindu"},{id:"sikh",name:"Sikh"},{id:"muslim",name:"Muslim"},{id:"christian",name:"Christian"}] as const;
const tradition = z.object({id:z.string(),name:z.string()});
export type Tradition = z.infer<typeof tradition>;
const image = z.object({ url: z.string().regex(/^\/api\/(?:v1\/catalog\/)?photos\/[a-zA-Z0-9_.-]+\.(jpg|jpeg|png|webp)$/i), title: z.string().optional(), caption: z.string() });
export const recordSchemas = {
  cities: z.object({ ...common, city: z.string(), state: z.string() }),
  celebrations: z.object({ ...common, name: z.string(), group: z.string(), iconKey: z.string().optional(), traditions:z.array(tradition).optional() }),
  services: z.object({ ...common, key: z.string(), name: z.string(), group: z.string(), recommendedFor: z.array(z.string()) }),
  styles: z.object({ ...common, name: z.string(), description: z.string(), details: z.array(z.string()), categoryIds: z.array(z.string()).optional(), imageUrl: z.string(), images: z.array(image) }),
};
export type CatalogueRecord = z.infer<typeof recordSchemas[Resource]>;
export type StyleImage = z.infer<typeof image>;
export const recordLabel = (record: CatalogueRecord) => "city" in record ? record.city : record.name;
export type CatalogueInput = Partial<{ id:string; active:boolean; city:string; state:string; name:string; group:string; key:string; iconKey:string; traditions:Tradition[]; recommendedFor:string[]; categoryIds:string[]; description:string; details:string[]; images:StyleImage[] }>;
