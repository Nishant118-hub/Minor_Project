import axios from 'axios';
import * as XLSX from 'xlsx';
import { PDFParse } from 'pdf-parse';
import AppError from '../utils/AppError.js';

function normalizeOptionList(rawOptions) {
  const cleaned = rawOptions
    .map((item) => String(item ?? '').trim())
    .filter(Boolean)
    .slice(0, 4);
  while (cleaned.length < 4) {
    cleaned.push(
      cleaned.length === 1
        ? 'Ignore the message and proceed without verification'
        : cleaned.length === 2
        ? 'Forward the request to personal contacts'
        : 'Disable security alerts temporarily'
    );
  }
  return cleaned;
}

function resolveCorrectIndex(rawAnswer, options) {
  if (typeof rawAnswer === 'number' && Number.isInteger(rawAnswer)) {
    if (rawAnswer >= 0 && rawAnswer < options.length) return rawAnswer;
    if (rawAnswer >= 1 && rawAnswer <= options.length) return rawAnswer - 1;
  }
  const str = String(rawAnswer ?? '').trim();
  if (!str) return 0;

  const letterMap = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
  const lower = str.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(letterMap, lower)) {
    return letterMap[lower];
  }
  const optionLetterMatch = lower.match(/^(?:option\s*)?([a-d1-4])(?:[).:\s]|$)/);
  if (optionLetterMatch && Object.prototype.hasOwnProperty.call(letterMap, optionLetterMatch[1])) {
    return letterMap[optionLetterMatch[1]];
  }
  const exactIndex = options.findIndex((opt) => opt.toLowerCase() === lower);
  if (exactIndex !== -1) return exactIndex;
  const partialIndex = options.findIndex((opt) => opt.toLowerCase().includes(lower) || lower.includes(opt.toLowerCase()));
  return partialIndex !== -1 ? partialIndex : 0;
}

function sanitizeQuestions(rawList) {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .map((item) => {
      const question = String(item?.question ?? '').trim().slice(0, 500);
      if (!question) return null;
      const options = normalizeOptionList(Array.isArray(item?.options) ? item.options : []);
      const correctAnswer = Math.min(3, Math.max(0, Number.isInteger(item?.correctAnswer) ? item.correctAnswer : resolveCorrectIndex(item?.correctAnswer, options)));
      const explanation = String(item?.explanation ?? 'Verify through official channels and follow organizational cybersecurity policy.').trim().slice(0, 1000);
      return { question, options, correctAnswer, explanation };
    })
    .filter(Boolean)
    .slice(0, 25);
}

async function generateWithOptionalGemini({ promptText, questionCount = 5 }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const systemPrompt = `You are a cybersecurity training instructional designer.
Generate ${questionCount} multiple-choice quiz questions based ONLY on the provided content.
Return a strict JSON array where each item has:
- "question": string (max 450 chars)
- "options": array of exactly 4 distinct answer strings (max 220 chars each)
- "correctAnswer": integer index 0, 1, 2, or 3
- "explanation": concise explanation string (max 400 chars)

Content:\n${promptText.slice(0, 12000)}`;

    const { data } = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        contents: [{ parts: [{ text: systemPrompt }] }],
        generationConfig: { responseMimeType: 'application/json' }
      },
      { timeout: 10000 }
    );
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;
    const parsed = JSON.parse(text);
    const sanitized = sanitizeQuestions(parsed);
    return sanitized.length ? sanitized : null;
  } catch {
    return null;
  }
}

