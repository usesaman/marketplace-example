# saman marketplace example

A complete **repository of apps for saman**. Copy it, replace the apps, publish it, and add its URL under
**Marketplace → Repositories** in saman. No server is needed: the repository is static files.

The format is defined in [extension-sdk](../extension-sdk) (manifest, repository index, package, signing).

```
repository.config.json    who you are and your public signing key (you edit this)
apps/<name>/              one folder per app: manifest.json, icon, ui/, wasm/ ...
releases/                 built packages (.samanext), written by the build
repository.json          the index saman reads, written by the build, never edited by hand
scripts/build.mjs        pack, hash, sign, write repository.json
scripts/verify.mjs       check the result the way an instance does
.github/workflows/       builds on every tag and publishes with GitHub Pages
```

Three apps are included: `hello-panel` (a `ui` app with an issue panel, no server), `ui-kit` (a page with every
component of the SDK's UI kit) and `issue-echo` (an `http` app). The two with pages look like saman because they
ship the kit: `npm run sync-ui` copies it from `extension-sdk` into each app's `ui/` folder.

The demo key has been rotated once: the first releases are signed with the retired key, the newer ones with
`example-2026-12`. Both stay in `repository.config.json`, which is how a rotation looks.

## Make your own repository

1. **Copy this folder** into a new Git repository (also copy or check out `extension-sdk` next to it, or set
   `SAMAN_EXT_SCHEMAS` to its `schemas/` folder).
2. **Create a signing key** and keep the private half secret:

   ```sh
   openssl genpkey -algorithm ed25519 -out my-repo-key.pem        # never commit; *.pem is git-ignored
   node -e "const c=require('crypto');const k=c.createPublicKey(c.createPrivateKey(require('fs').readFileSync('my-repo-key.pem')));console.log(k.export({type:'spki',format:'der'}).subarray(-32).toString('base64'))"
   ```

   Put the printed base64 value into `repository.config.json` as `publicKey`, and set your own `id`, `name`,
   `maintainer` and a key `id` such as `myname-2026`. The keys in this example belong to its maintainer, who keeps the private half
   outside the repository: you can verify the repository, but only they can sign new releases for it. Replace them
   with yours.

   The releases in `releases/` and `repository.json` are signed with those keys, so after you swap the
   key `npm run verify` fails with "signature does not verify". Delete them and let the build make them again with
   your key: `rm -rf repository.json releases`. (Do this before your first real release; a published version is
   never rebuilt, so later it would mean a new version number.)
   On macOS the system `openssl` may lack Ed25519; use Homebrew's, or Node: `crypto.generateKeyPairSync('ed25519')`.
3. **Add your app** as `apps/<name>/` with a `manifest.json` ([manifest reference](../extension-sdk/docs/manifest.md)).
   Pick an `id` you own, such as `com.yourname.tracker`. It can never change.
4. **Build and check**:

   ```sh
   npm install
   SAMAN_EXT_SIGNING_KEY_FILE=./my-repo-key.pem npm run build
   npm run verify
   ```

   The build packs every app, signs each **new** version and rewrites `repository.json`. A version that is already
   in `repository.json` is never rebuilt: to ship a change, raise `version` in the app's manifest.
5. **Publish** the folder so that `repository.json` is reachable over `https`. With the included workflow:
   commit `repository.json`, `releases/` and `apps/`, enable GitHub Pages with source "GitHub Actions", then push a
   tag (`git tag v1 && git push --tags`). The workflow only **verifies** what you committed and publishes it; the
   signing key stays on your machine and never reaches CI.
6. **Add it in saman**: Marketplace → Repositories → Add → the URL of `repository.json`. saman shows your key's
   fingerprint; tell your users the same fingerprint somewhere else (your README, your site) so they can compare it.

## Adding or updating an app

- New app: add `apps/<name>/`, build, commit `repository.json` and `releases/`, publish.
- New version: raise `version`, build. Old releases stay in the index so instances can roll back deliberately.
- Withdraw a version from new installs: set `"yanked": true` on its release in `repository.json`.
- Stop a bad package everywhere: add its hash to `revoked` in `repository.config.json` and rebuild. Instances that
  read the index disable it.

## Ground rules

- **The private key never enters the repository, a build log or a manifest.** The scripts read it only from the
  environment or a file you name, and `.gitignore` excludes `*.pem`.
- Users cannot tell your apps are safe from the signature; they decide from the scopes you declare. Ask only for
  what the app needs and give each scope an honest reason.
- Publish a security contact in `maintainer.contact`.
