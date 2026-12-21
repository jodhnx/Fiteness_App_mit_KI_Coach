import { prepareCoachText } from "@/lib/coach-engine/normalize";
import { COACH_KNOWLEDGE, type CoachKnowledgeEntry } from "@/lib/coach-engine/corpus";

export type KnowledgeHit = {
  entry: CoachKnowledgeEntry;
  score: number;
};

function tokens(text: string): string[] {
  return prepareCoachText(text)
    .split(" ")
    .filter((token) => token.length >= 3);
}

/** Weighted local search over synonyms, questions and topic. */
export function searchCoachKnowledge(query: string, limit = 3): KnowledgeHit[] {
  const normalized = prepareCoachText(query);
  const queryTokens = tokens(query);
  const hits: KnowledgeHit[] = [];
  for (const entry of COACH_KNOWLEDGE) {
    let score = 0;
    if (normalized.includes(entry.topic)) score += 2;
    for (const synonym of entry.synonyms) {
      const needle = prepareCoachText(synonym);
      if (needle && normalized.includes(needle)) score += 3;
    }
    for (const question of entry.questions) {
      const prepared = prepareCoachText(question);
      if (prepared && (normalized.includes(prepared) || prepared.includes(normalized))) score += 4;
    }
    const hay = prepareCoachText(
      [entry.statement, entry.application, entry.topic, ...entry.synonyms].join(" ")
    );
    for (const token of queryTokens) {
      if (hay.includes(token)) score += 1;
    }
    if (score > 0) hits.push({ entry, score });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}
