# Deploying with litehouse — guide for AI agents

litehouse runs apps on one server the user owns and serves each at
`https://<app>.<domain>` with HTTPS. Each app's `/data` directory is backed
up to S3 every night. The server never compiles anything. There are two ways
to get a build onto it:

- **Ship (no GitHub):** the app's git repo lives on litehouse. You build
  the program where you are (a cloud session, a laptop) and `lh ship`
  pushes the commit, uploads the build and deploys it. Section "Ship
  without GitHub" below. Prefer this in a cloud session.
- **GitHub Actions:** GitHub builds a Docker image and pushes it to GHCR,
  and the server pulls it. Sections 1 to 5.

You drive it with the `lh` CLI (or its MCP server, `lh mcp serve`). Every
command is non-interactive. Read commands take `--json`, and exit codes mean
something: 0 is success, anything else is a failure you should read.

This guide is also built into the CLI: `lh agent-guide` prints the version
that matches the installed `lh`.

## Rules

- **Never ask for, print, or commit the admin token.** The user connects the
  CLI themselves (`lh connect …`), or the environment provides
  `LITEHOUSE_URL` and `LITEHOUSE_TOKEN`. If `lh doctor` reports no server
  connection, stop and ask the user to run `lh connect`. Don't ask them to
  paste the token into the chat.
- **Don't write deploy tokens into files.** `lh create` stores the app's
  deploy token as a GitHub Actions secret on its own.
- **Ask the user before you run** `lh delete`, `lh restore`, or
  `lh create --rotate-token` on an app that already exists. They're
  destructive or they replace secrets.
- **After every `git push` to a GitHub-deployed app, confirm with
  `--sha`.** Run
  `lh deploys <app> --wait --sha HEAD`. Without `--sha`, you wait on the
  newest deploy, which right after a push is still the *previous* one, so
  you'd see its old result.

## Ship without GitHub

Every app has a git repo on litehouse at `https://admin.<domain>/git/<app>.git`
(backed up to S3 on every push). `lh ship <app>`, run at the repo root:

1. refuses a dirty tree (unless `--allow-dirty`) and a commit that doesn't
   contain the server's `main` (shipping it would drop work),
