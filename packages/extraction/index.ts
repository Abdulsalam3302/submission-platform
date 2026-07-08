import mammoth from "mammoth";

export interface ExtractedManuscript {
  title?: string;
  abstract?: string;
  keywords: string[];
  authors: { name: string; affiliations: string[] }[];
  references: { raw: string; doi?: string }[];
  declarations: {
    funding?: string;
    conflicts?: string;
    ethicsApproval?: string;
    consent?: string;
    dataAvailability?: string;
    trialRegistration?: string;
  };
  sections: string[];
  wordCounts: { abstract?: number; body?: number };
  studyTypeHint?: string;
}

const TRIAL_REG =
  /\b(?:NCT\d{8}|ISRCTN\d{8,}|(?:ClinicalTrials\.gov\s*(?:identifier|ID|number)?[:\s]*)?NCT\d{8})\b/i;
const ETHICS =
  /(?:ethics(?:\s+(?:committee|approval|board))?|IRB|institutional review(?:\s+board)?|ethical approval)[^\n.]{0,120}/i;
const CONSENT = /informed consent/i;
const DOI_IN_REF = /\b(10\.\d{4,9}\/[-._;()/:A-Z0-9]+)\b/gi;
const KEYWORDS_LINE = /^keywords?\s*[:\-–]\s*(.+)$/i;

const SECTION_RE =
  /^(abstract|introduction|background|methods?|materials and methods|results|discussion|conclusion|conclusions|references|acknowledgements?|funding|conflicts? of interest)\b/i;

export async function extractFromDocx(buffer: Buffer): Promise<ExtractedManuscript> {
  const { value: text } = await mammoth.extractRawText({ buffer });
  return extractFromPlainText(text);
}

function normalizeName(raw: string): string {
  return raw
    .replace(/\b(MD|PhD|MSc|BSc|Dr\.?|Prof\.?)\b/gi, " ")
    .replace(/\./g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[,;\s]+|[,;\s]+$/g, "")
    .trim();
}

function parseAuthors(line: string): { name: string; affiliations: string[] }[] {
  // "Dr. Sarah Ahmed, MD, PhD; Dr. James Chen, MD"
  const parts = line.split(/;|\sand\s/i).map((p) => p.trim()).filter(Boolean);
  return parts
    .map((p) => {
      const name = normalizeName(p);
      return name.length >= 3 ? { name, affiliations: [] as string[] } : null;
    })
    .filter((a): a is { name: string; affiliations: string[] } => !!a);
}

