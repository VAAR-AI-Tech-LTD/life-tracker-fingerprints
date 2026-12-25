# Life Tracker — published fingerprints

Life Tracker encrypts your entries on your device, so nobody else can read them — as long as the app you are using is the genuine one. A changed version could capture your passphrase as you type it.

Every release of Life Tracker has a **fingerprint**: a SHA-256 code worked out from every file your browser downloads from the app (scripts, styles, fonts, the offline page and icons). Change one byte and the fingerprint changes completely.

This repository is the public record of those fingerprints. It is kept separate from the app's hosting, so a change to the app can't also change this list.

- **[FINGERPRINTS.md](FINGERPRINTS.md)** — one line per release, newest first.
- The app's privacy page (`/privacy`) shows the fingerprint of the version it is running. If it matches a line here, you're using a version we released.

## Check every file yourself

Needs [Node.js](https://nodejs.org) 18 or later. No other software.

```sh
node verify-fingerprint.mjs https://life-tracker.sunil-cf9.workers.dev <fingerprint from FINGERPRINTS.md>
```

It downloads the site's file list and every file on it, recomputes each file's SHA-256 and the fingerprint, and compares it with the one you give.

- Exit 0, "✓": every file matches the published fingerprint.
- Exit 1, "✗": something doesn't match. Don't enter your passphrase; email privacy@vaaraitechltd.com.
- Exit 2: you didn't give a published fingerprint, so it only prints what the site claims.

**What this doesn't cover:** the short page the server puts together to load those files, and its small start-up script.

Life Tracker is provided by VAAR AI & TECH LTD (company number 17464142), 71-75 Shelton Street, Covent Garden, London WC2H 9JQ.
