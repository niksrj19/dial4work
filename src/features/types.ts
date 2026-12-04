/** Shapes returned by the backend API (only the fields the UI uses). */
import type { Role } from '@/lib/auth/roles';

export interface Me {
  id: string;
  name: string | null;
  phone: string | null;
  phoneVerified: boolean;
  /** Backend switch (PHONE_VERIFICATION_ENABLED). false = people just type their number, no WhatsApp OTP. */
  phoneVerificationRequired: boolean;
  /** Email from Google sign-in: shown, but cannot be changed or removed. */
  emailVerified: boolean;
  /** City the person searches in; null until chosen. */
  stateId: number | null;
  cityId: number | null;
  email: string | null;
  photoUrl: string | null;
  roles: Role[];
  preferredLanguage: 'hi' | 'en';
}

/** Has a number we can use: verified, or simply entered while verification is switched off. */
export const hasUsablePhone = (me: Pick<Me, 'phone' | 'phoneVerified' | 'phoneVerificationRequired'>) =>
  !!me.phone && (me.phoneVerified || !me.phoneVerificationRequired);

export interface Skill {
  id: number;
  categoryId: number;
  slug: string;
  nameEn: string;
  nameHi: string;
}

export interface Category {
  id: number;
  slug: string;
  nameEn: string;
  nameHi: string;
  icon: string | null;
  skills: Skill[];
}

export interface Place {
  id: number;
  nameEn: string;
  nameHi: string;
}

export interface SearchItem {
  id: string;
  name: string | null;
  photoUrl: string | null;
  experienceBand: string | null;
  avgRating: number;
  reviewCount: number;
  verifiedJobs: number;
  areaId: number;
  areaEn: string;
  areaHi: string;
  distanceKm: number | null;
}

export interface SearchResult {
  skill: { id: number; nameEn: string; nameHi: string } | null;
  items: SearchItem[];
  total: number;
  limit: number;
  offset: number;
  suggestWiderArea: boolean;
}

export interface PublicWorker {
  id: string;
  name: string | null;
  photoUrl: string | null;
  experienceBand: string | null;
  isAvailable: boolean;
  area: Place | null;
  skills: Skill[];
  avgRating: number;
  reviewCount: number;
  verifiedJobs: number;
}

export interface ReviewItem {
  id: string;
  stars: number;
  tags: string[];
  comment: string | null;
  isVerified: boolean;
  createdAt: string;
  workerReply: string | null;
  customerFirstName: string;
}

export interface ReviewList {
  items: ReviewItem[];
  summary: { total: number; s5: number; s4: number; s3: number; s2: number; s1: number; avg: number };
}

export interface Agreement {
  id: string;
  type: string;
  version: string;
  language: 'hi' | 'en';
  summary: string[];
  content: string;
}

export interface ListingChecklist {
  phoneVerified: boolean;
  hasName: boolean;
  hasSkills: boolean;
  hasArea: boolean;
  hasExperience: boolean;
  agreementAccepted: boolean;
  phoneConsent: boolean;
  accountActive: boolean;
}

export interface WorkerProfile {
  userId: string;
  experienceBand: string | null;
  stateId: number | null;
  cityId: number | null;
  areaId: number | null;
  travelRadiusKm: number;
  isAvailable: boolean;
  isListed: boolean;
  skills: Skill[];
  checklist: ListingChecklist;
  readyToList: boolean;
}

export interface CustomerLead {
  id: string;
  workerId: string;
  workerName: string | null;
  workerPhone: string | null;
  skillEn: string;
  skillHi: string;
  revealedAt: string;
  outcome: 'hired' | 'not_hired' | 'not_reached' | null;
  reviewId: string | null;
  stars: number | null;
  /** This customer already rated the same worker in the last 30 days (from another contact). */
  workerRatedRecently: boolean;
  canReview: boolean;
}

export interface WorkerLead {
  id: string;
  customerName: string | null;
  skillEn: string;
  skillHi: string;
  areaEn: string | null;
  areaHi: string | null;
  revealedAt: string;
  workerConfirmed: boolean | null;
}

export interface Consent {
  purpose: 'show_phone' | 'show_photo' | 'analytics' | 'marketing_email';
  granted: boolean;
}

export interface Notification {
  id: string;
  type: string;
  titleEn: string;
  titleHi: string;
  bodyEn: string | null;
  bodyHi: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

/** GET /categories/top: a home-page tile. */
export interface TopSkill {
  skillId: number;
  nameEn: string;
  nameHi: string;
  categoryId: number;
  categoryEn: string;
  categoryHi: string;
  icon: string | null;
  workers: number;
}
