#!/usr/bin/env bash
# Continuous investigation / evolution loop.
# Runs eval:investigate every 5 minutes for up to 3 hours (36 iterations).
# Stops early on severe score regression (exit 2 from investigate-loop).
# Safe to interrupt with Ctrl+C.
#
# Usage:
#   ./scripts/evolve-loop.sh
#   npm run eval:evolve

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

INTERVAL_SEC="${EVOLVE_INTERVAL_SEC:-300}"   # 5 minutes
MAX_ITERATIONS="${EVOLVE_MAX_ITERATIONS:-36}" # 3 hours @ 5 min
LOG_DIR="$ROOT/evals/reports/evolve-logs"
mkdir -p "$LOG_DIR"

STAMP="$(date +%Y%m%d-%H%M%S)"
LOG_FILE="$LOG_DIR/evolve-${STAMP}.log"
STATE_FILE="$LOG_DIR/evolve-${STAMP}.state"

STOP_REQUESTED=0

on_interrupt() {
  STOP_REQUESTED=1
  echo ""
  echo "[$(date -u +%Y-%m-%dT%H:%M:%SZ)] Interrupted (Ctrl+C) — finishing current iteration then exiting." | tee -a "$LOG_FILE"
}

trap on_interrupt INT TERM

log() {
  echo "[$(date -u +%Y-%m-%dT%H:%M:%SZ)] $*" | tee -a "$LOG_FILE"
}

log "═══ Evolve loop starting ═══"
log "Root: $ROOT"
log "Interval: ${INTERVAL_SEC}s | Max iterations: ${MAX_ITERATIONS}"
log "Log: $LOG_FILE"

FIRST_SCORE=""
BEST_SCORE=""
LAST_SCORE=""
EXIT_REASON="completed"

for ((i = 1; i <= MAX_ITERATIONS; i++)); do
  if [[ "$STOP_REQUESTED" -eq 1 ]]; then
    EXIT_REASON="interrupted"
    break
  fi

  log "── Iteration ${i}/${MAX_ITERATIONS} ──"
  ITER_START=$(date +%s)
  ITER_EXIT=0

  set +e
  npm run eval:investigate >>"$LOG_FILE" 2>&1
  ITER_EXIT=$?
  set -e

  LATEST="$ROOT/evals/reports/investigate-latest.json"
  SCORE="n/a"
  REGRESSION="false"
  if [[ -f "$LATEST" ]]; then
    SCORE=$(LATEST_JSON="$LATEST" node -e 'const j=require(process.env.LATEST_JSON); process.stdout.write(String(j.overallScore ?? ""))' 2>/dev/null || echo "n/a")
    REGRESSION=$(LATEST_JSON="$LATEST" node -e 'const j=require(process.env.LATEST_JSON); process.stdout.write(String(!!j.regression))' 2>/dev/null || echo "false")
  fi

  if [[ -n "$SCORE" && "$SCORE" != "n/a" ]]; then
    if [[ -z "$FIRST_SCORE" ]]; then FIRST_SCORE="$SCORE"; fi
    LAST_SCORE="$SCORE"
    if [[ -z "$BEST_SCORE" ]]; then
      BEST_SCORE="$SCORE"
    else
      BEST_SCORE=$(A="$BEST_SCORE" B="$SCORE" node -e 'process.stdout.write(String(Math.max(Number(process.env.A), Number(process.env.B))))')
    fi
  fi

  {
    echo "iteration=$i"
    echo "exit=$ITER_EXIT"
    echo "overall=$SCORE"
    echo "regression=$REGRESSION"
    echo "first=$FIRST_SCORE"
    echo "best=$BEST_SCORE"
    echo "last=$LAST_SCORE"
  } >"$STATE_FILE"

  log "Iteration ${i} done (exit=${ITER_EXIT}, overall=${SCORE}, regression=${REGRESSION})"

  if [[ "$ITER_EXIT" -eq 2 || "$REGRESSION" == "true" ]]; then
    log "STOP: severe regression detected (investigate exit=${ITER_EXIT})."
    EXIT_REASON="regression"
    break
  fi

  if [[ "$i" -ge "$MAX_ITERATIONS" ]]; then
    EXIT_REASON="completed"
    break
  fi

  if [[ "$STOP_REQUESTED" -eq 1 ]]; then
    EXIT_REASON="interrupted"
    break
  fi

  ITER_END=$(date +%s)
  ELAPSED=$((ITER_END - ITER_START))
  SLEEP_FOR=$((INTERVAL_SEC - ELAPSED))
  if [[ "$SLEEP_FOR" -lt 0 ]]; then SLEEP_FOR=0; fi

  log "Sleeping ${SLEEP_FOR}s until next iteration (Ctrl+C to stop)…"

  # Interruptible sleep
  SECONDS_LEFT=$SLEEP_FOR
  while [[ "$SECONDS_LEFT" -gt 0 ]]; do
    if [[ "$STOP_REQUESTED" -eq 1 ]]; then
      EXIT_REASON="interrupted"
      break 2
    fi
    CHUNK=5
    if [[ "$SECONDS_LEFT" -lt "$CHUNK" ]]; then CHUNK=$SECONDS_LEFT; fi
    sleep "$CHUNK"
    SECONDS_LEFT=$((SECONDS_LEFT - CHUNK))
  done
done

log "═══ Evolve loop finished ═══"
log "Reason: $EXIT_REASON"
log "Iterations run: ${i:-0}/${MAX_ITERATIONS}"
log "First overall: ${FIRST_SCORE:-n/a}"
log "Best overall:  ${BEST_SCORE:-n/a}"
log "Last overall:  ${LAST_SCORE:-n/a}"
log "State: $STATE_FILE"

case "$EXIT_REASON" in
  regression) exit 2 ;;
  interrupted) exit 130 ;;
  *) exit 0 ;;
esac