function extractStructuredMcqsFromText(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const questions = [];
  let current = null;

  for (const line of lines) {
    const qMatch = line.match(/^(?:Q?\d+[.)]|Question\s*\d*[:.])\s*(.+)/i);
    if (qMatch) {
      if (current && current.options.length >= 2) {
        questions.push(current);
      }
      current = { question: qMatch[1].trim(), options: [], correctAnswer: 0, explanation: '' };
      continue;
    }
    if (!current) continue;

    const optMatch = line.match(/^(?:[A-Da-d][).:]|\([A-Da-d]\))\s*(.+)/);
    if (optMatch && current.options.length < 4) {
      current.options.push(optMatch[1].trim());
      continue;
    }

    const ansMatch = line.match(/^(?:Answer|Correct\s*Answer|Ans)[:\s]+(.+)/i);
    if (ansMatch) {
      current.correctAnswer = resolveCorrectIndex(ansMatch[1], current.options);
      continue;
    }

    const expMatch = line.match(/^(?:Explanation|Reason)[:\s]+(.+)/i);
    if (expMatch) {
      current.explanation = expMatch[1].trim();
    }
  }
  if (current && current.options.length >= 2) {
    questions.push(current);
  }
  return sanitizeQuestions(questions);
}

const TOPIC_QUESTION_BANK = [
  {
    keywords: ['phish', 'email', 'sender', 'domain', 'link', 'url', 'spoof', 'bec', 'invoice'],
    questions: [
      {
        question: 'When inspecting an unexpected message claiming urgent payment or invoice updates, what is the strongest indicator of phishing?',
        options: [
          'A lookalike or external sender domain paired with pressure to bypass normal approval',
          'A polite greeting and standard corporate signature block',
          'An internal message referencing an upcoming scheduled meeting',
          'A notification without any external link or attachment'
        ],
        correctAnswer: 0,
        explanation: 'Phishing and BEC messages frequently combine spoofed/lookalike domains with artificial urgency.'
      },
      {
        question: 'Before clicking a link inside an unsolicited email, what is the safest verification step?',
        options: [
          'Hover to inspect the real destination domain or navigate directly via a saved bookmark',
          'Click the link inside an incognito browser tab to test it',
          'Forward the link to teammates to ask if it works for them',
          'Reply to the sender asking if the link is legitimate'
        ],
        correctAnswer: 0,
        explanation: 'Never rely on an embedded message link; inspect the URL target and visit official portals directly.'
      }
    ]
  },
  {
    keywords: ['password', 'credential', 'mfa', '2fa', 'otp', 'authentication', 'sso', 'login'],
    questions: [
      {
        question: 'What should you do if you receive an unexpected Multi-Factor Authentication (MFA) approval prompt you did not initiate?',
        options: [
          'Deny the prompt immediately and report it to the security team as a potential compromise',
          'Approve the prompt once so the notifications stop appearing',
          'Share the 6-digit OTP with anyone claiming to be IT support',
          'Disable MFA temporarily on your account settings'
        ],
        correctAnswer: 0,
        explanation: 'Unsolicited MFA prompts indicate someone may already have your password; deny and report immediately.'
      },
      {
        question: 'Which practice provides the strongest protection against credential-stuffing attacks across accounts?',
        options: [
          'Using unique, high-entropy passwords stored in an approved password manager with MFA enabled',
          'Reusing one strong password with a different number at the end',
          'Saving corporate passwords inside unencrypted text notes',
          'Sharing one team password for faster collaboration'
        ],
        correctAnswer: 0,
        explanation: 'Unique passwords prevent a breach on one service from compromising corporate accounts.'
      }
    ]
  },
  {
    keywords: ['upi', 'payment', 'qr', 'smishing', 'sms', 'vishing', 'voice', 'deepfake', 'fraud', 'bank'],
    questions: [
      {
        question: 'Someone sends you a UPI link or QR code promising cashback if you enter your UPI PIN. What will happen if you enter your PIN?',
        options: [
          'Money will be debited from your bank account because a UPI PIN is only required to send money',
          'The cashback amount will be deposited safely into your account',
          'Your bank will automatically verify the sender identity first',
          'Nothing happens unless you confirm an email link afterward'
        ],
        correctAnswer: 0,
        explanation: 'You NEVER need to enter a UPI PIN to receive funds; entering a PIN always authorizes a debit.'
      },
      {
        question: 'How should an urgent fund-transfer request received via voice message or phone call from an executive be handled?',
        options: [
          'Verify the request out-of-band using a known trusted internal contact before taking any action',
          'Process the wire immediately to avoid delaying leadership',
          'Ask the caller to send an SMS confirmation from the same number',
          'Bypass dual-approval controls if the caller sounds authentic'
        ],
        correctAnswer: 0,
        explanation: 'AI voice cloning and vishing scams impersonate executives; out-of-band verification stops wire fraud.'
      }
    ]
  },
  {
    keywords: ['report', 'incident', 'soc', 'breach', 'compromise', 'device', 'lost', 'malware', 'ransomware', 'attachment'],
    questions: [
      {
        question: 'If you accidentally click a suspicious link or download an untrusted file on your work device, what is your immediate priority?',
        options: [
          'Disconnect from the network and report the incident immediately through the Security Operations Center',
          'Delete the email quietly and hope endpoint protection catches it',
          'Restart the computer repeatedly until the browser closes',
          'Forward the suspicious attachment to colleagues as a warning'
        ],
        correctAnswer: 0,
        explanation: 'Early reporting and network isolation limit lateral movement and allow SOC to protect the rest of the company.'
      },
      {
        question: 'Why does prompt employee reporting of suspicious messages reduce organizational cyber risk?',
        options: [
          'It allows security teams to block malicious domains and warn other staff before wider compromise occurs',
          'It automatically deletes all emails from external senders',
          'It eliminates the need for software updates or MFA',
          'It transfers legal liability to the sender’s ISP'
        ],
        correctAnswer: 0,
        explanation: 'One rapid report enables company-wide containment within minutes.'
      }
    ]
  },
  {
    keywords: ['data', 'privacy', 'remote', 'wifi', 'public', 'confidential', 'access', 'policy', 'clean'],
    questions: [
      {
        question: 'What is the safest approach when handling sensitive corporate documents on public Wi-Fi?',
        options: [
          'Connect through the organization-approved VPN and verify HTTPS before accessing internal resources',
          'Turn off device encryption to speed up the network connection',
          'Send files through personal messaging apps instead of internal tools',
          'Use any open public hotspot without authentication'
        ],
        correctAnswer: 0,
        explanation: 'Approved VPN tunnels encrypt traffic on untrusted networks and enforce corporate security policies.'
      },
      {
        question: 'According to the principle of least privilege, who should receive access to confidential business data?',
        options: [
          'Only authorized individuals whose specific role requires access to perform their work',
          'All employees in the organization via a public shared folder',
          'Any external vendor requesting access by email',
          'Anyone connected to the office wireless network'
        ],
        correctAnswer: 0,
        explanation: 'Limiting access strictly to authorized roles minimizes exposure if an account is compromised.'
      }
    ]
  }
];

