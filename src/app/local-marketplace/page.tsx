import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { LocalMarketplace } from "@/features/local-marketplace/workspace";
import { isPilotHost } from "@/features/local-marketplace/local-host";
import "./workspace.css";

export const metadata: Metadata = {
  title: "Vellure | Local Marketplace",
  robots: { index: false, follow: false },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  if (process.env.NODE_ENV !== "development" || !isPilotHost((await headers()).get("host"))) notFound();
  return <LocalMarketplace initialView={(await searchParams).view === "catalogue" ? "catalogue" : "approvals"} />;
}

