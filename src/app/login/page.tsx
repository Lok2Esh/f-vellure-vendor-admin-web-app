import Link from "next/link";
import { headers } from "next/headers";
import { LoginForm } from "@/components/portal/login-form";
import { isPilotHost } from "@/features/local-marketplace/local-host";
import { demoEnabled } from "@/platform/server-session";

export const dynamic = "force-dynamic";

export default async function Page() {
  const showLocal = process.env.NODE_ENV === "development" && isPilotHost((await headers()).get("host"));
  return <>
    {showLocal && <aside style={{ background: "#391523", color: "#fffaf5", padding: "10px 20px", textAlign: "center" }}>
      <Link href="/local-marketplace" style={{ textDecoration: "underline" }}>Open local marketplace admin</Link>
    </aside>}
    <LoginForm demo={demoEnabled()} />
  </>;
}