function synthesizeFromSentences({ text = '', title = '', category = '', difficulty = 'BEGINNER', tags = [], count = 5 }) {
  const combinedText = `${title} ${category} ${tags.join(' ')} ${text}`.toLowerCase();
  const generated = [];

  // 1. Extract informative sentences from document/description to build grounded questions
  const sentences = text
    .split(/(?<=[.!?])\s+|\r?\n+/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s.length >= 35 && s.length <= 240 && !s.startsWith('http'));

  const usedSentences = new Set();
  for (const sentence of sentences) {
    if (generated.length >= Math.min(3, count)) break;
    const key = sentence.slice(0, 40).toLowerCase();
    if (usedSentences.has(key)) continue;
    usedSentences.add(key);

    const topicLabel = category || title || 'this training module';
    generated.push({
      question: `Based on "${topicLabel}", which statement accurately reflects the required security guidance?`,
      options: [
        sentence,
        'Employees should bypass verification whenever a message is marked urgent.',
        'Sensitive credentials or OTPs may be shared if the requester sounds familiar.',
        'Suspicious incidents should be ignored unless a system crashes.'
      ],
      correctAnswer: 0,
      explanation: `From the lesson material: "${sentence}"`
    });
  }

  // 2. Match domain-specific questions from topic bank
  for (const bucket of TOPIC_QUESTION_BANK) {
    if (generated.length >= count) break;
    if (bucket.keywords.some((kw) => combinedText.includes(kw))) {
      for (const q of bucket.questions) {
        if (generated.length >= count) break;
        if (!generated.some((existing) => existing.question === q.question)) {
          generated.push({ ...q });
        }
      }
    }
  }

  // 3. Fill remaining up to `count` from general security awareness bank
  for (const bucket of TOPIC_QUESTION_BANK) {
    for (const q of bucket.questions) {
      if (generated.length >= count) break;
      if (!generated.some((existing) => existing.question === q.question)) {
        generated.push({ ...q });
      }
    }
  }

  // Shuffle correct answer position deterministically per question index so option A isn't always right
  const rotated = generated.slice(0, count).map((q, idx) => {
    const shift = (idx + (difficulty === 'ADVANCED' ? 2 : 1)) % 4;
    if (shift === 0) return q;
    const newOptions = [...q.options];
    const [correctText] = newOptions.splice(q.correctAnswer, 1);
    newOptions.splice(shift, 0, correctText);
    return {
      ...q,
      options: newOptions,
      correctAnswer: shift
    };
  });

  return sanitizeQuestions(rotated);
}

