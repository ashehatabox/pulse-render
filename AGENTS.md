# Working rules

- Work on branches and open pull requests. Never push or merge to `main`; Abdallah merges.
- `npm test` passes and the CI sample renders succeed before a PR is ready.
- Templates read only `window.__SPEC`; no network calls from a template except the pinned GSAP CDN.
- Never commit secrets, customer media or renders. Renders go to Pulse's storage, not this repo.
- On-screen text comes from the spec. Templates never add numbers, reviews or claims of their own.
- Keep the worker free of database keys: it talks to Pulse only through the signed manifest and callback.
