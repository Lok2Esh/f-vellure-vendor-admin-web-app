import { NextRequest, NextResponse } from "next/server";
import { readUser } from "@/platform/api/auth-server";
import { apiFailure, assertOrigin, backendFetch, cookieContext } from "@/platform/api/backend";
import { ApiError, errorFromResponse } from "@/platform/api/contracts";
import { resources } from "@/features/catalogue/contracts";

async function handle(request: NextRequest, { params }: { params: Promise<{ segments: string[] }> }) {
  try {
    const user = await readUser();
    if (!user.roles.includes("SUPER_ADMIN")) throw new ApiError(403, "ADMIN_ACCESS_DENIED", "Only administrators can manage catalogue data.");
    const [resource,id,...rest] = (await params).segments;
    if (rest.length || !resource) throw new ApiError(404, "NOT_FOUND", "Catalogue route not found.");
    const context = await cookieContext();
    if (resource === "photos" && request.method === "GET" && id && /^[a-zA-Z0-9_.-]+\.(jpg|jpeg|png|webp)$/i.test(id)) {
      const response = await backendFetch("/catalog/photos/" + encodeURIComponent(id), { method: "GET" }, context);
      const type = response.headers.get("Content-Type") ?? "";
      if (!response.ok || !/^image\/(jpeg|png|webp)/i.test(type)) throw new ApiError(404, "NOT_FOUND", "Catalogue photo unavailable.");
      return new NextResponse(await response.arrayBuffer(), { headers: { "Content-Type": type, "Cache-Control":"private, max-age=60", "X-Content-Type-Options":"nosniff" } });
    }
    if (!resources.some(r => r === resource) || (id && !/^[a-zA-Z0-9_-]{1,120}$/.test(id))) throw new ApiError(404,"NOT_FOUND","Catalogue route not found.");
    if ((id && !["PATCH","DELETE"].includes(request.method)) || (!id && !["GET","POST"].includes(request.method))) throw new ApiError(405,"METHOD_NOT_ALLOWED","Unsupported catalogue action.");
    if (request.method !== "GET") assertOrigin(request);
    const body = ["POST","PATCH"].includes(request.method) ? await request.json() : undefined;
    const response = await backendFetch("/admin/catalog/"+resource+(id?"/"+encodeURIComponent(id):""), { method:request.method, body:body===undefined?undefined:JSON.stringify(body) }, context);
    const payload: unknown = await response.json().catch(()=>null);
    if (!response.ok) throw errorFromResponse(response.status,payload);
    return NextResponse.json(payload,{status:response.status,headers:{"Cache-Control":"private, no-store"}});
  } catch (error) { return apiFailure(error); }
}
export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const DELETE = handle;
