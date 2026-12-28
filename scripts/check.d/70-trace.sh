#!/usr/bin/env bash
# Stage 70: traceability (quality goal 1): stories with status "fertig" need a test per AK.
# Requires the end marker of trace.sh, so an aborted run (e.g. failing grep) never counts as green.
source "$(dirname "$0")/lib/common.sh"
trace_out=$(bash scripts/trace.sh) || { echo "$trace_out"; fail "Rückverfolgbarkeit: fertige Story mit ungetesteten AK oder Abbruch"; }
echo "$trace_out"
case "$trace_out" in
  *"trace-ende: "*) ;;
  *) fail "Rückverfolgbarkeit: trace.sh lief nicht bis zum Ende (Endemarker fehlt)" ;;
esac
