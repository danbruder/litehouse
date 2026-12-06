# litehouse admin dashboard (Elm)

The admin UI (the dashboard at `/`, an app's page `/apps/:name`, its deploy
detail `/apps/:name/deploys/:id`, `/backups`, `/health` and `/settings`) is
an Elm app talking to litehouse's JSON API (`src/api.rs`, the same one the
`lh` CLI and MCP server use). Only `/login` (and the OAuth consent page) are
server-rendered Askama HTML. Every admin path is served the same HTML shell
(`spa_shell` in `src/ui.rs`), and the Elm app routes on `location.pathname`.

## Build and ship

The server never builds anything. The compiled app is committed:

```bash
scripts/build-frontend.sh          # elm make --optimize -> src/ui/app.js
scripts/build-frontend.sh --debug  # with Elm's debugger, local only
(cd frontend && elm-test)
git add src/ui/app.js
```

`cargo build` embeds `src/ui/app.js` and the hand-written stylesheet
`src/ui/app.css` with `include_str!`; it never runs Elm. CI rebuilds the app
and fails when the committed `app.js` is stale. The server gzips `app.js`
once and serves it compressed (about 100 KB instead of 500).

Locally, the first visit to `/login` asks for the admin token your `lh serve`
printed on first boot and creates an account; after that sign in with the
password (`litehouse_session` cookie).

You need Elm 0.19.1 and elm-test (`npm install -g elm@0.19.1-6
elm-test@0.19.1-revision16`). `scripts/elm-packages.sh` puts the Elm packages
in `~/.elm` by git clone, because Elm's own zipball downloads are refused in
the cloud sandbox and flaky in CI.

## Developing

Run the server (`cargo run -- serve`, or `LITEHOUSE_LOCAL_DEV=1`) and rebuild
with `scripts/build-frontend.sh` after each edit: a debug server still embeds
the files at compile time, so restart it too. Without a server (a cloud
session can't reach the real one), use a mock: serve `SPA_SHELL` from
`src/ui.rs`, `/assets/app.js` and `/assets/app.css` from `src/ui/`, and fake
JSON for each `/api/...` call `src/Api.elm` makes. Drive it with Playwright,
block `fonts.googleapis.com`, and use `waitUntil: "domcontentloaded"`.

Check every UI change at 390px wide as well as desktop. dan uses this from
his phone.

## Layout

- `src/Main.elm`: routing, the top bar and phone tab bar, toasts, the theme,
  and a cache of visited pages (reopening one shows it at once and refreshes
  in the background). Pages poll only while the browser tab is visible.
- `src/Page.elm`: what pages share with the frame. A page's `update`
  returns `(Model, Cmd Msg, Out)`; `Out` asks the frame for a toast, a
  navigation, a clipboard copy, or the login page (any 401).
- `src/Pages/*.elm`: one module per page. `src/Logs.elm` is the live log
  tail (app tab and deploy page).
- `src/Api.elm`: every endpoint, its types and decoders.
- `src/Ui.elm`, `src/Icon.elm`, `src/Chart.elm`, `src/Resources.elm`,
  `src/Beacon.elm` (the lighthouse): shared views.
- `src/Format.elm`, `src/Metrics.elm`: times, sizes, CPU buckets. Tested in
  `tests/`.
- Ports (in the shell's inline script): `out` with `{kind: "copy", text}`
  and `{kind: "theme", value}`.

## Design

Warm "harbor fog" light theme and "night sea" dark theme (`data-theme` on
`<html>`, saved in `localStorage.theme`), one amber lamp color, Bricolage
Grotesque and Figtree. Motion follows Up and Poppy: pages rise in, rows
stagger (`Ui.stagger` sets `--i`), presses spring, segmented controls slide,
the lighthouse sweeps its beam (flashing red when an app is down). Everything
animated switches off under `prefers-reduced-motion`.

Mobile first: 44px tap targets and 16px inputs under 768px, a bottom tab bar,
the app page split into tabs (`?tab=overview|deploys|logs|backups|settings`).
Things that are hard to undo take two taps (`Ui.confirm`) or typing the name
(deleting an app).

## Auth

The app never touches a token. The browser sends the HttpOnly session cookie
set by `/login`; on a 401 the app goes to `/login`. `GET /api/me` says who is
signed in, and the Settings page manages accounts (`/api/users`).

## SPA-only endpoints

Kept apart from the CLI-facing ones so their JSON can change with the UI:
`/api/apps/summary`, `/api/apps/:name/summary`, `/api/apps/:name/metrics`,
`/api/apps/:name/restart`, `/api/apps/:name/backups`,
`/api/apps/:name/rollback`, `/api/backups/catalog`, `/api/metrics/server`,
`/api/server/info`, `/api/server/health`. Deploy detail has no endpoint of
its own: it finds the deploy in the app's deploy list.
