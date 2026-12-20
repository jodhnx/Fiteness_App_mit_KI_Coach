export type CoachHealthLine = {
  label: string;
  value: number;
  unit: string;
  period: string;
  fresh: boolean;
  source: string;
};

/**
 * Internal summary only. externalPayload stays empty until a separate
 * provider approval exists. Raw histories, device ids and tokens are not included.
 */
export function formatCoachHealthSummary(input: {
  coachAllowed: boolean;
  lines: CoachHealthLine[];
}): { internalText: string; externalPayload: null } {
  if (!input.coachAllowed || input.lines.length === 0) {
    return { internalText: "", externalPayload: null };
  }
  const lines = input.lines.map((line) => {
    const freshness = line.fresh
      ? "aktuell"
      : "veraltet, nicht als heutigen Zustand behandeln";
    return `${line.label}: ${line.value} ${line.unit}, Zeitraum ${line.period}, ${freshness}, Quelle ${line.source}.`;
  });
  return {
    internalText: ["Importierte Gesundheitsdaten, keine Diagnose:", ...lines].join("\n"),
    externalPayload: null,
  };
}

export function messagesWithoutHealthSummary<T extends { content: string }>(
  messages: T[],
  internalText: string
): T[] {
  if (!internalText) return messages;
  return messages.map((message) => ({
    ...message,
    content: message.content.split(internalText).join("").trim(),
  }));
}
