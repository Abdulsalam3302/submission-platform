import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRelativeDate(date: Date): string {
  const diff = Date.now() - date.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return date.toLocaleDateString();
}

export function statusLabel(status: string): string {
  const map: Record<string, string> = {
    DRAFT: "Queued",
    AI_FORMATTING: "Formatting",
    SRS_CHECK: "Quality check",
    AWAITING_PHYSICIAN_REVIEW: "Physician review",
    PHYSICIAN_APPROVED: "Approved",
    AWAITING_RESEARCHER_PROOF: "Action needed — approve proof",
    AGENT_PREFILLING: "Preparing portal",
    CHECKPOINT: "Ready to submit",
    PHYSICIAN_SUBMITTING: "Submitting",
    SUBMITTED: "Submitted",
    REJECTED: "Rejected",
    ACCEPTED: "Accepted",
    TRANSFERRED: "Transferred",
  };
  return map[status] ?? status;
}
