/** Lead list filters. A plain module (not 'use client') so both the server page and the browser list can read it. */
export const LEAD_FILTERS = ['all', 'pending', 'done'] as const;
export type LeadFilter = (typeof LEAD_FILTERS)[number];
