---
name: pwai-editorial
description: Design and review the pwai.dev project index, its project rows and original SVG illustrations. Use for homepage UI, copy hierarchy, responsive behavior and artwork in this repository.
---

# pwai.dev editorial design

Readers come here to choose a project. Open with Pete Wai’s identity and a direct heading. Keep the full disclaimer visible before the ordered list. Preserve the published URLs, dates and chronological order. See AGENTS.md for publication boundaries and the review procedure.

- Use a single reading column up to 920px wide. Separate rows with fine rules. Give each project a linked serif title, a date, one useful sentence in system sans and a small drawing. The title link covers the row. Keep the date and explanation outside its accessible name.
- Lead with the material a visitor can read or explore. Avoid slogans, repeated labels, promotional introductions, badges, overlays and extra navigation. Leave authentic homepage screenshots in the source records.
- Build with the local HTML and CSS templates. Reuse the existing paper, ink and rust variables, generous line height, visible focus rings and native light and dark themes. Keep every action available without scripts or hover.
- Draw a distinct, recognizable object for each project in a self-contained SVG. Compare two originals and use the palette and subjects in data/art-direction.json. Work on a 128-unit square with 2–3 unit ink strokes, intentional negative space and a single rust focal point. Check the silhouette at 64px and 112px in both themes. Avoid lettering, stock icons and official insignia.
- Review the actual reading order and first screen in the browser. At 390 × 844 at least two complete titles should be visible. On narrower screens or with large text, let titles take a full line. Keep links easy to tap and give the artwork explicit dimensions. Run the release checks in AGENTS.md.

Design references include the editorial typography of [Minimalist UI](https://github.com/Leonxlnx/taste-skill-classics), [USWDS collections](https://designsystem.digital.gov/components/collection/) and [Impeccable’s review practices](https://github.com/pbakaus/impeccable). The local templates and instructions define the site.
