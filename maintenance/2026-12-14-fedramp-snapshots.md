# FedRAMP Marketplace snapshots, December 14, 2026

Pages target [pwai.dev/fedramp-snapshots/](https://pwai.dev/fedramp-snapshots/). This is a standalone page in the existing account site. The catalog and existing project links are unchanged. Raw data stays in ignored output and the public links point to the pinned GitHub files.

Rechecked all six 18F snapshots from an independent fetch of [master](https://github.com/18F/fedramp-data/tree/fd8481918f0af9457d4fb43236499739967adccf). The remote HEAD pointed to updated-schema from 2016. For each cutoff the first subsequent commit on master directly followed the selected commit, which had the same tree as its parent. That parent changed data/data.json. The archived files matched the Git versions byte for byte. Recounting statuses and impact levels reproduced the CSV without changes.

- Queried GitHub before 00:00 UTC on each April 1 and October 1 from 2020 through 2026. Used 18F/fedramp-data on master through 2022, GSA/marketplace-fedramp-gov-data on main from April 2023 through April 2026 and FedRAMP/marketplace-fedramp-gov-data on main for October 2026. GSA first published in February 2023 and retired the repository in May 2026.
- Checked the selected commits against Git history and the first subsequent commit’s parent. Verified the last change to each data file and matched file bytes to Git blob IDs. See data/marketplace.json for the pins. The original October 2026 class analysis was superseded by the Marketplace-only revision below.
- Rebuild with `mise exec -- node scripts/marketplace.mjs`. This downloads any missing files into ignored output/fedramp-snapshots/json. Run again with `--check` to compare the generated page and CSV. For an offline copy, run `(cd output && zip -q -9 -FS fedramp-snapshots.zip fedramp-snapshots/index.html fedramp-snapshots/summary.csv fedramp-snapshots/json/20??-??-01.json)`.
- Two builds matched by SHA-256. All 42 external links in the page and CSV returned HTTP 200. Recounted all 14 snapshots independently from the ZIP and tested its relative links. Catalog checks passed with --discovery (fresh discovery identical to discovery-2026-12-13-readability.json) and --live, as did all seven npm tests and git diff --check.
- Reviewed the local archive in the in-app browser at 320, 360, 390, 768, 1024 and 1440 pixels in light and dark. Checked full reading order, keyboard focus in both directions, skip link, class disclosure, a GitHub commit link, 200% text at 360 and JavaScript disabled. Pinned Lighthouse mobile measured 100 performance, 100 accessibility and zero CLS. These are local measurements only.

## Repository history

Added a linked timeline after [the initial deployment](https://api.github.com/repos/pete-wai/pete-wai.github.io/deployments/8542169105/statuses). First full export means the earliest JSON listing with service names, statuses and impact levels. The dates determine which source to use when publication periods overlap.

- 18F’s June 8 and June 15, 2016 JSON lacked service names. The [June 16 export](https://github.com/18F/fedramp-data/commit/d8c156126ab8d8b7a82382037df9aaffbdd14c5b) had 86 rows, including one without a package ID. Verified its merge on master that day and the first data/data.json on June 23.
- GSA’s initial data.json was a single newline. The [February 15, 2023 export](https://github.com/GSA/marketplace-fedramp-gov-data/commit/64dad974aa311e48f67210b4f2c564bef2d61779) contained 387 populated product IDs and 612 blank rows. [FedRAMP’s April 14, 2026 export](https://github.com/FedRAMP/marketplace-fedramp-gov-data/commit/97b65897709b6891141d48284324774de28799e6) contained 640 products. GSA retired its repository on May 19.
- Verified 46 external links, all 16 file hashes, deterministic builds, ZIP integrity, unchanged snapshot markup and CSV, catalog discovery and live checks, seven tests and git diff checks. Tested the shortcut and table at six widths in both themes, 200% text and without scripts. Mobile Lighthouse measured 100 performance, 100 accessibility and zero CLS on loopback.

## Homepage link

The [repository history deployment](https://api.github.com/repos/pete-wai/pete-wai.github.io/deployments/8542283842/statuses) succeeded at 16:56:07 UTC. Verified the live archive, CSV, JSON links and mobile history shortcut. Added a direct link below the homepage disclaimer because the archive lives in this repository. All four independently deployed catalog entries retain their dates and artwork.

Fresh discovery matched discovery-2026-12-13-readability.json. Validated SVGs, compared two builds, checked archive generation, ran the discovery and live checks, passed seven tests and checked the diff. Estimated homepage transfer was 13,965 bytes. Tested the local homepage at 320, 360, 390, 768, 1024 and 1440 CSS pixels in both themes, including order, image loading and overflow. Tested 200% text at 360, Tab, Shift-Tab, visible focus, skip navigation and opening the new link with JavaScript disabled. Pinned Lighthouse mobile measured 100 performance, 100 accessibility and zero CLS on loopback.

## October 2026 counts from the Marketplace export

[Homepage deployment](https://api.github.com/repos/pete-wai/pete-wai.github.io/deployments/8542464711/statuses) succeeded at 17:02:59 UTC. Verified the live homepage link to all 14 snapshots.

The revised October summary uses only Products from the pinned data.json. All 662 package IDs are distinct. The 533 authorized services count once as certified. The archive groups LI-SaaS, Low and 20x Low as Class B (66), Moderate and 20x Moderate as Class C (373), and High as Class D (94). Classes are derived for display. The CSV uses mutually exclusive impact and class fields. Earlier counts did not change.

Verified 14 Git blob hashes, two deterministic builds, the ZIP with only 14 dated JSONs plus HTML and CSV, and an independent recount from the ZIP. Eight tests passed along with catalog discovery and live checks. Checked six viewport widths with both themes and expanded the grouping explanation by keyboard. Local mobile Lighthouse measured 100 performance, 100 accessibility and zero CLS.
