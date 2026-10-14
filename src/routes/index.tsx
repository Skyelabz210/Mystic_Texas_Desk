import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { TexasBoard } from "@/components/texas-board";
import { getTexasDesk } from "@/lib/texas/desk.functions";
import { DEFAULT_PLACE_ID, PLACES } from "@/lib/texas/places";
import type { Desk } from "@/lib/texas/types";

export const Route = createFileRoute("/")({
  loader: () => getTexasDesk({ data: { placeId: DEFAULT_PLACE_ID } }),
  component: Home,
});

function Home() {
  const initial = Route.useLoaderData();
  const [desk, setDesk] = useState<Desk>(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function choose(placeId: string) {
    setPending(true);
    setError(null);
    try {
      const next = await getTexasDesk({ data: { placeId } });
      setDesk(next);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Forecast refresh failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <TexasBoard
      desk={desk}
      places={PLACES}
      pending={pending}
      error={error}
      onChoose={(placeId) => void choose(placeId)}
      onRefresh={() => void choose(desk.place.id)}
    />
  );
}
