import { matchJournalsForManuscript, type PublisherId } from "@packages/publishers";

export interface JournalMatch {
  id: string;
  name: string;
  publisher?: string;
  issn?: string;
  fitScore: number;
  impactFactor?: number;
  openAccess: boolean;
  scopeOverlap: string[];
  submissionUrl?: string;
  systemType?: string;
  editorEmail?: string;
}

/**
 * Prefer curated MDPI / Springer / Wiley / Medknow registry.
 * Falls back to OpenAlex only if registry returns nothing.
 */
export async function searchOpenAlex(query: string, limit = 10): Promise<JournalMatch[]> {
  try {
    const url = new URL("https://api.openalex.org/sources");
    url.searchParams.set("search", query);
    url.searchParams.set("per_page", String(limit));
    url.searchParams.set("filter", "type:journal");

    const res = await fetch(url.toString(), {
      headers: { "User-Agent": "SubmissionPlatform/1.0 (open-source)" },
    });
    if (!res.ok) return [];

    const data = await res.json();
    return (data.results ?? []).map((s: Record<string, unknown>, i: number) => ({
      id: (s.id as string)?.replace("https://openalex.org/", "") ?? `oa-${i}`,
      name: (s.display_name as string) ?? "Unknown Journal",
      publisher: (s.host_organization_name as string) ?? undefined,
      issn: (s.issn_l as string) ?? undefined,
      fitScore: Math.max(50, 95 - i * 5),
      openAccess: Boolean(s.is_oa),
      scopeOverlap: query.split(/\s+/).slice(0, 3),
      submissionUrl: undefined,
    }));
  } catch {
    return [];
  }
}

export async function matchFromAbstract(
  abstract: string,
  opts?: { studyType?: string; title?: string; publishers?: PublisherId[] }
): Promise<JournalMatch[]> {
  const registry = matchJournalsForManuscript({
    abstract,
    title: opts?.title,
    studyType: opts?.studyType,
    publishers: opts?.publishers ?? ["mdpi", "springer", "wiley", "medknow"],
    limit: 8,
  });

  if (registry.length > 0) {
    return registry.map(({ journal, fitScore }) => ({
      id: journal.id,
      name: journal.name,
      publisher: journal.publisherName,
      issn: journal.issn,
      fitScore,
      impactFactor: journal.impactFactor,
      openAccess: journal.openAccess,
      scopeOverlap: journal.scopeKeywords.slice(0, 4),
      submissionUrl: journal.submissionUrl,
      systemType: journal.systemType,
      editorEmail: journal.editorEmail,
    }));
  }

  const keywords = abstract
    .split(/\s+/)
    .filter((w) => w.length > 5)
    .slice(0, 8)
    .join(" ");
  return searchOpenAlex(keywords || "medical clinical research", 8);
}
