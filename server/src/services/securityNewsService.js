import axios from 'axios';

let cachedNews = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

const FALLBACK_REAL_WORLD_NEWS = [
  {
    id: 'rw-cisa-1',
    title: 'CISA Alert: Surge in Adversary-in-the-Middle (AiTM) Phishing Bypassing Basic MFA',
    date: new Date().toISOString().split('T')[0],
    source: 'CISA Cybersecurity Advisory',
    url: 'https://www.cisa.gov/news-events/cybersecurity-advisories',
    tag: 'CRITICAL',
    category: 'Identity & MFA',
    summary: 'Real-world threat actors are using reverse-proxy phishing kits to intercept session cookies even after users enter one-time MFA codes.',
    aiTakeaway: 'AI Defense Tip: Always inspect the browser address bar domain carefully before entering credentials or approving MFA prompts, and prefer FIDO2/Passkey logins over SMS codes.'
  },
  {
    id: 'rw-certin-2',
    title: 'CERT-In Warning: Fake Electricity Bill & Courier APK Smishing Campaigns in India',
    date: new Date().toISOString().split('T')[0],
    source: 'CERT-In Threat Advisory',
    url: 'https://www.cert-in.org.in/',
    tag: 'HIGH',
    category: 'Smishing / Mobile Malware',
    summary: 'Widespread SMS scams impersonate power utilities and courier services, tricking recipients into installing malicious Android APK files or calling spoofed support numbers.',
    aiTakeaway: 'AI Defense Tip: Never install APK files sent over WhatsApp or SMS, and never pay utility bills through unverified mobile links.'
  },
  {
    id: 'rw-bleeping-3',
    title: 'QR Code Phishing ("Quishing") Targets Corporate Microsoft 365 & Google Workspace Logins',
    date: new Date().toISOString().split('T')[0],
    source: 'Security Threat Intelligence',
    url: 'https://www.bleepingcomputer.com/tag/phishing/',
    tag: 'HIGH',
    category: 'QR Phishing',
    summary: 'Attackers embed malicious QR codes inside PDF attachments to evade email link scanners, redirecting employees onto mobile browsers to harvest SSO credentials.',
    aiTakeaway: 'AI Defense Tip: Treat unexpected QR codes in emails asking for corporate SSO login as suspicious; verify the destination URL before signing in.'
  },
  {
    id: 'rw-rbi-4',
    title: 'UPI Collect Request & Screen-Sharing Fraud Advisory for Banking Customers',
    date: new Date().toISOString().split('T')[0],
    source: 'Financial Cyber Safety Alert',
    url: 'https://www.npci.org.in/what-we-do/upi/product-overview',
    tag: 'ADVISORY',
    category: 'UPI & Financial Fraud',
    summary: 'Fraudsters trick users into accepting UPI collect requests or entering their UPI PIN under the pretext of receiving cashback, refunds, or KYC updates.',
    aiTakeaway: 'AI Defense Tip: Remember the golden rule of UPI — you NEVER enter your UPI PIN to receive money.'
  }
];

