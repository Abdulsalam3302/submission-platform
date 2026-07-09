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
    DRAFT: "Package ready (queued)",
    AI_FORMATTING: "Formatting",
    SRS_CHECK: "Quality check",
    AWAITING_PHYSICIAN_REVIEW: "Ready for your review",
    PHYSICIAN_APPROVED: "Approved — run portal prep",
    AWAITING_RESEARCHER_PROOF: "Action needed — approve package",
    AGENT_PREFILLING: "Preparing portal",
    CHECKPOINT: "Ready for final submit",
    PHYSICIAN_SUBMITTING: "Submitting",
    SUBMITTED: "Submitted",
    REJECTED: "Rejected",
    ACCEPTED: "Accepted",
    TRANSFERRED: "Transferred",
  };
  return map[status] ?? status;
}
