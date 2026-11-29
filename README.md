# @periscopiq/capacitor

Capacitor lifecycle adapter for the PeriscopIQ Web SDK. PeriscopIQ is privacy-first app
analytics: **Zero-ID** is the default mode (no identifier is read, stored or derived), and an
optional **Anonymous Cohort** mode exists server-side per app. This adapter supports Zero-ID only.

Documentation: https://docs.periscopiq.com

## Install

Not yet published to npm, and neither is its peer dependency `@periscopiq/web`. Install from source:

```sh
git clone https://github.com/periscopiq/periscopiq-capacitor
cd periscopiq-capacitor
npm ci && npm run build
npm pack   # then install the resulting tarball in your app
```

Once published: `npm install @capacitor/app @periscopiq/web @periscopiq/capacitor`.
`@capacitor/app` is used by the host application for lifecycle callbacks; it is not an SDK runtime dependency.

## Usage

```ts
import { App } from "@capacitor/app";
import { init, view, feature, event, value, flush, optOut, optIn } from "@periscopiq/web";
import { createCapacitorAnalytics } from "@periscopiq/capacitor";

init({ appId: "app_YOUR_APP_ID", ingestKey: "YOUR_PUBLIC_INGEST_KEY", appVersion: "1.0.0" });
const analytics = createCapacitorAnalytics({ view, feature, event, value, flush, optOut, optIn });
const stopObserving = await analytics.observeAppState(App);
// on teardown:
await stopObserving();
```

`observeAppState` flushes the Web SDK's in-memory buffer when the app goes to the background. The
adapter does not read native identifiers, request permissions or persist events; the app owns
any persistent opt-out preference. Background flush errors are passed to the optional
`onBackgroundFlushError` callback (the second argument to `createCapacitorAnalytics`); without a
callback, the adapter emits a generic diagnostic without logging error details.

## Store privacy labels (draft, pending legal review)

This adapter only wraps an initialized `@periscopiq/web` client and inherits its Zero-ID behavior;
it creates no context and no storage of its own. Its contribution to your store labels:

- **Apple App Privacy:** Product Interaction (plus Diagnostics only when enabled), Not Linked to
  You, not used for tracking.
- **Google Play Data safety** (when the host ships an Android/iOS wrapper): App activity → App
  interactions (plus Diagnostics when enabled), not shared, and no identifiers collected.

Details: https://docs.periscopiq.com/privacy/privacy-labels/ and
https://docs.periscopiq.com/privacy/google-play-data-safety/

## Development

```sh
npm ci
npm test   # builds and runs node:test
```

## Licence

MIT, see [LICENSE](LICENSE).
