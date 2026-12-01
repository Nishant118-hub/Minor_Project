const MEDIA_CATALOG = [
  // Phishing & Link Verification
  {
    id: 'yt-phishing-1',
    type: 'VIDEO',
    platform: 'YouTube',
    title: 'How to Spot a Phishing Email in 60 Seconds (Real Examples)',
    creator: 'Cybersecurity Awareness Training',
    url: 'https://www.youtube.com/results?search_query=how+to+spot+phishing+emails+red+flags+examples',
    topics: ['phishing', 'link', 'fake_invoice', 'urgent_ceo_request', 'email', 'simulation'],
    durationOrReadTime: '7 min watch',
    summary: 'Breaks down lookalike domains, hidden hover URLs, reply-to spoofing, and urgency coercion tactics.'
  },
  {
    id: 'social-x-phish',
    type: 'SOCIAL',
    platform: 'X / Twitter',
    title: '@Cyberdost Official Thread: Recognizing Fake Courier & KYC Links',
    creator: 'CyberDost (MHA India)',
    url: 'https://x.com/Cyberdost',
    topics: ['smishing', 'phishing', 'link', 'upi', 'delivery_notification'],
    durationOrReadTime: '2 min thread',
    summary: 'Daily real-world cyber safety advisories highlighting active SMS scams and malicious shortlinks.'
  },
  {
    id: 'blog-cloudflare-phish',
    type: 'BLOG',
    platform: 'Security Blog',
    title: 'What Is a Phishing Attack? Types, Techniques & Prevention',
    creator: 'Cloudflare Learning Center',
    url: 'https://www.cloudflare.com/learning/security/threats/phishing-attack/',
    topics: ['phishing', 'link', 'credential_harvest', 'fake_invoice', 'general_phishing'],
    durationOrReadTime: '6 min read',
    summary: 'Deep dive into spear phishing, business email compromise (BEC), and domain spoofing indicators.'
  },

  // Credential Safety & Passwords & MFA
  {
    id: 'yt-mfa-1',
    type: 'VIDEO',
    platform: 'YouTube',
    title: 'Why Passwords Alone Fail & How MFA Fatigue Attacks Work',
    creator: 'Computerphile / Security Education',
    url: 'https://www.youtube.com/results?search_query=password+security+mfa+fatigue+attack+explained',
    topics: ['credential', 'password', 'password_reset', 'vishing', 'mfa'],
    durationOrReadTime: '9 min watch',
    summary: 'Explains credential stuffing, password managers, and why approving unsolicited MFA prompts compromises accounts.'
  },
  {
    id: 'li-mfa-1',
    type: 'SOCIAL',
    platform: 'LinkedIn',
    title: 'LinkedIn Learning: Cybersecurity Awareness — Password & Identity Protection',
    creator: 'LinkedIn Learning',
    url: 'https://www.linkedin.com/learning/topics/cybersecurity',
    topics: ['credential', 'password', 'password_reset', 'training'],
    durationOrReadTime: '12 min course clip',
    summary: 'Enterprise best practices for single sign-on hygiene, password uniqueness, and zero-trust identity verification.'
  },
  {
    id: 'blog-troyhunt-1',
    type: 'BLOG',
    platform: 'Security Blog',
    title: 'Have I Been Pwned & Credential Reuse Risks Explained',
    creator: 'Troy Hunt Blog',
    url: 'https://www.troyhunt.com/',
    topics: ['credential', 'password', 'account_verification', 'credential_harvest'],
    durationOrReadTime: '5 min read',
    summary: 'Why reusing corporate passwords across external sites exposes employees to automated account takeover.'
  },

  // UPI, QR & Voice / Deepfake Fraud
  {
    id: 'ig-upi-1',
    type: 'SOCIAL',
    platform: 'Instagram',
    title: 'Instagram Reel Guide: UPI PIN Scams, QR Quishing & Fake Cashback Alerts',
    creator: 'CyberDost / Digital Safety',
    url: 'https://www.instagram.com/cyberdost/',
    topics: ['upi', 'upi_fraud', 'qr', 'qr_code_phishing', 'smishing'],
    durationOrReadTime: '60s reel series',
    summary: 'Visual short-form explainers demonstrating how scammers disguise UPI debit requests as cashback rewards.'
  },
  {
    id: 'yt-deepfake-1',
    type: 'VIDEO',
    platform: 'YouTube',
    title: 'AI Voice Cloning & Executive Deepfake Scams Explained',
    creator: 'Tech & Security Insights',
    url: 'https://www.youtube.com/results?search_query=ai+voice+cloning+deepfake+scam+cybersecurity',
    topics: ['deepfake', 'deepfake_voice', 'vishing', 'urgent_ceo_request', 'voice'],
    durationOrReadTime: '8 min watch',
    summary: 'Shows how attackers clone executive voices in seconds and how out-of-band callbacks prevent wire fraud.'
  },

  // Reporting, Incident Response & General Awareness
  {
    id: 'blog-krebs-1',
    type: 'BLOG',
    platform: 'Security Blog',
    title: 'Incident Reporting & Early Containment: Latest Threat Investigations',
    creator: 'Krebs on Security',
    url: 'https://krebsonsecurity.com/',
    topics: ['report', 'reporting', 'incident', 'training', 'awareness'],
    durationOrReadTime: '7 min read',
    summary: 'Investigative reporting on real-world cybercrime campaigns and how prompt employee reporting stops breaches.'
  },
  {
    id: 'blog-sans-1',
    type: 'BLOG',
    platform: 'Security Blog',
    title: 'SANS Security Awareness: Building Everyday Cyber Defense Habits',
    creator: 'SANS Institute',
    url: 'https://www.sans.org/blog/',
    topics: ['report', 'phishing', 'training', 'awareness', 'social'],
    durationOrReadTime: '5 min read',
    summary: 'Practical employee checklists for spotting social engineering, tailgating, and suspicious attachments.'
  },
  {
    id: 'yt-soc-1',
    type: 'VIDEO',
    platform: 'YouTube',
    title: 'What Happens When You Report a Phishing Email to SOC?',
    creator: 'Security Operations Explained',
    url: 'https://www.youtube.com/results?search_query=what+happens+when+you+report+phishing+email+soc',
    topics: ['report', 'reporting', 'incident', 'simulation'],
    durationOrReadTime: '6 min watch',
    summary: 'Walks through how a single employee report allows security teams to quarantine malicious emails company-wide.'
  },
  {
    id: 'blog-google-safety',
    type: 'BLOG',
    platform: 'Security Blog',
    title: 'Google Safety Center: Protecting Your Accounts & Avoiding Scams',
    creator: 'Google Safety Center',
    url: 'https://safety.google/security/security-tips/',
    topics: ['password', 'phishing', 'link', 'training', 'awareness'],
    durationOrReadTime: '4 min read',
    summary: 'Official security hygiene guidelines covering passkeys, safe browsing, and phishing detection.'
  }
];

