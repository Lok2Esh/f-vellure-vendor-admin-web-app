import { CatalogueManager } from "@/features/catalogue/manager";
import { Notice } from "@/components/portal/ui";
import { requireSession } from "@/platform/server-session";
export default async function Page() {
  const session = await requireSession("admin");
  if (!session.roles?.includes("SUPER_ADMIN")) return <Notice>Only administrators can manage catalogue data.</Notice>;
  return <CatalogueManager initialResource="celebrations" />;
}
