"use client";

import { ArrowUpRight, CalendarDays, ClipboardCheck, LayoutGrid, Lightbulb, RefreshCw, ShieldCheck, Sparkles, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Badge, Button, Card, Dialog, EmptyState, Heading, Notice, Row, Select, Skeleton, Stack, Text } from "@/components/portal/ui";
import { decideListing, errorMessage, getCategories, getOverview, getRoadmap, openAdminSession,
  type Category, type Decision, type Listing, type Overview, type RoadmapItem } from "./client";
import { CategoryTree, ListingCard, RequestGroups } from "./views";
import { CatalogueManager } from "@/features/catalogue/manager";
import { filterOptions, vendorKey } from "./wedding";

const views = [
  { id: "overview", label: "Overview", icon: LayoutGrid, description: "See what needs attention across the marketplace." },
  { id: "approvals", label: "Vendor approvals", icon: ClipboardCheck, description: "Review vendor-submitted service details, photos and fixed prices." },
  { id: "categories", label: "Event categories", icon: CalendarDays, description: "Inspect active event types and the Coming Soon catalogue." },
  { id: "catalogue", label: "Catalogue management", icon: Sparkles, description: "Manage customer app cities, celebrations, services and theme galleries." },
  { id: "requests", label: "Requests & bookings", icon: ShieldCheck, description: "Inspect the request, offer and simulated booking lifecycle." },
  { id: "roadmap", label: "What We Can Do Next", icon: Lightbulb, description: "An internal roadmap available only to the admin test persona." },
] as const;

type ViewId = (typeof views)[number]["id"];
type Review = { listing: Listing; decision: Decision };
type PilotData = { overview: Overview; categories: Category[]; roadmap: RoadmapItem[] };
type Filter = "all" | Listing["status"];

