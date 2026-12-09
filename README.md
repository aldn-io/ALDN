# ALDN

The home page for [aldn.io](https://aldn.io): a list of projects on top of a Game of Life grid. "ALDN" is spelled in live cells and starts paused. Clicking the logo starts it and reveals the controls (Play/Pause, Step, Reset, Random). From then on the logo is just cells. Click or drag anywhere on the grid to draw.

Built with Next.js 16 (App Router) and TypeScript.

The page is in English and French. `/` redirects to `/en` or `/fr` from the browser's `Accept-Language` header (English when neither matches), and a switch in the header links to the other language.

## Run it

Needs Node 24 (see `.nvmrc`).

```bash
npm install
npm run dev
```

Then open http://localhost:3000 (it redirects to `/en` or `/fr`).

| Command | Does |
| --- | --- |
| `npm run dev` | Dev server on :3000 |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no emit |
| `npm test` | Vitest unit tests |
| `npm run k8s:*` | Deploy commands, see [deploy/README.md](deploy/README.md) |

## Where things are

- `src/content/site.ts`: tagline, links and the project list, with text in both languages. Edit this to add a project.
- `src/i18n/`: the supported languages and header matching (`config.ts`, tests in `config.test.ts`) and the interface text (`dictionaries.ts`). To add a language, add it to `locales` and give it a dictionary (TypeScript flags any missing text). The header switch links to one other language, so a third language needs a menu there.
- `src/proxy.ts`: sends paths without a language prefix to the best match. It skips `/version`, `/_next` and files such as `/icon.svg`.
- `src/app/[lang]/`: the layout and page, built once per language.
- `src/lib/life.ts`: the Game of Life grid and the 5×7 pixel font (tests in `life.test.ts`).
- `src/components/LifeHome.tsx`: the page: canvas, controls, project cards.
- `src/app/version/route.ts`: `GET /version` returns `image`, `commit` and `deployedAt` from `APP_IMAGE`, `APP_COMMIT` and `APP_DEPLOYED_AT`, read per request.

## Deploying

CI (`.github/workflows/ci.yml`) runs lint, typecheck, tests and a build on every pull request and push. It also builds the arm64 container image (`Dockerfile`) and smoke-tests it (`scripts/smoke-test.sh`). On main, once the repository variable `DEPLOY` is `true`, it pushes the image to GHCR. A follower next to the Kubernetes cluster picks up each new image and rolls it out. See [deploy/README.md](deploy/README.md).

`NEXT_OUTPUT=standalone npm run build` produces `.next/standalone`, which the image runs. Without the variable, the build is a normal Next.js build.

Point health checks at `/version`: `/` answers with a redirect, not a 200.

## License

The code is under the [PolyForm Noncommercial License 1.0.0](LICENSE): you can read, use and change it for any non-commercial purpose, but not for commercial use.

If you use it, please credit Antonin Laudon ([aldn.io](https://aldn.io)).

The logo and the texts on the page are all rights reserved.