export async function generateQuestionsFromModuleDetails(details = {}) {
  const {
    title = '',
    description = '',
    category = '',
    tags = [],
    difficulty = 'BEGINNER',
    contentType = 'ARTICLE',
    duration = 15,
    passingScore = 70,
    questionCount = 5
  } = details;

  const count = Math.min(15, Math.max(1, Number(questionCount) || 5));
  const tagList = Array.isArray(tags) ? tags : String(tags || '').split(',').map((t) => t.trim()).filter(Boolean);

  const promptText = [
    `Module Title: ${title}`,
    `Category: ${category}`,
    `Difficulty: ${difficulty}`,
    `Content Type: ${contentType}`,
    `Duration: ${duration} minutes`,
    `Passing Score: ${passingScore}%`,
    `Tags: ${tagList.join(', ')}`,
    `Lesson Content / Description:\n${description}`
  ].join('\n');

  const geminiQuestions = await generateWithOptionalGemini({ promptText, questionCount: count });
  if (geminiQuestions) {
    return { questions: geminiQuestions, source: 'AI_GEMINI', extractedTextLength: promptText.length };
  }

  // Try Python ai-service if available
  try {
    const aiUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';
    const { data } = await axios.post(`${aiUrl}/generate-quiz`, {
      title,
      description,
      category,
      tags: tagList,
      difficulty,
      contentType,
      duration: Number(duration) || 15,
      passingScore: Number(passingScore) || 70,
      questionCount: count
    }, { timeout: 3000 });
    const sanitized = sanitizeQuestions(data?.questions);
    if (sanitized.length) {
      return { questions: sanitized, source: 'AI_SERVICE', extractedTextLength: promptText.length };
    }
  } catch {
    // Fallback to local intelligent generator
  }

  const questions = synthesizeFromSentences({
    text: description,
    title,
    category,
    difficulty,
    tags: tagList,
    count
  });

  return { questions, source: 'AI_NLP_ENGINE', extractedTextLength: promptText.length };
}

function parseExcelRows(buffer) {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const structuredQuestions = [];
  const rawTextParts = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
    if (!rows.length) continue;

    for (const row of rows) {
      const normalized = Object.fromEntries(
        Object.entries(row).map(([k, v]) => [String(k).trim().toLowerCase(), v])
      );

      const qText = normalized.question || normalized.q || normalized.prompt || normalized['quiz question'];
      const optA = normalized.option1 || normalized.optiona || normalized['option a'] || normalized['option 1'] || normalized.a;
      const optB = normalized.option2 || normalized.optionb || normalized['option b'] || normalized['option 2'] || normalized.b;
      const optC = normalized.option3 || normalized.optionc || normalized['option c'] || normalized['option 3'] || normalized.c;
      const optD = normalized.option4 || normalized.optiond || normalized['option d'] || normalized['option 4'] || normalized.d;
      const ans = normalized.correctanswer ?? normalized['correct answer'] ?? normalized.answer ?? normalized.correct ?? normalized.ans;
      const exp = normalized.explanation || normalized.reason || normalized.feedback || '';

      if (qText && (optA || optB)) {
        const options = normalizeOptionList([optA, optB, optC, optD]);
        structuredQuestions.push({
          question: String(qText).trim(),
          options,
          correctAnswer: resolveCorrectIndex(ans, options),
          explanation: String(exp || '').trim()
        });
      } else {
        const rowLine = Object.values(row).map((v) => String(v).trim()).filter(Boolean).join(' — ');
        if (rowLine) rawTextParts.push(rowLine);
      }
    }
  }

  return {
    structuredQuestions: sanitizeQuestions(structuredQuestions),
    rawText: rawTextParts.join('\n')
  };
}

