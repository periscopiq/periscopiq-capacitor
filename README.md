# Capacitor adapter

Initialize `@periscopiq/web` in the Capacitor WebView, then pass its API to
`createCapacitorAnalytics`. `observeAppState` connects the Capacitor App plugin to the Web SDK's
in-memory flush; call the returned disposer during teardown. The adapter does not read native
identifiers, request permissions or persist events. The app owns persistent opt-out preferences.
