# pwai.dev

[Browse Pete Wai’s research projects](https://pwai.dev/). These personal AI-generated projects are unofficial. Verify information against original sources.

The homepage is a static, newest-first project index. It uses system fonts, original SVG drawings and automatic light and dark colors. It requires no client-side JavaScript.

Read [AGENTS.md](AGENTS.md) for the publication workflow and the [pwai-editorial skill](.agents/skills/pwai-editorial/SKILL.md) for the default design. Each eligible publication gets one reviewed entry. GitHub Pages serves the committed root of `main`.

```sh
mise trust
mise install
mise exec -- npm ci
mise exec -- npm run discover
mise exec -- npm run images
mise exec -- npm run build
mise exec -- npm run check -- --discovery
mise exec -- npm run check -- --live
mise exec -- npm test
mise exec -- npm run preview
```

Preview at http://127.0.0.1:4173. Discovery writes an ignored report for manual review. Authored records live in `data/catalog.json`. New publications require a reviewed screenshot in `sources/screenshots/` for provenance. Those records are public in this repository and excluded from the homepage. The image build copies the original drawings from `sources/illustrations/` to content-addressed URLs. Release records live in `maintenance/`.
