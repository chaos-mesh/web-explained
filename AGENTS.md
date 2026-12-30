# web-explained

Keep this SvelteKit playground static. Simulate faults in the browser and never apply the generated YAML to a cluster.

## Development

- Use the Node.js and pnpm versions in `package.json`. Run `pnpm install --frozen-lockfile`, then `pnpm dev`.
- Run `pnpm check`, `pnpm lint` and `pnpm test`. Keep Vitest tests beside the code they cover.
- For UI changes, check desktop and mobile layouts in English and Simplified Chinese. Verify playback, seeking and shared links.

## Lessons

- In `src/lib/lab/`, add scenarios to `experiments.ts`, `schedules.ts` or `workflows.ts`. Define controls and shared URL parameters in `settings.ts`.
- Keep `selection.ts` and `manifest.ts` consistent. Check YAML against the [Chaos Mesh v2.8.10 CRDs](https://github.com/chaos-mesh/chaos-mesh/tree/v2.8.10/config/crd/bases).
- Model fault windows in `timeline.ts` and outcomes in `simulation.ts`. Use the same samples for diagrams, metrics and events. Keep the five lesson steps in `guide.ts`.
- Update `src/lib/diagrams/` and `src/lib/i18n/`. Add a 1200 × 630 English preview at `static/share/<lesson-id>.png`.

## Static build

Run `pnpm build` and inspect the result with `pnpm preview`. Serve `build/` with directory indexes enabled.

Netlify sets `PUBLIC_SITE_URL` from its primary `URL` in `netlify.toml`. For other hosts, set it to the site origin before building to generate absolute canonical and social preview URLs, a sitemap and its entry in `robots.txt`.

## Commits, pull requests, and changelog

- Summarize the main change in a short commit subject. Omit the body unless the reason needs explanation.
- In PR descriptions, briefly explain the problem and what changed. Include only essential technical details and any required validation summary. Leave debugging history, local test details, commands, and logs out of the PR.
- Keep changelog entries short. Focus on user-visible changes and essential compatibility or upgrade notes. For changes merged via PRs, end each entry with Markdown links to all relevant PRs.
