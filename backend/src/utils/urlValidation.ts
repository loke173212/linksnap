const BLOCKED_DOMAINS = new Set([
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "goo.gl",
    "ow.ly",
    "buff.ly",
    "adf.ly",
    "shorte.st",
    "exe.io",
    "bc.vc",
]);

export function validateUrl(rawUrl: string): { valid: boolean; error?: string } {
    let parsed: URL;

    try {
        parsed = new URL(rawUrl);
    } catch {
        return { valid: false, error: "Invalid URL format." };
    }

    // Only allow http and https
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return { valid: false, error: "Only http and https URLs are allowed." };
    }

    // Block localhost and private IPs (SSRF prevention)
    const hostname = parsed.hostname.toLowerCase();
    if (
        hostname === "localhost" ||
        hostname === "127.0.0.1" ||
        hostname === "0.0.0.0" ||
        hostname.startsWith("192.168.") ||
        hostname.startsWith("10.") ||
        hostname.startsWith("172.16.") ||
        hostname.endsWith(".local")
    ) {
        return { valid: false, error: "URLs pointing to private/internal addresses are not allowed." };
    }

    // Block other URL shorteners (prevent chaining)
    const domain = hostname.replace(/^www\./, "");
    if (BLOCKED_DOMAINS.has(domain)) {
        return { valid: false, error: "Shortening another short link is not allowed." };
    }

    return { valid: true };
}
