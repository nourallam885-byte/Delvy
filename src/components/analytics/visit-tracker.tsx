'use client';

import { useEffect } from 'react';
import { trackVisit } from '@/lib/data-service';

type VisitTrackerProps = {
    branchId: string;
};

export default function VisitTracker({ branchId }: VisitTrackerProps) {
    useEffect(() => {
        // For debugging: We are removing the session storage check to ensure every page load counts.
        // This addresses the user's concern that visits aren't being recorded.
        // const key = `v2_visited_${branchId}_${new Date().toISOString().split('T')[0]}`;
        // const hasVisited = sessionStorage.getItem(key);

        // if (!hasVisited) {
        console.log(`Visit Tracker: Recording Firestore visit for ${branchId}`);
        trackVisit(branchId);
        // sessionStorage.setItem(key, 'true');
        // }
    }, [branchId]);

    return null;
}
