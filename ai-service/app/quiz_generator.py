import re
from .schemas import QuizGenerationRequest, QuizQuestionItem, QuizGenerationResponse

TOPIC_BANK = [
    {
        "keywords": ("phish", "email", "link", "domain", "invoice", "spoof", "bec"),
        "questions": [
            QuizQuestionItem(
                question="What is the primary warning sign of a phishing or business email compromise message?",
                options=[
                    "An external or lookalike domain paired with urgency to bypass standard checks",
                    "A scheduled internal team meeting reminder from your manager",
                    "An internal notification with no external link or attachment",
                    "A standard calendar invitation from an internal domain",
                ],
                correctAnswer=0,
                explanation="Phishing attacks often pair lookalike sender domains with artificial urgency.",
            ),
            QuizQuestionItem(
                question="How should you safely verify an unexpected link inside a message?",
                options=[
                    "Navigate directly to the official portal via a saved bookmark instead of clicking",
                    "Click the link quickly in an incognito window",
                    "Reply to the sender asking if the link is safe",
                    "Forward the link to teammates to test",
                ],
                correctAnswer=0,
                explanation="Always visit official sites directly rather than trusting embedded message links.",
            ),
        ],
    },
    {
        "keywords": ("password", "credential", "mfa", "2fa", "otp", "sso", "login"),
        "questions": [
            QuizQuestionItem(
                question="What should you do when you receive an unsolicited MFA push notification?",
                options=[
                    "Deny the prompt immediately and report it to the security team",
                    "Approve it so the notifications stop",
                    "Share the code with someone claiming to be IT support",
                    "Disable MFA in your account settings",
                ],
                correctAnswer=0,
                explanation="Unexpected MFA prompts indicate an attacker may already possess your password.",
            ),
            QuizQuestionItem(
                question="Which password practice best defends against credential stuffing?",
                options=[
                    "Using unique passwords in an approved password manager with MFA enabled",
                    "Reusing the same strong password across work and personal accounts",
                    "Writing passwords on sticky notes near your monitor",
                    "Sharing one team password for convenience",
                ],
                correctAnswer=0,
                explanation="Unique passwords isolate breaches and prevent lateral account takeover.",
            ),
        ],
    },
    {
        "keywords": ("upi", "qr", "smishing", "sms", "vishing", "voice", "deepfake", "fraud"),
        "questions": [
            QuizQuestionItem(
                question="Why is entering your UPI PIN to 'receive cashback' dangerous?",
                options=[
                    "A UPI PIN only authorizes outgoing debits, never incoming credits",
                    "Cashback rewards require a 4-digit PIN instead of 6 digits",
                    "You must enter the PIN twice to verify cashback",
                    "UPI rewards only work over SMS links",
                ],
                correctAnswer=0,
                explanation="Entering a UPI PIN always deducts money from your bank account.",
            ),
            QuizQuestionItem(
                question="How should you handle an urgent fund-transfer request via voice memo from an executive?",
                options=[
                    "Verify the request independently through a known trusted channel before acting",
                    "Wire the funds immediately to avoid missing the deadline",
                    "Ask the voice caller for their email address",
                    "Bypass standard financial approval steps",
                ],
                correctAnswer=0,
                explanation="AI voice cloning can mimic executives; out-of-band verification prevents fraud.",
            ),
        ],
    },
    {
        "keywords": ("report", "incident", "soc", "malware", "ransomware", "breach", "device"),
        "questions": [
            QuizQuestionItem(
                question="If you click a suspicious link or suspect compromise, what should you do first?",
                options=[
                    "Disconnect from the network and report the incident immediately to SOC",
                    "Delete the email and wait to see if anything happens",
                    "Restart the computer without telling IT",
                    "Forward the attachment to coworkers",
                ],
                correctAnswer=0,
                explanation="Quick reporting and network isolation allow SOC to contain threats rapidly.",
            ),
        ],
    },
]


def generate_quiz_from_details(payload: QuizGenerationRequest) -> QuizGenerationResponse:
    count = max(1, min(15, payload.questionCount))
    combined = f"{payload.title} {payload.category} {' '.join(payload.tags)} {payload.description}".lower()
    generated: list[QuizQuestionItem] = []

    sentences = [
        re.sub(r"\s+", " ", s).strip()
        for s in re.split(r"(?<=[.!?])\s+|\r?\n+", payload.description)
        if 35 <= len(s.strip()) <= 230 and not s.strip().startswith("http")
    ]

    for sentence in sentences[: min(2, count)]:
        topic = payload.category or payload.title or "this lesson"
        generated.append(
            QuizQuestionItem(
                question=f"According to '{topic}', which security practice is correct?",
                options=[
                    sentence,
                    "Bypass verification steps whenever a request claims urgency.",
                    "Share OTPs or credentials if the sender claims to be internal staff.",
                    "Ignore suspicious incidents unless the workstation fails.",
                ],
                correctAnswer=0,
                explanation=f"Lesson guidance: {sentence}",
            )
        )

    for bucket in TOPIC_BANK:
        if len(generated) >= count:
            break
        if any(kw in combined for kw in bucket["keywords"]):
            for q in bucket["questions"]:
                if len(generated) >= count:
                    break
                if all(existing.question != q.question for existing in generated):
                    generated.append(q)

    for bucket in TOPIC_BANK:
        for q in bucket["questions"]:
            if len(generated) >= count:
                break
            if all(existing.question != q.question for existing in generated):
                generated.append(q)

    rotated: list[QuizQuestionItem] = []
    for idx, q in enumerate(generated[:count]):
        shift = (idx + 1) % 4
        opts = list(q.options)
        correct_text = opts.pop(q.correctAnswer)
        opts.insert(shift, correct_text)
        rotated.append(
            QuizQuestionItem(
                question=q.question,
                options=opts,
                correctAnswer=shift,
                explanation=q.explanation,
            )
        )

    return QuizGenerationResponse(questions=rotated, source="AI_SERVICE_NLP")
