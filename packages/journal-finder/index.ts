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
}

export async function searchOpenAlex(query: string, limit = 10): Promise<JournalMatch[]> {
  try {
    const url = new URL("https://api.openalex.org/sources");
    url.searchParams.set("search", query);
    url.searchParams.set("per_page", String(limit));
    url.searchParams.set("filter", "type:journal");

    const res = await fetch(url.toString(), {
      headers: { "User-Agent": "SubmissionPlatform/1.0" },
    });
    if (!res.ok) return fallbackJournals(query);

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
    return fallbackJournals(query);
  }
}

function fallbackJournals(query: string): JournalMatch[] {
  const seed = [
    { name: "BMJ Open", publisher: "BMJ", if: 2.9, oa: true },
    { name: "PLOS ONE", publisher: "PLOS", if: 3.2, oa: true },
    { name: "Frontiers in Medicine", publisher: "Frontiers", if: 3.1, oa: true },
    { name: "Scientific Reports", publisher: "Nature", if: 4.6, oa: true },
    { name: "BMC Medicine", publisher: "BMC", if: 7.0, oa: true },
  ];
  return seed.map((j, i) => ({
    id: `fallback-${i}`,
    name: j.name,
    publisher: j.publisher,
    fitScore: 88 - i * 6,
    impactFactor: j.if,
    openAccess: j.oa,
    scopeOverlap: [query.slice(0, 40)],
    submissionUrl: undefined,
  }));
}

export async function matchFromAbstract(abstract: string): Promise<JournalMatch[]> {
  const keywords = abstract
    .split(/\s+/)
    .filter((w) => w.length > 5)
    .slice(0, 8)
    .join(" ");
  return searchOpenAlex(keywords || "medical clinical research", 8);
}