export function generateMediaRecommendations({ riskTier = 'LOW', weakAreas = [], categoryOutcomes = {}, features = {} }) {
  const signalTokens = [
    ...weakAreas.map((w) => String(w).toLowerCase()),
    ...Object.keys(categoryOutcomes || {}).map((k) => String(k).toLowerCase())
  ];

  if ((features.credential_submission_rate || 0) > 0) signalTokens.push('credential', 'password');
  if ((features.click_rate || 0) >= 0.1) signalTokens.push('link', 'phishing');
  if ((features.report_rate || 0) < 0.4) signalTokens.push('report', 'reporting');
  if ((features.average_quiz_score || 0) < 75) signalTokens.push('training', 'awareness');
  if (signalTokens.length === 0) signalTokens.push('phishing', 'awareness', 'upi', 'password');

  const scored = MEDIA_CATALOG.map((item) => {
    const matchedTopics = item.topics.filter((topic) =>
      signalTokens.some((signal) => signal.includes(topic) || topic.includes(signal))
    );
    const matchCount = matchedTopics.length;
    const priority = matchCount >= 2 || (riskTier === 'HIGH' && matchCount >= 1)
      ? 'HIGH'
      : matchCount === 1
      ? 'MEDIUM'
      : 'LOW';

    const matchedLabel = weakAreas.length
      ? weakAreas[0]
      : matchedTopics[0]
      ? matchedTopics[0].replaceAll('_', ' ')
      : 'Core Cyber Hygiene';

    const aiReason = matchCount > 0
      ? `AI matched to your "${matchedLabel}" risk signal (${riskTier} tier) to strengthen practical defense.`
      : `AI recommended for continuous awareness reinforcement across ${item.platform}.`;

    return {
      ...item,
      relevanceScore: matchCount * 10 + (item.type === 'VIDEO' ? 2 : 1),
      priority,
      matchedWeakArea: matchedLabel,
      aiReason
    };
  });

  scored.sort((a, b) => b.relevanceScore - a.relevanceScore);
  return scored;
}
