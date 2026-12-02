# Findings Log

Dated, append-only. Every entry is something an agent (or Karthik) found during development that wasn't obvious from the SRS or the code alone -- a gap, a bug, a contradiction, or a new fact worth not losing. Newest at the bottom. Add a new entry under the same format; don't edit or delete older ones.

---

### 2026-11-04 -- dbt `accepted_values` test syntax changed direction

**What was found:** The project's `accepted_values` schema tests were originally written as a bare key (`accepted_values:` directly followed by `values: [...]`). The installed dbt version started emitting a deprecation warning on that form.

**Source:** Running `dbt test` during routine pipeline work.

**Resolution:** Rewrote every `accepted_values` test across `staging/_schema.yml`, `intermediate/_schema.yml`, and `marts/_schema.yml` to nest the value list under `arguments:` instead, clearing the warning. Commit `95cbee6`.

**Why this is in the log, not just in a commit:** Prompt collection entries written at the time (`14-dbt-schema-tests.md`, originally written in prompt 23's "known issues" section) stated the *opposite* direction was correct -- that `arguments:` nesting was the invalid form. That contradiction sat in the repo undetected for weeks until Karthik caught it on 2026-12-01 (see that entry below). Lesson: a fix that isn't cross-checked against every place it's documented can leave a landmine for the next person who reads the older doc first.

---

### 2026-11-05 -- NASA POWER ingestion didn't preserve partial progress (SRS Use Case 2 gap)

**What was found:** While running a deliberate SRS-compliance pass (executing Use Cases 1-8 against the real system, not just reading the SRS), `fetch_nasa_power.py` crashed the entire ingestion run on a single failed grid-point request, discarding every point already fetched that run. The SRS's Use Case 2 precondition names "the GBIF or NASA POWER API is slow, rate-limiting, or times out" explicitly for *both* data sources, and its postcondition requires keeping data already collected -- `fetch_gbif.py` already did this per-year; `fetch_nasa_power.py` did not.

**Source:** SRS compliance pass -- deliberately testing each use case's failure path against the real pipeline, not assuming the SRS was already satisfied.

**Resolution:** Refactored `fetch_nasa_power.py` into a `run()` function that writes each grid point's rows as soon as they're fetched and catches `requests.RequestException` per point instead of letting it crash the whole run. Commit `bbf2c5f`. Pytest coverage added the same day proving the fix (commit `bc9ff2c`), so the fix can't silently regress.

---

### 2026-11-05 -- Two live deployment bugs only surfaced once actually deployed

**What was found:** (1) `NEXT_PUBLIC_API_BASE_URL` is inlined into the Next.js frontend at **build** time, not request time -- setting it in Vercel after a build had already run did nothing until a fresh deploy. (2) `ALLOWED_ORIGINS` on the API host failed CORS silently when set with a trailing slash, because a browser's `Origin` header never has one.

**Source:** Testing the actually-deployed site end to end, not just a local dev environment -- neither bug reproduces with `localhost:3000` talking to `localhost:8000`.

**Resolution:** Both documented in `prompts/25-deployment-prep-and-live-fixes.md` and in this log so a future redeploy (or a new teammate) doesn't lose an afternoon to either one again.

---

### 2026-12-01 -- Prompt 23's own "known issues" section was backwards

**What was found:** The prompt collection's execution guide (at the time, prompt 23) told a rebuilder to *remove* `arguments:` nesting from `accepted_values` tests as "the fix" for a dbt YAML error -- the exact opposite of the real fix from 2026-11-04 (above). Following the guide literally, today, would reintroduce a deprecation warning the project already cleared.

**Source:** Karthik reported "the complete implementation prompt is not right" after reviewing it for his presentation.

**Resolution:** Corrected in place. See the entry above for the actual correct direction.

---

### 2026-12-01 -- Prompt 23 only covered the original 22-prompt build, not the project as it actually exists

**What was found:** Six new prompts (CI, ingestion reliability, deployment, the warming-trend feature, the dashboard layout update) had been added to the `prompts/` folder, but the execution guide's own execution order, verification steps, and smoke test still only walked through the original 01-22 -- it had no idea the later work existed.

**Source:** Same report as above; reviewing the guide in full surfaced this as a second, separate problem from the backwards dbt-syntax issue.

**Resolution:** Extended the guide's execution order, verification steps, final smoke test, and known issues to cover all of it.

---

### 2026-12-01 -- The execution guide was numbered into the middle of the pack, not the end

**What was found:** Karthik asked directly: "shouldn't prompt 23 be the last prompt or the first?" The guide's whole content is a synthesis of every component prompt before it (an execution order literally listing "do 1-2, then 3, then 4-5..."), so it has to come after everything it references -- which is exactly where it sat when the pack had only 23 prompts total. Adding six more prompts afterward without renumbering stranded the guide in the middle, describing prompts that came *after* it numerically.

**Source:** Karthik's direct question, prompted by reviewing the prompt list.

**Resolution:** Renumbered the back half of the collection so the guide is prompt 29 (now genuinely last) and the six added prompts fill 23-28 in its place. Every cross-reference inside the guide and in `00-prompt-collection-summary.md` was updated to match. `git mv` used throughout so file history was preserved through the renames.

---

### 2026-12-01 -- This directory itself didn't exist; findings were being reported in chat and then lost

**What was found:** Karthik pointed out that this project had no dedicated place to durably archive things an agent discovers mid-development (a requirement gap, a bug, new information) -- they'd get reported once in conversation and then nowhere else, meaning a future session (or a different person) would have no way to know they'd already been found and resolved. He described having set this pattern up deliberately on a previous project and wanting it followed here too, as standing practice, not a one-off.

**Source:** Direct instruction from Karthik.

**Resolution:** Created this `context/` directory (`README.md`, this log, `srs-use-cases-and-nfrs.md`, `verification-and-ground-truth.md`), and backfilled it with every real finding from this project's history that was previously only documented in commit messages, the prompt collection, or conversation. Going forward, any new finding gets both reported in chat **and** appended here.

---

### 2026-12-01 -- The project's actual ground truth / test oracle, made explicit

**What was found:** Karthik was asked (in a presentation Q&A, per his account) how the computed range-shift centroids were verified as correct -- not just internally consistent (which pytest/dbt test already cover) but actually correct relative to reality. His answer: the data-engineering steps themselves were checked with print-statement instrumentation plus direct inspection of the DuckDB/Postgres tables, but the deeper question -- do these specific centroid shifts correspond to real, independently observed bird range expansion -- was checked against published scientific literature (Audubon / Christmas Bird Count climate studies documenting the same species' real northward range expansion; see `REPORT_NOTES.md`'s species-selection rationale), not against anything the code could check on its own.

**Source:** Karthik relaying a presentation Q&A exchange.

**Resolution:** Written up properly in `verification-and-ground-truth.md` rather than left only as a verbal answer, since this is exactly the kind of project fact ("what's our test oracle") that's easy to explain once and then forget to write down.

---

### 2026-12-02 -- Acceptance-test writeup stated a stale number, caught while rendering it to PDF

**What was found:** The UC7 acceptance-test writeup's narrative said the Range Shift card read "34.0 km, NW" at Step 2, but the actual screenshot (`03-species-selected-results.jpg`) shows "29.4 km, NW" -- the dashboard's count-up animation for that stat was still mid-transition when the earlier draft of the writeup was worded, or the screenshot was taken a beat after the number had moved. The Regional Warming figure (0.70°C) was checked the same way and does match its screenshot (`04-map-both-centroids.jpg`), so only the one number was wrong.

**Source:** Visually re-verifying every screenshot against its caption while converting the writeup into a submission-ready PDF (`Acceptance_Testcase_Execution.pdf`) for the final archive.

**Resolution:** Corrected "34.0 km" to "29.4 km" in `acceptance-test-writeup.md` and in the PDF build script, then re-rendered and re-checked the PDF page by page. **Not yet fixed:** the presentation deck (slide 9) and the standalone speaker-notes PDF both still say "thirty-four kilometer" / "34.0 km" -- flagged to Karthik rather than changed silently, since he may have already rehearsed with that number.