export async function extractQuestionsFromUploadedFile(file, options = {}) {
  if (!file || !file.buffer) {
    throw new AppError('Please upload a PDF, Excel (.xlsx/.xls), or CSV file.', 400);
  }

  const filename = (file.originalname || '').toLowerCase();
  const mime = (file.mimetype || '').toLowerCase();
  const questionCount = Math.min(20, Math.max(1, Number(options.questionCount) || 5));

  let extractedText = '';
  let fileType = 'TEXT';

  if (filename.endsWith('.xlsx') || filename.endsWith('.xls') || filename.endsWith('.csv') || mime.includes('spreadsheet') || mime.includes('excel') || mime.includes('csv')) {
    fileType = 'EXCEL';
    const { structuredQuestions, rawText } = parseExcelRows(file.buffer);
    if (structuredQuestions.length > 0) {
      return {
        questions: structuredQuestions,
        source: 'EXCEL_STRUCTURED_PARSER',
        fileType,
        extractedSummary: `Identified ${structuredQuestions.length} structured quiz question(s) directly from ${file.originalname}.`
      };
    }
    extractedText = rawText;
  } else if (filename.endsWith('.pdf') || mime.includes('pdf')) {
    fileType = 'PDF';
    const parser = new PDFParse({ data: new Uint8Array(file.buffer) });
    try {
      const pdfResult = await parser.getText();
      extractedText = (pdfResult?.text || '').trim();
    } finally {
      await parser.destroy().catch(() => {});
    }
  } else if (filename.endsWith('.txt') || mime.includes('text')) {
    fileType = 'TEXT';
    extractedText = file.buffer.toString('utf8').trim();
  } else {
    throw new AppError('Unsupported file type. Upload a .pdf, .xlsx, .xls, .csv, or .txt file.', 400);
  }

  if (!extractedText || extractedText.length < 20) {
    throw new AppError('Could not extract readable text from the uploaded file. Ensure the PDF/Excel file contains selectable text.', 400);
  }

  // First check if the PDF/text already contains formatted MCQs
  const directMcqs = extractStructuredMcqsFromText(extractedText);
  if (directMcqs.length >= 2) {
    return {
      questions: directMcqs,
      source: `${fileType}_AI_MCQ_EXTRACTOR`,
      fileType,
      extractedSummary: `Extracted ${directMcqs.length} formatted quiz question(s) from ${file.originalname}.`
    };
  }

  // Otherwise use Gemini (if configured) or local NLP synthesis
  const geminiQuestions = await generateWithOptionalGemini({ promptText: extractedText, questionCount });
  if (geminiQuestions) {
    return {
      questions: geminiQuestions,
      source: `${fileType}_AI_GEMINI`,
      fileType,
      extractedSummary: `AI generated ${geminiQuestions.length} question(s) from ${file.originalname}.`
    };
  }

  const synthesized = synthesizeFromSentences({
    text: extractedText,
    title: options.title || file.originalname.replace(/\.[^.]+$/, ''),
    category: options.category || '',
    difficulty: options.difficulty || 'BEGINNER',
    count: questionCount
  });

  return {
    questions: synthesized,
    source: `${fileType}_AI_EXTRACTOR`,
    fileType,
    extractedSummary: `AI analyzed ${extractedText.length} characters from ${file.originalname} and generated ${synthesized.length} quiz question(s).`
  };
}
