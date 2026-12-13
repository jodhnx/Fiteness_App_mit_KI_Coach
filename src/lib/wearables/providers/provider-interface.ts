/**
 * Contract for a later importer. Phase 1 has no Health Auto Export client.
 * Transport (HEALTH_AUTO_EXPORT) and origin (APPLE_HEALTH / ZEPP) stay separate.
 */

export type WearableTransport =
  | "HEALTH_AUTO_EXPORT"
  | "GARMIN"
  | "FITBIT"
  | "STRAVA"
  | "HEALTH_CONNECT"
  | "ZEPP"
  | "OTHER";

export type WearableOrigin = {
  platform?: string | null;
  deviceName?: string | null;
};

export type WearableProviderAdapter = {
  transport: WearableTransport;
  /** Phase 2+ implements this. Must not invent samples. */
  implemented: false;
};
