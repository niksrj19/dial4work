/**
 * Product switches for things that exist in code but are hidden for now.
 * Flip a value to true to show the feature again — no other change needed.
 */
export const FEATURES = {
  /**
   * "I'm available / I'm offline" button on the worker home.
   * Hidden in phase 1: every worker with a completed profile is shown to customers.
   * The backend endpoint (PATCH /workers/me/availability) still works.
   */
  workerAvailabilityToggle: false,
} as const;