export function LocalMarketplace({ initialView = "approvals" }: { initialView?: ViewId }) {
  const [view, setView] = useState<ViewId>(initialView);
  const [filter, setFilter] = useState<Filter>("all");
  const [vendor, setVendor] = useState("");
  const [functionId, setFunctionId] = useState("");
  const [token, setToken] = useState("");
  const [data, setData] = useState<PilotData | null>(null);
  const [working, setWorking] = useState(false);
  const [review, setReview] = useState<Review | null>(null);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const refreshRevision = useRef(0);
  const active = views.find((item) => item.id === view) ?? views[0];

  const refresh = useCallback(async (session: string) => {
    const revision = ++refreshRevision.current;
    const [overview, categories, roadmap] = await Promise.all([getOverview(session), getCategories(), getRoadmap(session)]);
    if (revision === refreshRevision.current) setData({ overview, categories, roadmap });
  }, []);

  useEffect(() => {
    if (!token) return;
    let stopped = false;
    const timer = window.setInterval(() => {
      if (!stopped && document.visibilityState === "visible") void refresh(token).catch(() => undefined);
    }, 4500);
    return () => { stopped = true; window.clearInterval(timer); };
  }, [token, refresh]);

  async function connect() {
    setWorking(true);
    setError("");
    try {
      const { token: session } = await openAdminSession();
      await refresh(session);
      setToken(session);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setWorking(false);
    }
  }

  async function handleRefresh() {
    setWorking(true);
    setError("");
    try {
      await refresh(token);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setWorking(false);
    }
  }

  async function submitReview() {
    if (!review) return;
    setWorking(true);
    setError("");
    setFeedback("");
    try {
      const updated = await decideListing(token, review.listing.id, review.decision);
      ++refreshRevision.current;
      setData((current) => current ? {
        ...current, overview: { ...current.overview, listings: current.overview.listings.map((it) => it.id === updated.id ? updated : it) },
      } : current);
      setFeedback(updated.title + (updated.status === "approved" ? " approved. Customers can now see this listing." : " rejected. It remains hidden from customers."));
      setReview(null);
      void refresh(token).catch(() => undefined);
    } catch (e) {
      setError(errorMessage(e));
      setReview(null);
    } finally {
      setWorking(false);
    }
  }

  const listings = data?.overview.listings ?? [];
  const requests = data?.overview.requests ?? [];
  const pending = listings.filter((item) => item.status === "pending").length;
  const { vendors, functions } = filterOptions(listings);
  const visible = listings.filter((item) => (filter === "all" || item.status === filter) &&
    (!vendor || vendorKey(item) === vendor) && (!functionId || item.functionIds?.some((id) => id === functionId)));
  const orderedListings = [...visible].sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending"));
  const categoryName = new Map(data?.categories.map((it) => [it.id, it.name]));

  return <div className="v-portal lm-workspace">
    <aside className="lm-sidebar">
      <div className="lm-brand"><Sparkles size={22} aria-hidden /><span>Vellure</span><small>Admin Studio</small></div>
      <span className="lm-nav-label">Workspace</span>
      <nav aria-label="Local marketplace sections" className="lm-nav">
        {(token ? views : []).map(({ id, label, icon: Icon }) => <Button key={id} variant="ghost"
          className="lm-nav-button" aria-label={label} aria-current={view === id ? "page" : undefined}
          onClick={() => { setView(id); setError(""); setFeedback(""); }}>
          <Icon size={18} aria-hidden /><span>{label}</span>
          {id === "approvals" && pending > 0 && <small>{pending}</small>}
        </Button>)}
      </nav>
      <span className="lm-sidebar-note"><span className="lm-dot" /> Private local workspace</span>
    </aside>
    <main className="lm-main" id="local-main">
      <header className="lm-topbar">
        <Stack>
          <Text className="lm-overline">Vellure operations</Text>
          <Heading level={1}>{token ? active.label : "Local Marketplace"}</Heading>
          <Text muted>{token ? active.description : "Connect to the shared local marketplace as the administrator test persona."}</Text>
        </Stack>
        <div className="lm-environment"><Badge status="neutral">LOCAL TEST</Badge><span>Simulated payments only</span></div>
      </header>
      {error && <Notice tone="error">{error}</Notice>}
      {feedback && <Notice>{feedback}</Notice>}
      {!token && <Card className="lm-panel lm-entry">
        <Sparkles aria-hidden />
        <Heading>Open the admin workspace</Heading>
        <Text muted>No production data or credentials are used.</Text>
        <Button variant="primary" disabled={working} onClick={() => void connect()}>Open admin workspace</Button>
      </Card>}
      {!data && working && <Skeleton />}
      {token && data && <>
        <div className="lm-toolbar">
          <Row className="lm-toolbar-top">
            {view === "approvals" ? <div className="lm-filters" aria-label="Filter listings">
              {(["all", "pending", "approved", "rejected"] as const).map((state) => <Button key={state} variant="ghost"
                aria-pressed={filter === state} onClick={() => setFilter(state)}>{state === "all" ? "All listings" : state}</Button>)}
            </div> : <span />}
            <Button disabled={working} onClick={() => void handleRefresh()}><RefreshCw size={15} aria-hidden /> Refresh</Button>
          </Row>
          {view === "approvals" && <div className="lm-metadata-filters" aria-label="Filter listing details">
            <Stack><Text>Vendor</Text><Select label="Filter by vendor" value={vendor}
              options={[{ value: "", label: "All vendors" }, ...vendors]} onChange={(e) => setVendor(e.target.value)} /></Stack>
            <Stack><Text>Wedding function</Text><Select label="Filter by wedding function" value={functionId}
              options={[{ value: "", label: "All functions" }, ...functions]} onChange={(e) => setFunctionId(e.target.value)} /></Stack>
            {(vendor || functionId || filter !== "all") && <Button variant="ghost" onClick={() => {
              setVendor(""); setFunctionId(""); setFilter("all");
            }}>Clear filters</Button>}
          </div>}
        </div>
        <div key={view} className="lm-view">
          {view === "overview" && <div className="lm-summary">
            {[
              { id: "approvals", label: "Pending reviews", value: pending },
              { id: "categories", label: "Active catalogue entries", value: data.categories.filter((c) => c.status === "active").length },
              { id: "requests", label: "Test bookings", value: requests.filter((r) => r.status === "booked").length },
            ].map((item) => <Card className="lm-panel lm-stat" key={item.id}>
              <Text muted>{item.label}</Text><strong>{item.value}</strong>
              <Button variant="ghost" onClick={() => setView(item.id as ViewId)}>Open {item.label.toLowerCase()} <ArrowUpRight size={14} aria-hidden /></Button>
            </Card>)}
          </div>}
          {view === "approvals" && <div className="lm-list">
            <div className="lm-queue-meta"><strong>{pending} awaiting review</strong><span>{visible.length} {visible.length === 1 ? "listing" : "listings"} shown</span></div>
            {visible.length ? <div className="lm-listing-grid">{orderedListings.map((listing) =>
            <ListingCard key={listing.id} listing={listing} categoryName={categoryName.get(listing.categoryId) ?? listing.categoryId}
              busy={working} onDecision={(decision) => setReview({ listing, decision })} />,
          )}</div> : <EmptyState title="No listings here yet" description={listings.length ? "No listing matches the selected filters." : "Vendor submissions will appear here as soon as they are saved locally."} />}</div>}
          {view === "categories" && <CategoryTree categories={data.categories} />}
          {view === "catalogue" && <CatalogueManager token={token} embedded />}
          {view === "requests" && <RequestGroups requests={requests} />}
          {view === "roadmap" && (data.roadmap.length ? <div className="lm-list">{data.roadmap.map((item) => <Card
            key={item.title} className="lm-panel lm-entry"><Heading>{item.title}</Heading><Text>{item.description}</Text></Card>)}</div>
            : <EmptyState title="No roadmap entries" description="Roadmap ideas are managed in the local backend." />)}
        </div>
      </>}
    </main>
    <Dialog title={review?.decision === "rejected" ? "Reject listing" : "Approve listing"} open={!!review}
      onClose={() => { if (!working) setReview(null); }}>
      {review && <div className="lm-dialog">
        <Text>{review.decision === "approved" ? "This publishes " : "This keeps "} <strong>{review.listing.title}</strong>
          {review.decision === "approved" ? " to the customer catalogue." : " out of the customer catalogue."}</Text>
        <Row className="lm-actions">
          <Button disabled={working} onClick={() => setReview(null)}><X size={15} aria-hidden /> Cancel</Button>
          <Button variant="primary" disabled={working} onClick={() => void submitReview()}>
            {review.decision === "approved" ? "Confirm approval" : "Confirm rejection"}
          </Button>
        </Row>
      </div>}
    </Dialog>
  </div>;
}


