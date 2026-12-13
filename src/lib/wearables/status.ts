import type { ConnectionStatus } from "@/lib/wearables/constants";

export type ConnectionEvidence = {
  /** A validated payload or OAuth token exchange actually succeeded. */
  authenticatedTransfer: boolean;
  /** User turned the integration off or revoked consent. */
  disconnected: boolean;
  syncing: boolean;
  errorCode?: string | null;
};

/**
 * A database row, a button click, or a displayed API URL is not evidence.
 */
export function resolveConnectionStatus(
  evidence: ConnectionEvidence
): ConnectionStatus {
  if (evidence.disconnected) return "DISCONNECTED";
  if (evidence.syncing && evidence.authenticatedTransfer) return "SYNCING";
  if (evidence.errorCode && evidence.authenticatedTransfer) return "ERROR";
  if (evidence.errorCode && !evidence.authenticatedTransfer) return "ERROR";
  if (evidence.authenticatedTransfer) return "CONNECTED";
  return "NOT_CONFIGURED";
}

export function initialConnectionStatus(): ConnectionStatus {
  return "NOT_CONFIGURED";
}
