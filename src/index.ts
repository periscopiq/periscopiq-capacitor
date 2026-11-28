export type EventOptions = { ts?: number; params?: Record<string, string | number | boolean> };

export type WebAnalytics = {
  view(name: string, options?: EventOptions): void;
  feature(name: string, options?: EventOptions): void;
  event(name: string, options?: EventOptions): void;
  value(name: string, value: number, options?: EventOptions & { unit?: string }): void;
  flush(): Promise<void>;
  optOut(): void;
  optIn(): void;
};

export type CapacitorAppState = {
  addListener(
    eventName: "appStateChange",
    listener: (state: { isActive: boolean }) => void,
  ): Promise<{ remove(): Promise<void> }>;
};

export function createCapacitorAnalytics(client: WebAnalytics) {
  return {
    view: client.view.bind(client),
    feature: client.feature.bind(client),
    event: client.event.bind(client),
    value: client.value.bind(client),
    flush: client.flush.bind(client),
    optOut: client.optOut.bind(client),
    optIn: client.optIn.bind(client),
    async observeAppState(app: CapacitorAppState): Promise<() => Promise<void>> {
      const subscription = await app.addListener("appStateChange", ({ isActive }) => {
        if (!isActive) void client.flush();
      });
      return () => subscription.remove();
    },
  };
}
