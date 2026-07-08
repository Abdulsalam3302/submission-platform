export interface ReferenceInput {
  raw: string;
  doi?: string;
  pmid?: string;
}

export interface VerifiedReference extends ReferenceInput {
  verified: boolean;
  retracted: boolean;
  title?: string;
  error?: string;
}

const CROSSREF_MAILTO = process.env.CROSSREF_MAILTO ?? "dev@local.test";

export async function verifyDoi(doi: string): Promise<{ ok: boolean; title?: string }> {
  try {
    const res = await fetch(
      `https://api.crossref.org/works/${encodeURIComponent(doi)}`,
      { headers: { "User-Agent": `SubmissionPlatform/1.0 (mailto:${CROSSREF_MAILTO})` } }
    );
    if (!res.ok) return { ok: false };
    const data = await res.json();
    return { ok: true, title: data.message?.title?.[0] };
  } catch {
    return { ok: false };
  }
}

export async function verifyPmid(pmid: string): Promise<{ ok: boolean; title?: string }> {
  try {
    const url = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id=${pmid}&retmode=json`;
    const res = await fetch(url);
    if (!res.ok) return { ok: false };
    const data = await res.json();
    const item = data.result?.[pmid];
    return { ok: !!item, title: item?.title };
  } catch {
    return { ok: false };
  }
}

const DOI_REGEX = /\b(10\.\d{4,9}\/[-._;()/:A-Z0-9]+)\b/i;

export function extractDoiFromReference(raw: string): string | undefined {
  const m = raw.match(DOI_REGEX);
  return m?.[1];
}

export async function verifyReferences(
  refs: ReferenceInput[],
  options?: { maxConcurrent?: number }
): Promise<{ references: VerifiedReference[]; passThreshold: number; passed: boolean }> {
  const max = options?.maxConcurrent ?? 5;
  const verified: VerifiedReference[] = [];

  for (let i = 0; i < refs.length; i += max) {
    const batch = refs.slice(i, i + max);
    const results = await Promise.all(
      batch.map(async (ref) => {
        const doi = ref.doi ?? extractDoiFromReference(ref.raw);
        let ok = false;
        let title: string | undefined;

        if (doi) {
          const r = await verifyDoi(doi);
          ok = r.ok;
          title = r.title;
        } else if (ref.pmid) {
          const r = await verifyPmid(ref.pmid);
          ok = r.ok;
          title = r.title;
        }

        return {
          ...ref,
          doi,
          verified: ok,
          retracted: false,
          title,
          error: ok ? undefined : "Could not verify",
        } satisfies VerifiedReference;
      })
    );
    verified.push(...results);
  }

  const rate = verified.length ? verified.filter((r) => r.verified).length / verified.length : 1;
  const passThreshold = 0.8;
  const retracted = verified.filter((r) => r.retracted);

  return {
    references: verified,
    passThreshold,
    passed: rate >= passThreshold && retracted.length === 0,
  };
}
