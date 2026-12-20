/** A late response must not replace data after account switch, delete, or a newer request. */
export function acceptWearableResponse(input: {
  ownerAtStart: string | null;
  ownerNow: string | null;
  generationAtStart: number;
  generationNow: number;
}): boolean {
  return (
    input.ownerAtStart === input.ownerNow &&
    input.generationAtStart === input.generationNow
  );
}

export const WEARABLE_REFRESH_EVENT = "nexform-wearables-changed";
