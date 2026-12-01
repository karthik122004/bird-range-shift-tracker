# Context Archive

This directory exists for one reason: **so that nothing an AI agent discovers while working on this project gets used once and then lost.**

What belongs here:
- A finding that the SRS itself was wrong, ambiguous, or incomplete in some way -- an agent should report this in chat **and** write it down here, not just quietly work around it.
- A piece of information picked up while building or testing (a real bug, a library's version-specific behavior, a deployment gotcha) that a future session -- human or AI -- would otherwise have to re-discover from scratch.
- The project's actual verification approach, and whatever ground truth / test oracle the computed results are checked against, since "did it work" has to have an answer that outlives any one conversation.

What does **not** belong here: step-by-step build instructions (that's `prompts/`), the original planning-time pitch and 10-week build plan (that's the root `README.md`), or private day-to-day scratch notes (that's the gitignored `REPORT_NOTES.md`).

## The rule, for every future agentic session working on this repo

When you find something -- an SRS gap, a bug, a requirement that turned out to mean something different once real data hit it, a new piece of information from testing or from a conversation -- **report it to Karthik in chat, and add a dated entry to `findings-log.md`.** Using a finding once and moving on without writing it down is exactly the failure mode this directory exists to prevent. This folder is append-only in spirit: add to `findings-log.md`, don't rewrite or delete its history.

## Files here

- **`findings-log.md`** -- a dated, append-only log of every requirement gap, bug, or new piece of information discovered during development, and how it was resolved.
- **`srs-use-cases-and-nfrs.md`** -- the actual SRS use cases (1-8) and non-functional requirements (1-4), verbatim, so a future session can check behavior against the real requirements without needing the original PDF.
- **`verification-and-ground-truth.md`** -- how the system's correctness was actually checked, including what ground truth / test oracle the computed range-shift numbers were checked against, beyond pytest/dbt test passing.
