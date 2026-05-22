import { NextRequest, NextResponse } from 'next/server';
import { getPageViews, getTopItems, getAnalyticsData, getRealtimeActiveUsers } from '@/lib/analytics-service';

export async function GET(request: NextRequest) {
    const branchPath = request.nextUrl.searchParams.get('path');
    const days = request.nextUrl.searchParams.get('days') || '30';
    const type = request.nextUrl.searchParams.get('type');

    try {
        if (type === 'top_items') {
            const data = await getTopItems(parseInt(days as string, 10));
            return NextResponse.json(data);
        }

        if (type === 'analytics') {
            // Fetch detailed analytics (daily/hourly + branch breakdown)
            const data = await getAnalyticsData(days as string, true);
            return NextResponse.json(data);
        }

        if (type === 'realtime') {
            const count = await getRealtimeActiveUsers();
            return NextResponse.json({ activeUsers: count });
        }

        if (!branchPath) {
            return NextResponse.json({ message: 'Missing path param' }, { status: 400 });
        }

        // Standard Page Views
        const data = await getPageViews(branchPath, parseInt(days as string, 10));
        return NextResponse.json(data);

    } catch (error: any) {
        console.error("Analytics API Error:", error);

        let status = 500;
        let message = "Internal Server Error";
        let code = "UNKNOWN_ERROR";

        if (error.message === "MISSING_CREDENTIALS") {
            status = 500;
            message = "Google Analytics credentials are missing in .env";
            code = "MISSING_CREDENTIALS";
        } else if (error.message === "INVALID_PROPERTY_ID") {
            status = 400;
            message = "Invalid GA Property ID. It should be a number, not start with 'G-'.";
            code = "INVALID_PROPERTY_ID";
        } else if (error.code === 7 || error.message?.includes("PERMISSION_DENIED")) { // 7 = PERMISSION_DENIED
            status = 403;
            const email = process.env.GA_CLIENT_EMAIL || 'Unknown Email';
            message = `Service Account (${email}) does not have permission to access this Property.`;
            code = "PERMISSION_DENIED";
        }

        return NextResponse.json({ error: code, message }, { status });
    }
}
