import { createServerFn } from "@tanstack/react-start";
import { loadDesk } from "./load-desk";
import type { Desk } from "./types";

export const getTexasDesk = createServerFn({ method: "GET" })
  .validator((input: { placeId: string }) => {
    if (!input || typeof input.placeId !== "string" || !input.placeId) {
      throw new Error("Choose a Texas place.");
    }
    return { placeId: input.placeId };
  })
  .handler(async ({ data }): Promise<Desk> => loadDesk(data.placeId));
