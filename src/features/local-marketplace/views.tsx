"use client";

import Image from "next/image";
import { Badge, Button, Card, DetailList, EmptyState, Heading, Row, Stack, Text } from "@/components/portal/ui";
import { apiPhoto, formatPaise, type Category, type Decision, type Listing, type ServiceRequest } from "./client";
import { humanLabel, splitRequests } from "./wedding";

export function CategoryTree({ categories }: { categories: Category[] }) {
  if (!categories.length) return <EmptyState title="No event categories" description="The local catalogue has not returned any categories." />;
  return <Card className="lm-panel"><CategoryBranch categories={categories} parentId={null} visited={new Set()} /></Card>;
}

function CategoryBranch({ categories, parentId, visited }: { categories: Category[]; parentId: string | null; visited: ReadonlySet<string> }) {
  const nodes = categories.filter((item) => item.parentId === parentId && !visited.has(item.id));
  if (!nodes.length) return null;
  return <ul className="lm-tree">{nodes.map((item) => <li key={item.id}>
    <Row className="lm-tree-item">
      <strong>{item.name}</strong>
      <Badge status={item.status === "active" ? "positive" : "neutral"}>{item.status === "active" ? item.selectable ? "Live event" : "Active group" : "Coming Soon"}</Badge>
    </Row>
    <CategoryBranch categories={categories} parentId={item.id} visited={new Set([...visited, item.id])} />
  </li>)}</ul>;
}

function Gallery({ listing }: { listing: Listing }) {
  const photos = [...new Set(listing.photos)].flatMap((p) => {
    const url = apiPhoto(p);
    return url ? [url] : [];
  });
  return <div className="lm-gallery" aria-label={listing.title + " photos"}>{photos.map((url, index) =>
    <a key={url} href={url} target="_blank" rel="noreferrer" aria-label={"Open listing photo " + (index + 1)}>
      <Image src={url} alt={listing.title + " listing photo " + (index + 1)} width={480} height={320} crossOrigin="anonymous" unoptimized />
    </a>,
  )}</div>;
}

export function ListingCard({ listing, categoryName, busy, onDecision }: {
  listing: Listing; categoryName: string; busy: boolean; onDecision: (decision: Decision) => void;
}) {
  return <Card className="lm-listing lm-panel" aria-label={listing.title}>
    <Row className="lm-listing-head">
      <Stack><Text className="lm-overline">{listing.vendorName} · {listing.city}</Text><Heading>{listing.title}</Heading></Stack>
      <Badge status={listing.status === "approved" ? "positive" : "neutral"}>{listing.status}</Badge>
    </Row>
    <Gallery listing={listing} />
    <Text className="lm-description">{listing.description}</Text>
    <DetailList items={[
      { label: "Event category", value: categoryName },
      ...(listing.serviceType ? [{ label: "Service type", value: humanLabel(listing.serviceType) }] : []),
      ...(listing.functionIds?.length ? [{ label: "Wedding functions", value: listing.functionIds.map(humanLabel).join(", ") }] : []),
      { label: "Fixed listing price", value: <strong>{formatPaise(listing.pricePaise)}</strong> },
      { label: "Gallery", value: listing.photos.length + " photos" },
    ]}/>
    {listing.status === "pending" && <Row className="lm-actions">
      <Button variant="primary" disabled={busy} onClick={() => onDecision("approved")}>Approve listing</Button>
      <Button disabled={busy} onClick={() => onDecision("rejected")}>Reject listing</Button>
    </Row>}
  </Card>;
}

export function RequestCard({ request }: { request: ServiceRequest }) {
  return <Card className="lm-panel lm-request">
    <Row className="lm-listing-head">
      <Stack><Text className="lm-overline">{request.listing.vendorName} · {request.listing.city}</Text><Heading>{request.listing.title}</Heading></Stack>
      <Badge status={request.status === "booked" ? "positive" : "neutral"}>{request.status}</Badge>
    </Row>
    <DetailList items={[
      ...(request.functionId ? [{ label: "Wedding function", value: humanLabel(request.functionId) }] : []),
      { label: "Event date", value: request.eventDate },
      { label: "Guests", value: request.guests },
      { label: "Original price", value: formatPaise(request.listedPricePaise) },
      { label: "Offer", value: request.offer ? formatPaise(request.offer.pricePaise) + " · " + request.offer.status : "Not proposed" },
      { label: "Test payment", value: request.payment ? formatPaise(request.payment.pricePaise) + " · " + request.payment.status : "Not attempted" },
      { label: "Test reference", value: request.payment?.reference ?? "None" },
    ]}/>
    {request.note && <Text muted>{request.note}</Text>}
  </Card>;
}



export function RequestGroups({ requests }: { requests: ServiceRequest[] }) {
  if (!requests.length) return <EmptyState title="No customer requests" description="Customer requests and test bookings will appear here." />;
  const { weddings, standalone } = splitRequests(requests);
  return <div className="lm-list">
    {weddings.map(({ id, requests: group }) => {
      const booked = group.filter((request) => request.status === "booked").length;
      const functions = new Map<string, ServiceRequest[]>();
      for (const request of [...group].sort((a, b) => a.eventDate.localeCompare(b.eventDate))) {
        const key = request.functionId ?? "";
        const slot = functions.get(key) ?? [];
        slot.push(request);
        functions.set(key, slot);
      }
      return <section key={id} aria-label={"Wedding " + id} className="lm-wedding lm-list">
        <Row className="lm-listing-head">
          <Stack><Heading>Wedding plan <span className="lm-id">{id.slice(0, 8)}</span></Heading>
            <Text muted>{group.length} {group.length === 1 ? "request" : "requests"} · {booked} booked</Text></Stack>
          <Badge status={booked === group.length ? "positive" : "neutral"}>Wedding plan</Badge>
        </Row>
        {Array.from(functions, ([key, entries]) => <section key={key}
          aria-label={key ? humanLabel(key) + " services" : "Wedding services without a function"} className="lm-list lm-function">
          <Heading level={3}>{key ? humanLabel(key) : "No function assigned"}</Heading>
          <div className="lm-listing-grid">{entries.map((request) => <RequestCard key={request.id} request={request} />)}</div>
        </section>)}
      </section>;
    })}
    {standalone.length > 0 && <section aria-label="Standalone requests" className="lm-list">
      {weddings.length > 0 && <Heading>Standalone requests</Heading>}
      <div className="lm-listing-grid">{standalone.map((request) => <RequestCard key={request.id} request={request} />)}</div>
    </section>}
  </div>;
}