2. runs `[check] command` from `litehouse.toml` (the app's tests) and
   stops if it fails, before anything is pushed or built,
3. pushes `HEAD` to that repo (to `refs/litehouse/ships/<sha>`, plus your
   branch if you're on one other than `main`),
4. runs `[build] command` with `sh -c`, with `LITEHOUSE_SHA` and
   `LITEHOUSE_OUT` (the absolute `[build] out` dir, default `dist`) set,
5. packs that dir as `/app`, uploads it, and the server runs it on a small
   base image (no `docker build`, no registry),
6. waits for the deploy and exits 0 only if it succeeded. The server calls
   a deploy a success only once the new version is healthy (otherwise it
   puts the previous version back), and then moves `main` to the commit.

See "Checks, main and rollback" below for what each guard does.

### Access from a cloud session

With the remote MCP connector, call `ship_access {app_name}` (add
`create: true` for a brand-new app). It returns a token that only works for
that app's repo and builds, expires in 8 hours (at most 24), and the
commands to run:

```sh
curl -fsSL https://admin.<domain>/install-cli.sh | sh   # the server serves its own lh
export LITEHOUSE_URL=https://admin.<domain>
export LITEHOUSE_TOKEN=<token from ship_access>
lh repo clone <app>         # or, in an existing checkout: lh repo remote <app>
```

Keep the token in the environment: don't write it into files or commit it.
`lh` is git's credential helper for the server, so the token never lands in
a URL or `.git/config`. With the admin token (after `lh connect`),
`lh ship-token <app>` mints the same token, and `lh create <app> --no-github`
registers a new app with no repo on GitHub.

### The litehouse repo is the app's only home

Once an app ships this way, its litehouse repo is the source of truth, and
there's no GitHub copy to keep in step. `lh repo clone` names the remote
`origin`, and `lh repo remote <app>` repoints an existing `origin` (say, an
old GitHub checkout) at litehouse, drops any extra push URLs, and fetches.
So plain `git pull` and `git push` talk to litehouse.

A session that starts with no checkout (a Claude project with no GitHub
repo attached) begins like this:

1. `ship_access {app_name}`, run its `setup` lines, then `lh repo clone
   <app>` and `cd <app>`. Read the app's `CLAUDE.md`.
2. Work on a branch; `git push origin <branch>` saves it. The server
   refuses a push to `main`.
3. To deploy, run `lh ship <app>` from your branch (or from a local `main`
   with your commits). It runs the checks, ships, and once the deploy is
   healthy the server fast-forwards `main` to your commit. Afterwards
   `git fetch origin` shows it; `git checkout main && git merge --ff-only
   origin/main` brings a local `main` up.

There are no pull requests or CI on litehouse: the app's `[check]` command
is its CI, and `lh ship` runs it in your session. The token expires after 8
hours; call `ship_access` again for a new one. If git prints `expected 'acknowledgments', received
'packfile'` on push, it's harmless (`git -c push.negotiate=false push`
avoids it).

### `litehouse.toml`

```toml
[check]                      # read by lh ship; must pass before anything ships
command = "cargo test"       # sh -c at the repo root; several steps: "a && b"

[build]                      # read by lh ship on your machine
command = "scripts/build.sh" # must leave the program in $LITEHOUSE_OUT
out = "dist"                 # packed as /app

[run]                        # read by the server, from the pushed commit
command = ["/app/myapp", "serve"]   # exec form; the program must be under /app/
port = 8080                  # listens on 0.0.0.0
# base = "gcr.io/distroless/cc-debian12"   # the default (glibc 2.36, CA certs, no shell)
# user = "10001"             # default: the base image's (root on distroless)
# udp_ports = [7882]         # rare: UDP ports published on the server as is
```

- **Build a static binary.** For Rust: `rustup target add
  x86_64-unknown-linux-musl`, `apt-get install -y musl-tools` when a crate
  compiles C (bundled SQLite, ring), then
  `CC_x86_64_unknown_linux_musl=musl-gcc cargo build --release --target
  x86_64-unknown-linux-musl`. A glibc binary built on a newer distro fails
  on the base image; `lh ship` warns about a dynamic binary.
- **Keep it small.** Set `strip = true` in `[profile.release]`; `lh ship`
  warns about an unstripped binary. Embed static assets or put them in
  `out` next to the program.
- Everything under "What the app must look like" applies except the
  Dockerfile: env vars come from `lh env`, data lives in `/data`.
- **Raw ports (rare).** `udp_ports` does what `EXPOSE <port>/udp` does in a
  Dockerfile. Extra TCP ports are opened with `lh env <app>
  LITEHOUSE_PUBLISH_TCP_PORTS 7881`, as for any app. Two apps can't publish
  the same port: the second one's deploy fails and rolls back.
- The last 3 builds stay on the server and the last 10 in S3, so a
  rollback never rebuilds: `lh deploy <app> --image
  litehouse-artifact/<app>:<sha>`. `GET /api/apps/<app>/artifacts` lists
  them.

Other flags: `--skip-build` (ship what's already in `out`), `--no-push`,
`--no-deploy` (upload only). There is no flag to skip the checks.

### Checks, main and rollback

Three guards keep a broken change from going live or getting lost. The
checks run in your session (a Claude cloud session, a laptop), never on
the litehouse server.

- **Checks before shipping.** `[check] command` is the app's test suite
  (tests, lints, a frontend build: whatever should block a bad deploy). `lh
  ship` runs it first and ships nothing if it fails. When a commit's
  `litehouse.toml` has a `[check]`, the server refuses a deploying upload
  that doesn't say the checks passed (an old `lh`, a hand-rolled `curl`).
  An app with no `[check]` still ships, with a warning: add one. Don't
  weaken or delete a test to get a ship through; fix the code, or ask the
  user.
- **`main` moves only through a ship.** A `git push` that moves or deletes
  `main` is refused by the server, for every token, admin included
  (creating `main` in an empty repo, as `lh repo import` does, is fine).
  `lh ship` pushes to `refs/litehouse/ships/<sha>`, and the server
  fast-forwards `main` after a healthy deploy. A commit that doesn't
  contain `main` is refused (409) before it deploys: `git fetch origin &&
  git merge origin/main` (or rebase), then ship again. So `main` is always
  code that passed its checks and ran, and two sessions can't overwrite
  each other's work.
- **Automatic rollback.** After starting the new version, the server waits
  up to 60 seconds for it to be healthy: the container keeps running and
  its port accepts connections, or `GET` of its health check path (`lh
  health-check set <app> /healthz`) answers 2xx or 3xx. If it doesn't, the
  server puts the previous image back and the deploy fails with the reason
  and the last lines of the log (`lh deploys <app>`). This applies to every
  deploy, GitHub ones included. Per app: `lh env <app>
  LITEHOUSE_HEALTH_TIMEOUT_SECS 180` for a slow starter,
  `LITEHOUSE_HEALTH_CHECK off` for an app that doesn't listen on its port.
  A rollback doesn't undo database migrations the new version ran, so keep
  migrations backward compatible.

What's still trust: the server can't see your checks run, so it takes
`lh ship`'s word that they passed. An image rollback (`lh deploy <app>
--image ...`) doesn't run checks or move `main`.

### Moving an app off GitHub Actions

1. Record the deployed image (`lh deploys <app> --json`) for a rollback,
   and run a backup.
2. In a full checkout (`git fetch --unshallow` first if it's shallow),
   `lh repo import <app> --from <path to the checkout>` copies every branch
   and tag, then `lh repo remote <app>` points `origin` at litehouse.
3. Add `litehouse.toml` and a build script that reproduces what the
   Dockerfile built. Carry over the Dockerfile's `ENV` values with
   `lh env` (only those the app doesn't already default), and set `user`
   to the Dockerfile's `USER` so files it wrote under `/data` stay
   writable and rolling back to the old image still works.
4. Delete `.github/workflows/litehouse-deploy.yml`. Keep the Dockerfile if
   a rollback to the old image might be wanted. Move what the old GitHub
   CI ran (tests, lints) into `[check] command`.
5. Commit on `main` and `lh ship <app>`, then check the app (section 5).
   Roll back with `lh deploy <app> --image <old image>` if it's wrong.
6. Say in the app's `CLAUDE.md` that its repo lives on litehouse and
   deploys with `lh ship`. GitHub gets no more pushes: its copy is frozen
   (archive it when the user says so). Ask the user before rotating the
   old deploy hook token.

## 1. Preflight

```sh
lh --version                # not found? install it (below), or ask the user to
lh doctor --app <app>       # checks every prerequisite; fix each FAIL, then re-run
```

Install the CLI with no root access. It lands in `~/.local/bin`. Releases ship a linux/x86_64 binary only; on any other platform (e.g. macOS) build it with `cargo install --locked --git https://github.com/danbruder/litehouse litehouse`:

```sh
curl -fsSL https://raw.githubusercontent.com/danbruder/litehouse/main/install-cli.sh | sh
```

`lh doctor` checks four things:

- **The server connection and admin token.**
- **A GitHub token with the `repo` and `workflow` scopes.** It's taken from
  `$GITHUB_TOKEN`, `gh auth token`, or `lh github login`. `workflow` is
  required because `lh create` commits a workflow file. If it's missing, the
  user runs `gh auth refresh -h github.com -s workflow`. That command is
  interactive, so ask them.
- **An `origin` remote that points at github.com.**
- **A `Dockerfile` at the repo root, and the port it `EXPOSE`s.**

## 2. What the app must look like

| Requirement | Details |
|---|---|
| `Dockerfile` at the repo root | The workflow runs `docker build .` on GitHub Actions for the server's platform. `lh doctor` shows it, e.g. `linux/amd64`. |
| Listen on `0.0.0.0:<port>` and `EXPOSE <port>` | HTTPS traffic goes to the lowest `EXPOSE`d TCP port, or 3000 if there's none. Binding to `localhost` makes the app unreachable. |
| Persistent data only under `/data` | `/data` is a volume that survives deploys and restarts. Everything else in the container is thrown away on each deploy and on the nightly restart. |
| SQLite in `/data` | Use `/data/app.db` (an empty one is created for you). Every `*.db`, `*.sqlite` and `*.sqlite3` under `/data` is snapshotted nightly with `VACUUM INTO`. Other files in `/data` go into the same nightly tarball. |
| Uploads and large files in `$LITEHOUSE_BLOB_PATH` | Set to `/data/blobs`. Each file there is uploaded to S3 once, never re-uploaded. |
| Objects in S3 via `$LITEHOUSE_STORAGE_URL` (optional) | When the server has S3 configured, the app can store objects in litehouse's bucket under its own namespace, without S3 credentials. See "Object storage" below. |
| Fit in 256 MB of RAM | That's the default limit. Raise it with `lh env <app> LITEHOUSE_MEMORY_LIMIT_MB 512`. |
| Raw TCP or UDP ports (rare) | Only for protocols that can't go through HTTPS, such as WebRTC media. `EXPOSE <port>/udp` publishes a UDP port on the server as is (without a Dockerfile: `udp_ports` in `litehouse.toml`). TCP is opt-in: `lh env <app> LITEHOUSE_PUBLISH_TCP_PORTS 7881` (comma-separated), then `lh restart <app>`. These ports skip Caddy, HTTPS and the firewall. |
| Configuration through env vars | `lh env <app> KEY VALUE`, then `lh restart <app>`. Env changes apply to the next container start. |
| App name is a DNS label | 1–63 lowercase letters, digits and hyphens. It becomes the subdomain. |

The volume is chowned to the image's `USER`, so a non-root user can write
`/data`.

A minimal Dockerfile, as a shape to adapt:

```dockerfile
FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
ENV PORT=8080 DATABASE_PATH=/data/app.db
EXPOSE 8080
CMD ["node", "server.js"]
```

An optional health check lets Caddy route around a container that's
starting up: `lh health-check set <app> /healthz`.

### Object storage

Every app container gets `LITEHOUSE_STORAGE_URL`
(`http://litehouse-server:3030/api/storage`) and its own
`LITEHOUSE_STORAGE_TOKEN`. Send the token as `Authorization: Bearer
$LITEHOUSE_STORAGE_TOKEN`. Objects live in the server's S3 bucket under
`storage/<app>/`, apart from backups, and are never pruned or restored by
litehouse: S3 is their only copy.

| Request | Does |
|---|---|
| `PUT $LITEHOUSE_STORAGE_URL/objects/<key>` | Uploads the request body, sent through the server. Pass `Content-Type` to keep it. |
| `GET $LITEHOUSE_STORAGE_URL/objects/<key>` | Downloads the object, or 404. |
| `DELETE $LITEHOUSE_STORAGE_URL/objects/<key>` | Deletes it. Returns 204 even if it was already gone. |
| `GET $LITEHOUSE_STORAGE_URL/objects?prefix=<p>` | Returns `{"objects": [{"key", "size", "last_modified"}]}` with app-relative keys. |
| `POST $LITEHOUSE_STORAGE_URL/presign` | Body `{"key", "method": "PUT"\|"GET"\|"DELETE", "expires_in_secs"?, "content_type"?}`. Returns `{"url", "method", "headers", ...}`: a URL that goes straight to S3, for large files or browser uploads. Send the returned `headers` with it. Expiry defaults to 3600 seconds, at most 7 days. |

Keys are relative paths like `avatars/42.png`: no leading or trailing `/`,
no `//`, `.` or `..` segments, at most 1024 bytes. The API returns 503
until the server has S3 configured (`lh config s3 set`).

```sh
curl -X PUT -H "Authorization: Bearer $LITEHOUSE_STORAGE_TOKEN" \
  -H "Content-Type: image/png" --data-binary @42.png \
  "$LITEHOUSE_STORAGE_URL/objects/avatars/42.png"
```

## 3. First deploy

```sh
# 1. The Dockerfile must already be on the default branch (main or master),
#    because creating the app triggers a build straight away.
git add -A && git commit -m "Add Dockerfile" && git push

# 2. Register the app. This commits .github/workflows/litehouse-deploy.yml
#    to the repo on GitHub, sets the LITEHOUSE_DEPLOY_TOKEN secret, and
#    that commit triggers the first build.
lh create <app> --repo <owner>/<repo> --json

# 3. Get the workflow commit lh create just made, then wait for its deploy.
git pull --ff-only
lh deploys <app> --wait --sha HEAD --timeout 900
```

The workflow only runs on pushes to `main` or `master`.

## 4. Every deploy after that

```sh
git push
lh deploys <app> --wait --sha HEAD --timeout 900
```

| Exit | Meaning | What to do |
|---|---|---|
| 0 | The deploy for that commit succeeded and the app is live. | Check it (step 5). |
| 1, "Deploy … failed" | The image was pulled but the container didn't start or run. | `lh logs <app> -l 200`, fix, push again. The previous version keeps serving if the pull itself failed. |
| 1, "GitHub Actions run … failed" | The image build (or the call to the deploy hook) failed on GitHub. | `gh run view <id> --log-failed`. The run id is in the message. |
| 2 | Timed out: no deploy for that commit showed up, or it's still running. | `gh run list --workflow litehouse-deploy.yml`. Check that you pushed to `main`/`master` and that the workflow file exists. |

To ship an image you built yourself, skipping GitHub Actions:
`lh deploy <app> --image <ref> --sha <sha>`.

## 5. Verify

```sh
lh status <app>
curl -fsS https://<app>.<domain>/     # the first request may take a few seconds while the certificate is issued
lh logs <app> -l 100
```

## Other operations

| Task | Command |
|---|---|
| Set or remove an env var | `lh env <app> KEY VALUE` / `lh env <app> KEY "" --delete`, then `lh restart <app>` |
| Logs | `lh logs <app> -l 200` (`-f` follows; don't use it in non-interactive runs) |
| Deploy history | `lh deploys <app> --json` |
| Custom domain | `lh domain add <app> example.com` (point its DNS at the server first) |
| Backups | `lh backup status --json`; `lh backup run` backs up now |
| Stop, start, restart | `lh stop <app>`, `lh start <app>`, `lh restart <app>` |
| Every app | `lh status` |

## MCP

Register the MCP server with Claude Code (the same works for any MCP client):

```sh
claude mcp add litehouse -- lh mcp serve
```

It uses the same connection as the CLI: `lh connect` or `LITEHOUSE_URL`
and `LITEHOUSE_TOKEN`. The tools match the commands above: `create_app`,
`list_deploys`, `deploy`, `logs`, `env_set`, `env_list` (keys only unless `reveal: true`), `app_status`, `list_apps`,
`start_app`, `stop_app`, `delete_app`, the `*_domain` tools, `backup_status`,
`run_backup`, `server_health` (the server's health & security checklist,
also `lh server-health`), `ship_access` (see "Ship without GitHub"), and `agent_guide`, which returns this guide. After a push,
call `list_deploys` with `wait: true` and `sha: "HEAD"`. It returns an
error result unless that commit's deploy succeeded.

### Remote MCP

The server also speaks MCP over HTTP at `https://admin.<domain>/mcp`, for
clients that can't run `lh` locally: claude.ai, the Claude desktop and
mobile apps (as a custom connector), and Claude Code cloud sessions. The
admin UI's settings page has copy-ready snippets.

- Hosted Claude apps sign in with OAuth. A person approves once on a
  consent page by signing in with their dashboard account (full or
  read-only access) and can revoke the connection from settings. Rotating
  the admin token, or deleting the account that approved it, revokes it.
- Claude Code can use OAuth too (`claude mcp add --transport http litehouse
  <url>`, then `/mcp` to sign in), or send the admin token as
  `--header "Authorization: Bearer $LITEHOUSE_TOKEN"`.

Remote differences: `sha` must be the full hex commit sha (the server
can't resolve `HEAD`), and `list_deploys` waits at most 120s per call, so
call it again while the deploy is still in progress.

`create_app` works remotely with the **server's** GitHub token instead of
yours: `lh config github set --token <PAT>` (classic PAT with `repo` +
`workflow`, or a fine-grained token with Contents, Secrets and Workflows
read/write on the repos). Without one, the server reuses the GHCR token
(`lh config ghcr set`) if it has those scopes too. Pass `app_name`
and `repo` (`owner/name` or a github.com URL). The server checks the repo
exists and has a root `Dockerfile` (a missing one is a `warnings` entry),
sets `LITEHOUSE_DEPLOY_TOKEN`, and commits the deploy workflow to the
default branch. That commit starts the first build: wait on it with
`list_deploys` `{wait: true, sha: <commit_sha>}` from the result. A
private repo makes a private image, so the server also needs a GHCR read
token (`lh config ghcr set`). The deploy token is never returned over MCP;
if GitHub setup fails after the app is created, fix the token and call
`create_app` again with `rotate_token: true`.
