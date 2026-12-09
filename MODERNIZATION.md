# Running this fork on current Node.js

This is Marc's personal fork of Frontity, for learning projects against the WordPress REST API. Nothing here is published to npm.

The upstream [frontity/frontity](https://github.com/frontity/frontity) repository is archived. Its last release (`frontity` 1.17.2 / `@frontity/core` 1.16.0, 2022) is React 17 and webpack 4, and it fails on Node 17+ with OpenSSL `error:0308010C:digital envelope routines::unsupported` ([frontity/frontity#942](https://github.com/frontity/frontity/issues/942)). That error comes from webpack 4's MD4 hash. This fork starts from `beta`, which already moved to React 18.2 and webpack 5, so the OpenSSL workaround (`NODE_OPTIONS=--openssl-legacy-provider`) is not required.

## Versions tested

| Tool | Version | Result |
| --- | --- | --- |
| Node.js | 22.23.5 (npm 10.9.9) | `npm ci`, unit tests, dev server, `frontity build` + `frontity serve` for `projects/mars-theme` |
| Node.js | 24.23.0 (npm 11.21.3) | `npm ci`, unit tests, dev server, and `frontity build` for `projects/mars-theme-ts` |
| React | 18.2.0 | Already on `beta` |
| webpack | 5.75.0 | Already on `beta` |

Node 18 and 20 were not part of this pass. `package.json` sets `"engines": { "node": ">=22" }`. `.nvmrc` is `22`.

GitHub Actions on the modernization pull request passed unit tests on Node 22 and 24, CLI filesystem end-to-end tests on Ubuntu, macOS, and Windows, and CLI Docker tests on `node:22-alpine` and `node:24-alpine`.

## Install

From the repository root:

```bash
nvm use          # Node 22 if you use nvm
npm ci
```

`npm ci` runs the `prepare` script, `lerna bootstrap --hoist`. That links the packages and builds `frontity`, `@frontity/core`, `@frontity/file-settings`, and `babel-plugin-frontity` (their `prepublish` scripts). Do not pass `--ignore-scripts`. This was run with npm 10.9.9 (Node 22) and npm 11.21.3 (Node 24). npm 11 warns that the `core-js-pure` and `husky` install scripts are not on an `allowScripts` list; those scripts still ran. A later npm may require `npm install-scripts approve` for them.

Lerna 3.22 is still the installer. It works on npm 10. A warning during bootstrap is expected: `@frontity/core` wants `@loadable/component@^5.15.2` and the hoisted copy is `^5.14.1`.

## Unit tests

```bash
npm run test:ci
```

That clears the Jest cache and runs `test:ci` in every package that defines it (24 packages). The suite passes on Node 22 and Node 24, including the package-config test that `mock-fs` can no longer satisfy (see below).

`npm test` is the same Lerna run without clearing the Jest cache.

## Sample project

`projects/mars-theme` is the sample. It uses the local `@frontity/wp-source`, `@frontity/mars-theme`, `@frontity/tiny-router`, and `@frontity/html2react` packages. The default WordPress origin is the public demo `https://test.frontity.org` (not a client site). `state.source.url` is the site origin. Frontity adds `/wp-json` itself.

Dev server:

```bash
cd projects/mars-theme
npx frontity dev --port 3000 --dont-open-browser
```

Open `http://localhost:3000/` for the post list and a post link such as `http://localhost:3000/2016/the-beauties-of-gullfoss/` for a single post. Both are server-rendered by `@frontity/wp-source`.

Production build and serve:

```bash
cd projects/mars-theme
npx frontity build
npx frontity serve --port 3000
```

`projects/mars-theme-ts` is the same sample with a TypeScript `frontity.settings.ts`. `projects/twentytwenty-theme` is the other starter.

### Local WordPress (LocalWP)

Point the sample at the site URL LocalWP shows (the origin only):

```bash
cd projects/mars-theme
WORDPRESS_URL=http://localhost:10008 npx frontity dev --dont-open-browser
```

Replace `http://localhost:10008` with the LocalWP site URL. Do not append `/wp-json`. The same variable works for `npx frontity build` and for `projects/mars-theme-ts`.

LocalWP checklist:

- Settings → Permalinks → “Post name”, so routes look like `/2024/hello-world/`.
- Confirm `http://localhost:10008/wp-json/wp/v2/posts` returns JSON in a browser.
- The Node server fetches the REST API during SSR, so the first HTML response does not need CORS. Client-side navigation fetches WordPress from the browser. Allow the Frontity origin, for example in a small plugin or theme `functions.php`:

```php
add_action('rest_api_init', function () {
  remove_filter('rest_pre_serve_request', 'rest_send_cors_headers');
  add_filter('rest_pre_serve_request', function ($value) {
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: GET, OPTIONS');
    header('Access-Control-Allow-Credentials: true');
    return $value;
  });
}, 15);
```

Use a specific origin instead of `*` if the site is not local-only.

## What changed and why

- **Package config test.** `readConfigurationsFromConfigFiles` loads `frontity.config.js` with a dynamic `import()`. The unit test built that file with `mock-fs`. On Node 22, Jest reads the import through `fs`, and `mock-fs` 4.14 does not intercept that read (`ENOENT`). The test now writes a real temp file. The symlink tests still use `mock-fs`, and those still pass.
- **`WORDPRESS_URL`.** The three in-repo projects read `process.env.WORDPRESS_URL` before falling back to `https://test.frontity.org`, so a LocalWP site does not require a committed settings edit.
- **Engines and `.nvmrc`.** The repo declares Node `>=22`.
- **CI.** Unit tests run on Node 22 and 24. Workflows no longer pin Node 16 or `actions/checkout@v1` / `actions/cache@v1` (those action runtimes are rejected on current GitHub runners). The CLI Docker matrix uses `22-alpine` and `24-alpine` instead of `10-alpine`. The release workflow is pinned to `changesets/action@v1` and Node 22. It still publishes on a push to `master`; this work does not publish anything.
- **Eslint workflow.** It runs `npx eslint` on `packages` and `projects` (skipping `build/` and `dist/`) instead of `tinovyatkin/action-eslint@v1`. That command currently reports about 220 pre-existing problems, mostly JSDoc rules, so the workflow step is `continue-on-error` and is not a merge gate. Files touched here are clean.

No dependency versions were changed, and `package-lock.json` is the `beta` lockfile. Install and the dev server already succeed on webpack 5.

## Security

`npm audit` on this lockfile reports 170 advisories (12 low, 77 moderate, 64 high, 17 critical). They were not “fixed” here. A same-major bump does not clear several of the critical ones, because the advisory ranges still include the newest releases of those majors:

| Package | Installed | Why it matters |
| --- | --- | --- |
| `webpack` | 5.75.0 | Dev and production bundler. Advisories include cross-realm object access and a DOM-clobbering XSS in `AutoPublicPathRuntimeModule`. The audited range covers webpack 5 through 5.104.0. |
| `koa` | 2.13.4 | Server. Advisories include a ReDoS, an open redirect, XSS in `ctx.redirect()`, and host-header injection. The audited range is `<=2.16.3`. |
| `express` | 4.18.2 | Used beside Koa. Redirect XSS and open-redirect advisories. The audited range includes 4.22.x and early 5.x. |
| `tar` | 6.1.12 | The CLI extracts `npm pack` tarballs in `frontity create`. Multiple path-traversal and parser DoS advisories. The audited range is `<=8.0.1`. |
| `path-to-regexp` | 3.2.0 | `@frontity/wp-source` routing. ReDoS advisories cover 3.2.0. |
| `node-fetch` | 2.6.7 | Pinned exactly in `frontity` and `@frontity/wp-source`. Not reported by the current audit. |

`lodash` is already 4.17.21. Do not run `npm audit fix --force`; it proposes breaking upgrades across Jest, Lerna, and the bundler.

These packages are part of the dev server and the CLI. Fine for a local learning project. Do not expose this server to the public internet until those advisories are re-checked.

## Still broken or untested

Startup on Node 22 prints warnings and continues:

- `DEP0137` Closing a `FileHandle` on garbage collection.
- `DEP0180` `fs.Stats` constructor is deprecated.
- `DEP0060` `util._extend` (from Lerna while running tests).
- `Browserslist: caniuse-lite is outdated`.
- TypeScript `getMutableClone` / `createNodeArray` deprecations from the Jest/ts-jest transform.

`frontity create` still scaffolds a project from packages published on npm in 2022 (`npm pack @frontity/mars-theme`, then `npm install`). Those published packages are the webpack 4 line, not this fork. Use `projects/mars-theme` in this repo instead of `npx frontity create`.

Not run in this environment, and not treated as part of the Node 22 bar:

- **Cypress e2e** (`e2e/`, `.github/workflows/e2e-gh-actions.yml`, `e2e-bs-dev.yml`). Cypress 6.8.0, chromedriver 89, and a WordPress 6.0/6.1 fixture. `cd e2e && npm ci` fails on Node 22 because `fibers` builds with `node-gyp` 5 and throws `Cannot assign to read only property 'cflags'`. Cypress 6 also does not drive a current Chrome. The GitHub Actions Cypress workflow is `workflow_dispatch` only so it does not fail pull requests. BrowserStack jobs need secrets this fork does not have. Treat that suite as obsolete until Cypress and the WordPress fixture are replaced.
- **Selenium / BrowserStack** workflows. Same constraint.
- **CLI Docker e2e.** Needs Docker. The workflow now builds `node:22-alpine` and `node:24-alpine`. It was not executed here.
- **CLI filesystem e2e** (`packages/frontity` `test:cli-e2e:filesystem`). It runs `frontity create` against the public npm registry. Not used to prove this monorepo.
- **Lighthouse workflow.** Deploys the starters to Vercel with `NOW_TOKEN`. The production bundles compiled on CI; Vercel then exited with `option requires argument: --token` because this fork has no token. The job is skipped unless `NOW_TOKEN` is set.
- **Release workflow.** Still configured to `npx changeset publish` on `master`. Do not run it.

## Next steps

1. Re-check `koa`, `express`, `tar`, `webpack`, and `path-to-regexp` when an advisory actually lands past the versions above. Prefer a targeted bump over `npm audit fix --force`.
2. Replace the Cypress 6 / BrowserStack jobs with a small test that boots `projects/mars-theme` against a WordPress container and checks one list URL and one post URL.
3. Teach `frontity create` to link this fork (or generate `file:` dependencies) so new projects do not install the 2022 npm releases.
4. Move off Lerna 3 `bootstrap` onto npm workspaces once the hoisted `@loadable/component` mismatch and the `prepare` script are ready to change.
5. Refresh `caniuse-lite`, then plan a Jest 29 / TypeScript 5 upgrade only if the deprecation warnings start failing the process.
