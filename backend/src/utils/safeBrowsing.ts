const SAFE_BROWSING_URL = "https://safebrowsing.googleapis.com/v4/threatMatches:find";

export async function checkSafeBrowsing(url: string): Promise<{ safe: boolean; error?: string }> {
    const apiKey = process.env.SAFE_BROWSING_API_KEY;

    // If no API key configured, skip the check
    if (!apiKey) return { safe: true };

    const body = {
        client: { clientId: "linksnap", clientVersion: "1.0.0" },
        threatInfo: {
            threatTypes: ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
            platformTypes: ["ANY_PLATFORM"],
            threatEntryTypes: ["URL"],
            threatEntries: [{ url }],
        },
    };

    try {
        const res = await fetch(`${SAFE_BROWSING_URL}?key=${apiKey}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });

        if (!res.ok) {
            console.error("Safe Browsing API error:", res.status);
            // Fail open — don't block the user if the API is down
            return { safe: true };
        }

        const data = await res.json() as { matches?: unknown[] };

        // If matches array is present and non-empty, URL is unsafe
        if (data.matches && data.matches.length > 0) {
            return { safe: false, error: "This URL has been flagged as unsafe by Google Safe Browsing." };
        }

        return { safe: true };
    } catch (err) {
        console.error("Safe Browsing check failed:", err);
        // Fail open on network errors
        return { safe: true };
    }
}