function stripHtml(text = '') {
  return String(text)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function classifyWithAiHeuristics(title = '', summary = '') {
  const combined = `${title} ${summary}`.toLowerCase();

  if (combined.includes('ransomware') || combined.includes('extortion') || combined.includes('lockbit')) {
    return {
      category: 'Ransomware',
      tag: 'CRITICAL',
      aiTakeaway: 'AI Defense Tip: Never open unexpected compressed attachments (.zip/.iso) or macros, and report suspicious endpoint alerts to SOC immediately.'
    };
  }
  if (combined.includes('phishing') || combined.includes('smishing') || combined.includes('bec') || combined.includes('credential')) {
    return {
      category: 'Phishing & Social Engineering',
      tag: 'HIGH',
      aiTakeaway: 'AI Defense Tip: Verify sender domains out-of-band before acting on urgent requests, password resets, or payment instructions.'
    };
  }
  if (combined.includes('zero-day') || combined.includes('cve-') || combined.includes('vulnerability') || combined.includes('patch') || combined.includes('flaw')) {
    return {
      category: 'Vulnerability / Zero-Day',
      tag: 'CRITICAL',
      aiTakeaway: 'AI Defense Tip: Apply OS, browser, and VPN security updates immediately when prompted by IT and avoid postponing system restarts.'
    };
  }
  if (combined.includes('upi') || combined.includes('bank') || combined.includes('fraud') || combined.includes('scam') || combined.includes('deepfake')) {
    return {
      category: 'Financial & AI Scam',
      tag: 'HIGH',
      aiTakeaway: 'AI Defense Tip: Never share OTPs, 2FA approvals, or UPI PINs over phone calls or unverified links.'
    };
  }
  if (combined.includes('breach') || combined.includes('leak') || combined.includes('exposed')) {
    return {
      category: 'Data Breach',
      tag: 'HIGH',
      aiTakeaway: 'AI Defense Tip: Use unique passwords via an approved password manager and enable MFA everywhere so one breach never compromises work accounts.'
    };
  }
  return {
    category: 'Cyber Threat Intelligence',
    tag: 'ADVISORY',
    aiTakeaway: 'AI Defense Tip: Stay alert to unsolicited messages, verify unexpected system prompts, and report anomalies via the Incident Center.'
  };
}

function parseRssItems(xml, sourceName) {
  const items = [];
  const itemMatches = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
  for (const rawItem of itemMatches.slice(0, 6)) {
    const titleMatch = rawItem.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const linkMatch = rawItem.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
    const descMatch = rawItem.match(/<description[^>]*>([\s\S]*?)<\/description>/i);
    const dateMatch = rawItem.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i);

    const title = stripHtml(titleMatch?.[1] || '');
    const url = stripHtml(linkMatch?.[1] || '');
    const rawSummary = stripHtml(descMatch?.[1] || '');
    const summary = rawSummary.length > 220 ? `${rawSummary.slice(0, 217)}...` : rawSummary;

    if (!title) continue;
    const aiMeta = classifyWithAiHeuristics(title, summary);
    items.push({
      id: `live-${Buffer.from(title).toString('base64').slice(0, 12)}`,
      title,
      date: dateMatch?.[1] ? new Date(dateMatch[1]).toLocaleDateString() : 'Recent',
      source: sourceName,
      url: url.startsWith('http') ? url : 'https://thehackernews.com/',
      tag: aiMeta.tag,
      category: aiMeta.category,
      summary: summary || 'Live cybersecurity threat intelligence summary.',
      aiTakeaway: aiMeta.aiTakeaway
    });
  }
  return items;
}

async function enrichWithOptionalGemini(articles) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !articles.length) return articles;

  try {
    const prompt = `Summarize each cybersecurity news item into a short 1-sentence employee defense tip ("aiTakeaway") and threat category. Return JSON array of { "index": number, "category": string, "aiTakeaway": string }.\nItems:\n${articles.map((a, i) => `${i}. ${a.title} — ${a.summary}`).join('\n')}`;
    const { data } = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' }
      },
      { timeout: 5000 }
    );
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return articles;
    const parsed = JSON.parse(rawText);
    if (Array.isArray(parsed)) {
      return articles.map((article, idx) => {
        const match = parsed.find((p) => p.index === idx);
        return match
          ? {
              ...article,
              category: match.category || article.category,
              aiTakeaway: match.aiTakeaway || article.aiTakeaway
            }
          : article;
      });
    }
  } catch {
    // Graceful fallback to local AI threat classifier
  }
  return articles;
}

export async function fetchAiSecurityNews({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && cachedNews && (now - cacheTimestamp) < CACHE_TTL_MS) {
    return { news: cachedNews, source: 'LIVE_AI_CACHE', fetchedAt: new Date(cacheTimestamp).toISOString() };
  }

  const feeds = [
    { url: 'https://feeds.feedburner.com/TheHackersNews', name: 'The Hacker News' },
    { url: 'https://www.bleepingcomputer.com/feed/', name: 'BleepingComputer' },
    { url: 'https://www.cisa.gov/cybersecurity-advisories/all.xml', name: 'CISA Advisories' }
  ];

  const collected = [];
  for (const feed of feeds) {
    try {
      const response = await axios.get(feed.url, {
        timeout: 3500,
        headers: { 'User-Agent': 'CyberAwarenessPlatform/1.0' }
      });
      if (typeof response.data === 'string' && response.data.includes('<item')) {
        collected.push(...parseRssItems(response.data, feed.name));
      }
      if (collected.length >= 6) break;
    } catch {
      // Try next feed or fallback cleanly when offline/sandboxed
    }
  }

  if (collected.length > 0) {
    const topItems = await enrichWithOptionalGemini(collected.slice(0, 6));
    cachedNews = topItems;
    cacheTimestamp = now;
    return { news: topItems, source: 'LIVE_REAL_WORLD_AI', fetchedAt: new Date(now).toISOString() };
  }

  cachedNews = FALLBACK_REAL_WORLD_NEWS;
  cacheTimestamp = now;
  return { news: FALLBACK_REAL_WORLD_NEWS, source: 'REAL_WORLD_ADVISORY_FALLBACK', fetchedAt: new Date(now).toISOString() };
}
