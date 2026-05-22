import { BetaAnalyticsDataClient } from '@google-analytics/data';

const propertyId = process.env.GA_PROPERTY_ID?.trim(); // e.g. '3456789'
// We need credentials: either from file path or environment variables (client_email, private_key)

const analyticsDataClient = new BetaAnalyticsDataClient({
    credentials: {
        client_email: process.env.GA_CLIENT_EMAIL?.trim(),
        private_key: process.env.GA_PRIVATE_KEY ? process.env.GA_PRIVATE_KEY.replace(/\\n/g, '\n').trim() : undefined,
    },
});

// ... existing imports

export async function getAnalyticsData(days: string, groupByPath: boolean = false) {
    if (!propertyId || !process.env.GA_CLIENT_EMAIL || !process.env.GA_PRIVATE_KEY) {
        console.warn("GA credentials missing");
        throw new Error("MISSING_CREDENTIALS");
    }

    if (propertyId.startsWith('G-')) {
        throw new Error("INVALID_PROPERTY_ID");
    }

    try {
        const is24h = days === '24h';
        let dateRanges = [
            {
                startDate: `${days}daysAgo`,
                endDate: 'today',
            },
        ];

        if (is24h) {
            dateRanges = [
                {
                    startDate: 'yesterday',
                    endDate: 'today',
                },
            ];
        }

        const dimensions: any[] = [
            { name: 'date' },
        ];

        if (is24h) {
            dimensions.push({ name: 'hour' });
        }

        if (groupByPath) {
            dimensions.push({ name: 'pagePath' });
        }

        const [response] = await analyticsDataClient.runReport({
            property: `properties/${propertyId}`,
            dateRanges: dateRanges,
            dimensions: dimensions,
            metrics: [
                { name: 'screenPageViews' },
            ],
            orderBys: [
                {
                    dimension: {
                        orderType: 'ALPHANUMERIC' as const,
                        dimensionName: 'date',
                    },
                },
                ...(is24h ? [{
                    dimension: {
                        orderType: 'ALPHANUMERIC' as const,
                        dimensionName: 'hour',
                    },
                }] : []),
            ],
        });

        return response.rows?.map((row: any) => {
            const result: any = {
                date: row.dimensionValues?.[0]?.value || '',
                views: parseInt(row.metricValues?.[0]?.value || '0', 10),
            };

            let dimIndex = 1;
            if (is24h) {
                result.hour = row.dimensionValues?.[dimIndex]?.value || '';
                dimIndex++;
            }
            if (groupByPath) {
                result.pagePath = row.dimensionValues?.[dimIndex]?.value || '';
            }
            return result;
        }) || [];

    } catch (error) {
        console.error("Error fetching GA data:", error);
        throw error; // Rethrow to let route.ts handle the error code
    }
}

export async function getPageViews(path: string, days: number = 30) {
    // ... keeping existing function for backward compatibility or specific usage
    if (!propertyId || !process.env.GA_CLIENT_EMAIL || !process.env.GA_PRIVATE_KEY) {
        console.warn("GA credentials missing");
        return [];
    }

    try {
        const [response] = await analyticsDataClient.runReport({
            property: `properties/${propertyId}`,
            dateRanges: [
                {
                    startDate: `${days}daysAgo`,
                    endDate: 'today',
                },
            ],
            dimensions: [
                {
                    name: 'date',
                },
            ],
            metrics: [
                {
                    name: 'screenPageViews', // or 'activeUsers'
                },
            ],
            dimensionFilter: {
                filter: {
                    fieldName: 'pagePath',
                    stringFilter: {
                        matchType: 'CONTAINS',
                        value: path,
                    },
                },
            },
            orderBys: [
                {
                    dimension: {
                        orderType: 'ALPHANUMERIC',
                        dimensionName: 'date',
                    },
                },
            ],
        });

        return response.rows?.map(row => ({
            date: row.dimensionValues?.[0].value || '',
            views: parseInt(row.metricValues?.[0].value || '0', 10),
        })) || [];
    } catch (error) {
        console.error("Error fetching GA data:", error);
        return [];
    }
}

export async function getTopItems(days: number = 30) {
    // ... existing code
    if (!propertyId || !process.env.GA_CLIENT_EMAIL || !process.env.GA_PRIVATE_KEY) {
        return [];
    }

    try {
        const [response] = await analyticsDataClient.runReport({
            property: `properties/${propertyId}`,
            dateRanges: [
                {
                    startDate: `${days}daysAgo`,
                    endDate: 'today',
                },
            ],
            dimensions: [
                {
                    name: 'itemName',
                },
            ],
            metrics: [
                {
                    name: 'eventCount',
                },
            ],
            dimensionFilter: {
                filter: {
                    fieldName: 'eventName',
                    stringFilter: {
                        value: 'add_to_cart',
                    },
                },
            },
            orderBys: [
                {
                    metric: {
                        metricName: 'eventCount',
                    },
                    desc: true,
                },
            ],
            limit: 10,
        });

        return response.rows?.map(row => ({
            name: row.dimensionValues?.[0].value || 'Unknown',
            count: parseInt(row.metricValues?.[0].value || '0', 10),
        })) || [];
    } catch (error) {
        console.error("Error fetching top items:", error);
        return [];
    }
}
// ... existing code

export async function getRealtimeActiveUsers() {
    if (!propertyId || !process.env.GA_CLIENT_EMAIL || !process.env.GA_PRIVATE_KEY) {
        throw new Error("MISSING_CREDENTIALS");
    }

    if (propertyId && propertyId.startsWith('G-')) {
        throw new Error("INVALID_PROPERTY_ID");
    }

    try {
        const [response] = await analyticsDataClient.runRealtimeReport({
            property: `properties/${propertyId}`,
            metrics: [
                { name: 'activeUsers' },
            ],
            // We can add dimensions like 'country' or 'minutesAgo' if needed
            // For now, just total active users
        });

        // The response rows contain the data. For a simple total with no dimensions,
        // it usually returns one row if there is data, or no rows if 0.
        // But runRealtimeReport aggregates differently.
        // If we don't specify dimensions, it returns the total metric.

        return parseInt(response.rows?.[0]?.metricValues?.[0]?.value || '0', 10);

    } catch (error) {
        console.error("Error fetching Realtime GA data:", error);
        return 0;
    }
}
