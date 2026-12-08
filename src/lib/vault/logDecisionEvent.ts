'use client';

import { collection, serverTimestamp, type Firestore } from 'firebase/firestore';
import { addDocumentNonBlocking } from '@/firebase';

export type DecisionEventType =
  | 'view_venue'
  | 'share_venue'
  | 'save_venue'
  | 'unsave_venue'
  | 'open_directions'
  | 'select_flow_filter'
  | 'open_flow_venue';

type DecisionEventInput = {
  userId: string;
  eventType: DecisionEventType;
  venueId?: string;
  venueName?: string;
  entityType?: 'venue' | 'plan' | 'deal' | 'stay' | 'social';
  entityId?: string;
  sourceSurface: 'VenuePage' | 'VibeMap' | 'Flow' | 'MyDay' | 'Discover';
  metadata?: Record<string, string | number | boolean | null>;
};

export function logDecisionEvent(
  firestore: Firestore | null | undefined,
  event: DecisionEventInput
) {
  if (!firestore || !event.userId) return;

  addDocumentNonBlocking(collection(firestore, 'decisionEvents'), {
    ...event,
    schemaVersion: 1,
    createdAt: serverTimestamp(),
  });
}
