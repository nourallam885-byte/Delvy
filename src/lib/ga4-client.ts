import * as jose from 'jose';

import { GA_SECRETS } from './analytics-secrets';

// Configuration
const GA_PROPERTY_ID = GA_SECRETS.GA_PROPERTY_ID;
const GA_CLIENT_EMAIL = GA_SECRETS.GA_CLIENT_EMAIL;
const GA_PRIVATE_KEY = GA_SECRETS.GA_PRIVATE_KEY;

type AnalyticsResult = {
    date: string;
    views: number;
    hour?: string;
    pagePath?: string;
};

// Cache token to avoid frequent signing
let cachedToken: string | null = null;
let tokenExpiry: number = 0;

async function getAccessToken() {
    if (!GA_CLIENT_EMAIL || !GA_PRIVATE_KEY) {
        throw new Error("Missing GA_CLIENT_EMAIL or GA_PRIVATE_KEY (NEXT_PUBLIC_)");
    }

    // Check cache
    if (cachedToken && Date.now() < tokenExpiry) {
        return cachedToken;
    }

    try {
        const alg = 'RS256';
        const pkcs8 = GA_PRIVATE_KEY.replace(/\\n/g, '\n');
        const privateKey = await jose.importPKCS8(pkcs8, alg);

        const jwt = await new jose.SignJWT({
            scope: 'https://www.googleapis.com/auth/analytics.readonly'
        })
            .setProtectedHeader({ alg })
            .setIssuer(GA_CLIENT_EMAIL)
            .setSubject(GA_CLIENT_EMAIL)
            .setAudience('https://oauth2.googleapis.com/token')
            .setIssuedAt()
            .setExpirationTime('1h')
            .sign(privateKey);

        const response = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
                assertion: jwt
            })
        });

        const data = await response.json();
        if (!data.access_token) {
            throw new Error(`Failed to get access token: ${JSON.stringify(data)}`);
        }

        cachedToken = data.access_token;
        tokenExpiry = Date.now() + 3500 * 1000; // 1 hour minus buffer
        return cachedToken;
    } catch (err) {
        console.error("Auth Error:", err);
        throw err;
    }
}

// Fetch Raw Data (Date + PagePath + Hour) for client-side aggregation
export async function fetchRawAnalyticsData(days: string) {
    const token = await getAccessToken();
    const is24h = days === '24h';

    let dateRanges = [{ startDate: `${days}daysAgo`, endDate: 'today' }];
    if (is24h) {
        dateRanges = [{ startDate: 'yesterday', endDate: 'today' }];
    }

    const dimensions = [{ name: 'date' }, { name: 'pagePath' }];
    if (is24h) {
        dimensions.push({ name: 'hour' });
    }

    const requestBody = {
        dateRanges,
        dimensions,
        metrics: [{ name: 'screenPageViews' }],
        orderBys: [
            { dimension: { dimensionName: 'date' } },
            ...(is24h ? [{ dimension: { dimensionName: 'hour' } }] : [])
        ],
        limit: 10000 // Get enough rows
    };

    const response = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${GA_PROPERTY_ID}:runReport`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error?.message || "Failed to fetch analytics data");
    }

    const data = await response.json();

    return data.rows?.map((row: any) => {
        // dimensionValues order matches dimensions array
        const date = row.dimensionValues?.[0]?.value || '';
        const pagePath = row.dimensionValues?.[1]?.value || '';
        let hour = '';

        if (is24h) {
            hour = row.dimensionValues?.[2]?.value || '';
        }

        return {
            date,
            pagePath,
            hour,
            views: parseInt(row.metricValues?.[0]?.value || '0', 10),
        };
    }) || [];
}

export async function fetchRealtimeUsers(): Promise<number> {
    const token = await getAccessToken();

    const response = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${GA_PROPERTY_ID}:runRealtimeReport`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            metrics: [{ name: 'activeUsers' }]
        })
    });

    if (!response.ok) return 0;

    const data = await response.json();
    return parseInt(data.rows?.[0]?.metricValues?.[0]?.value || '0', 10);
}