export function extractFromPlainText(text: string): ExtractedManuscript {
  const lines = text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const abstractIdx = lines.findIndex((l) => /^abstract\b/i.test(l));
  const authorsIdx = lines.findIndex(
    (l) =>
      /^(authors?\s*[:\-–])/i.test(l) ||
      (/\b(MD|PhD|Dr\.)\b/i.test(l) && (l.includes(";") || l.includes(",")))
  );

  // Title: first non-author, non-section line before abstract
  let title: string | undefined;
  for (let i = 0; i < Math.min(lines.length, abstractIdx >= 0 ? abstractIdx : 5); i++) {
    const line = lines[i];
    if (SECTION_RE.test(line)) continue;
    if (/^authors?\b/i.test(line)) continue;
    if (/\b(MD|PhD)\b/i.test(line) && line.length < 120) continue;
    title = line.slice(0, 300);
    break;
  }
  if (!title && lines[0]) title = lines[0].slice(0, 300);

  // Abstract — include structured abstract labels (Background/Methods/Results)
  // and stop only at true body sections (Introduction, Keywords as standalone).
  let abstract: string | undefined;
  if (abstractIdx >= 0) {
    const structuredAbs = /^(background|objectives?|methods?|results?|conclusions?|purpose)\s*[:\-–]/i;
    let end = lines.length;
    for (let i = abstractIdx + 1; i < lines.length; i++) {
      const line = lines[i];
      const lower = line.toLowerCase();
      // Standalone Keywords / Introduction ends abstract
      if (/^keywords?\b/i.test(line)) {
        end = i;
        break;
      }
      if (/^introduction\b/i.test(line) && !structuredAbs.test(line)) {
        end = i;
        break;
      }
      // Body Methods/Results as lone headers (no colon) after we already saw content
      if (
        /^(methods?|materials and methods|results|discussion)\b/i.test(lower) &&
        !structuredAbs.test(line) &&
        i > abstractIdx + 2
      ) {
        // Only break if this looks like a section header (short line)
        if (line.length < 40 && !line.includes(":")) {
          end = i;
          break;
        }
      }
    }
    abstract = lines
      .slice(abstractIdx + 1, end)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 5000);
  }

  // Keywords
  const keywords: string[] = [];
  const kwLine = lines.find((l) => KEYWORDS_LINE.test(l));
  if (kwLine) {
    const m = kwLine.match(KEYWORDS_LINE);
    if (m?.[1]) {
      keywords.push(
        ...m[1]
          .split(/[,;]/)
          .map((k) => k.trim())
          .filter(Boolean)
      );
    }
  }

  // Sections
  const sections: string[] = [];
  for (const line of lines) {
    const m = line.match(SECTION_RE);
    if (m) sections.push(m[1].toLowerCase());
  }

  // References + DOIs
  const refStart = lines.findIndex((l) => /^references\b/i.test(l));
  const references: { raw: string; doi?: string }[] = [];
  if (refStart >= 0) {
    for (const line of lines.slice(refStart + 1)) {
      if (line.length < 12) continue;
      if (/^(data availability|conflicts?|funding|acknowledg)/i.test(line)) break;
      DOI_IN_REF.lastIndex = 0;
      const dois = line.match(DOI_IN_REF);
      references.push({
        raw: line,
        doi: dois?.[0]?.replace(/[.,;)]+$/, ""),
      });
    }
  }
  // Also catch DOIs anywhere if refs section missed some
  DOI_IN_REF.lastIndex = 0;
  const allDois = [...text.matchAll(DOI_IN_REF)].map((m) => m[1].replace(/[.,;)]+$/, ""));
  for (const doi of allDois) {
    if (!references.some((r) => r.doi === doi)) {
      references.push({ raw: `doi:${doi}`, doi });
    }
  }

  // Authors
  let authors: { name: string; affiliations: string[] }[] = [];
  if (authorsIdx >= 0) {
    const authorLine = lines[authorsIdx].replace(/^authors?\s*[:\-–]\s*/i, "");
    authors = parseAuthors(authorLine);
  }
  if (!authors.length) {
    // Scan early lines for author-like patterns
    for (let i = 0; i < Math.min(8, abstractIdx > 0 ? abstractIdx : 8); i++) {
      const line = lines[i];
      if (line === title) continue;
      if (SECTION_RE.test(line)) continue;
      if (/\b(MD|PhD|Dr\.)\b/i.test(line) || (line.includes(";") && /[A-Z][a-z]+/.test(line))) {
        authors = parseAuthors(line);
        if (authors.length) break;
      }
    }
  }

  const trialMatch = text.match(TRIAL_REG);
  const ethicsMatch = text.match(ETHICS);
  const fundingMatch = text.match(/(?:funding|supported by)[:\s]+[^\n]+/i);
  const conflictMatch = text.match(/(?:conflicts? of interest|competing interests?)[:\s]+[^\n]+/i);

  let studyTypeHint = "OTHER";
  if (/systematic review|meta-analysis|PRISMA/i.test(text)) studyTypeHint = "SYSTEMATIC_REVIEW";
  else if (/randomi[sz]ed|RCT|placebo-controlled|double-blind/i.test(text)) studyTypeHint = "RCT";
  else if (/cohort|observational|STROBE|prospective cohort/i.test(text)) studyTypeHint = "COHORT";
  else if (/case report|CARE guideline/i.test(text)) studyTypeHint = "CASE_REPORT";
  else if (/diagnostic accuracy|STARD/i.test(text)) studyTypeHint = "DIAGNOSTIC";

  return {
    title,
    abstract,
    keywords,
    authors: authors.length ? authors : [{ name: "Unknown Author", affiliations: [] }],
    references,
    declarations: {
      ethicsApproval: ethicsMatch?.[0]?.trim(),
      consent: CONSENT.test(text) ? "Mentioned in text" : undefined,
      trialRegistration: trialMatch?.[0]?.toUpperCase().includes("NCT")
        ? trialMatch[0].match(/NCT\d{8}/i)?.[0]?.toUpperCase() ?? trialMatch[0]
        : trialMatch?.[0],
      dataAvailability: /data availability|supplementary/i.test(text) ? "Mentioned" : undefined,
      funding: fundingMatch?.[0]?.trim(),
      conflicts: conflictMatch?.[0]?.trim(),
    },
    sections: [...new Set(sections)],
    wordCounts: {
      abstract: abstract?.split(/\s+/).filter(Boolean).length,
      body: text.split(/\s+/).filter(Boolean).length,
    },
    studyTypeHint,
  };
}

export function consortCompleteness(text: string, studyType: string): number {
  if (studyType !== "RCT") {
    if (studyType === "SYSTEMATIC_REVIEW") {
      const checks = [/PRISMA/i, /search/i, /inclusion/i, /meta-analysis|systematic/i];
      return Math.round((checks.filter((r) => r.test(text)).length / checks.length) * 100);
    }
    if (studyType === "COHORT") {
      const checks = [/STROBE/i, /cohort|observational/i, /follow-?up/i, /outcome/i];
      return Math.round((checks.filter((r) => r.test(text)).length / checks.length) * 100);
    }
    return 85;
  }
  const checks = [
    /randomi[sz]/i,
    /blind/i,
    /sample size|power/i,
    /primary outcome/i,
    /CONSORT|flow diagram/i,
    /intention.to.treat/i,
  ];
  const hit = checks.filter((r) => r.test(text)).length;
  return Math.round((hit / checks.length) * 100);
}
