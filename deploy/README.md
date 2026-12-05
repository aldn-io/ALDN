# Deploying

The site runs as one container in a Kubernetes cluster with arm64 nodes, namespace `aldn`:

| What | Where |
| --- | --- |
| Deployment and Service `web` | `deploy/k8s`, port 8080 → the container's 3000 |
| Image | `ghcr.io/aldn-io/aldn:main-<run>-<sha>`, built by CI |
| Inside the cluster | `http://web.aldn.svc.cluster.local:8080` |
| From a computer with kubectl | `kubectl port-forward -n aldn svc/web 8080`, then http://localhost:8080 |

The Service only answers inside the cluster. A proxy or tunnel points `aldn.io` at it.

```
push to main ─► GitHub: check ─► green ─► image (arm64) ─► smoke test ─► ghcr.io/aldn-io/aldn:main-<run>-<sha>
                                                                                │
next to the cluster, every minute: npm run k8s:follow ◄─────────────────────────┘
   a newer tag than the running one? its commit (git), then npm run k8s:deploy ─► rollout
```

- GitHub never reaches the cluster: the cluster's side pulls. No self-hosted runner, no
  credentials for the cluster in GitHub.
- On pull requests CI builds the same arm64 image and runs `scripts/smoke-test.sh` on it, without
  pushing. On main it does the same, then pushes.
- The old version keeps serving until the new one answers on `/version`. If the new one is not
  ready within 5 minutes, `k8s:deploy` puts the old one back (and `k8s:follow` tries again a minute
  later).
- The newest build always wins: to go back, push a revert.
- The site needs no secrets or run-time settings.

## Requirements

- Next to the cluster (a machine that reaches its API): `kubectl`, Node 24 and `git`. The `k8s:*`
  scripts use Node built-ins only, so a plain clone is enough (no `npm install`).
- A kubeconfig that may create the namespace and its Role, for the set-up below.

## Set up (once)

The commands act on kubectl's current context (`KUBE_CONTEXT` to pick another).

1. **Pull secret.** The cluster pulls the image with a GitHub token (classic) that has
   `read:packages` only. Pipe it in (secret `aldn/ghcr`):

   ```bash
   npm run k8s:ghcr < token-file
   ```

2. **Deployer account.** It may only update the site's Deployment and Service and follow the
   rollout, in `aldn` only, with no access to secrets. Its kubeconfig goes to the file given, readable
   by its owner only:

   ```bash
   npm run k8s:deployer -- ~/.kube/aldn-deployer
   ```

3. **Follower.** On the machine next to the cluster, a clone of this repository that can
   `git fetch` (the repository is public: an HTTPS clone is enough). Each rollout checks out the
   commit of the build it deploys, with its manifests and scripts. Every minute, from the clone:

   ```bash
   KUBECONFIG=~/.kube/aldn-deployer GHCR_TOKEN_FILE=token-file node scripts/k8s.mjs follow
   ```

   Run it with cron, a systemd timer, launchd's `StartInterval`… It prints nothing when there is
   nothing to roll out.

4. **Route.** Point the proxy or tunnel for `aldn.io` at `http://web.aldn.svc.cluster.local:8080`,
   with a TLS certificate that covers `aldn.io` itself (a `*.aldn.io` wildcard does not).
   Health checks use `/version`: `/` answers with a redirect to `/en` or `/fr`.

5. **Turn the image job on.**

   ```bash
   gh variable set DEPLOY --body true -R aldn-io/ALDN
   ```

   The next push to main builds and pushes an image; the follower rolls it out about a minute
   later.

## Which build runs

```bash
curl -s https://aldn.io/version
```

```json
{"image":"ghcr.io/aldn-io/aldn:main-<run>-<sha>","commit":"…","deployedAt":"2026-…Z"}
```

CI gives the image and the commit to the image when it builds it. `k8s:deploy` stamps the rollout
time on the pod (annotation `aldn/deployed-at`, so each run rolls the pods). Unknown values are
`null`.

## By hand

`npm run k8s:deploy -- main-<run>-<sha>` rolls out any image CI built (a rollback, with the
follower stopped first, or it rolls forward again). Without a tag it applies `deploy/k8s` again
with the running image.

## Remove

`kubectl delete namespace aldn`, the follower (its scheduled job, clone and token file), and
`gh variable delete DEPLOY -R aldn-io/ALDN`.
