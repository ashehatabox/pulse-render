# Working rules

- Work on branches and open pull requests. Never push or merge to `main`; Abdallah merges.
- `npm test` (the quick tests) passes before a PR is ready. The full CI sample renders cost about 22 Actions minutes each, so they run only when Abdallah asks: he adds the `render-samples` label or uses Run workflow. Don't add that label yourself.
- Templates read only `window.__SPEC`; no network calls from a template except the pinned GSAP CDN.
- Never commit secrets, customer media or renders. Renders go to Pulse's storage, not this repo.
- On-screen text comes from the spec. Templates never add numbers, reviews or claims of their own.
- Keep the worker free of database keys: it talks to Pulse only through the signed manifest and callback.
