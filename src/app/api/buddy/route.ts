import { NextRequest, NextResponse } from "next/server";

interface BuddyRequest {
  mode: "triage" | "translate";
  message?: string;
  text?: string;
  fromLang?: string;
  toLang?: string;
  city?: string;
}

const RED_FLAG_TERMS = [
  "chest pain",
  "can't breathe",
  "cannot breathe",
  "trouble breathing",
  "severe bleeding",
  "unconscious",
  "fainted",
  "seene mein dard",
  "saans nahi",
  "bahut khoon",
  "behosh",
];

// Built-in medical phrasebook for offline/no-key prototype testing
const PHRASE_MAP: Array<{
  patterns: string[];
  en: string;
  translations: Record<string, string>;
}> = [
  {
    patterns: ["stomach", "pet", "dard", "pain", "পେଟ", "కడుపు", "معدتي", "bauch"],
    en: "I have had severe stomach pain and cramps since this morning.",
    translations: {
      "Hindi / Hinglish": "मुझे आज सुबह से पेट में तेज दर्द और ऐंठन हो रही है।",
      Odia: "ଆଜି ସକାଳୁ ମୋ ପେଟରେ ପ୍ରବଳ ଯନ୍ତ୍ରଣା ଏବଂ ମୋଡ଼ି ହେବା ଭଳି ଲାଗୁଛି।",
      Telugu: "ఈరోజు ఉదయం నుండి నాకు కడుపులో తీవ్రమైన నొప్పి మరియు పట్టేసినట్లు ఉంది.",
      Arabic: "أعاني من ألم شديد وتقلصات في المعدة منذ هذا الصباح.",
      German: "Ich habe seit heute Morgen starke Bauchschmerzen und Krämpfe.",
      French: "J'ai de fortes douleurs et des crampes d'estomac depuis ce matin.",
    },
  },
  {
    patterns: ["fever", "bukhar", "hot", "ଜ୍ୱର", "జ్వరం", "حمى", "fieber"],
    en: "I have a high fever, chills, and body ache.",
    translations: {
      "Hindi / Hinglish": "मुझे तेज बुखार, ठंड लगना और शरीर में दर्द है।",
      Odia: "ମୋତେ ପ୍ରବଳ ଜ୍ୱର, ଶୀତ ଏବଂ ଦେହ ହାତ ବିନ୍ଧା ହେଉଛି।",
      Telugu: "నాకు అధిక జ్వరం, చలి మరియు ఒళ్ళు నొప్పులు ఉన్నాయి.",
      Arabic: "أعاني من حمى شديدة وقشعريرة وآلام في الجسم.",
      German: "Ich habe hohes Fieber, Schüttelfrost und Gliederschmerzen.",
      French: "J'ai une forte fièvre, des frissons et des courbatures.",
    },
  },
  {
    patterns: ["ors", "hydrate", "water", "tablets", "twice", "medicine"],
    en: "Please drink ORS solution frequently and take these tablets twice a day after food.",
    translations: {
      "Hindi / Hinglish": "कृपया बार-बार ORS घोल पिएं और ये गोलियां खाना खाने के बाद दिन में दो बार लें।",
      Odia: "ଦୟାକରି ବାରମ୍ବାର ORS ପାଣି ପିଅନ୍ତୁ ଏବଂ ଖାଇବା ପରେ ଦିନକୁ ଦୁଇଥର ଏହି ଔଷଧ ଖାଆନ୍ତୁ।",
      Telugu: "దయచేసి తరచుగా ORS ద్రావణం త్రాగండి మరియు భోజనం తర్వాత రోజుకు రెండుసార్లు ఈ మాత్రలు వేసుకోండి.",
      Arabic: "يرجى شرب محلول معالجة الجفاف بانتظام وتناول هذه الأقراص مرتين يومياً بعد الأكل.",
      German: "Bitte trinken Sie regelmäßig ORS-Lösung und nehmen Sie diese Tabletten zweimal täglich nach dem Essen ein.",
      French: "Veuillez boire régulièrement de la solution de réhydratation (SRO) et prendre ces comprimés deux fois par jour après les repas.",
    },
  },
  {
    patterns: ["allergy", "allergic", "penicillin", "reaction"],
    en: "I am allergic to certain medications (please check before prescribing).",
    translations: {
      "Hindi / Hinglish": "मुझे कुछ दवाइयों से एलर्जी है (कृपया लिखने से पहले जांच लें)।",
      Odia: "ମୋତେ କିଛି ଔଷଧରୁ ଆଲର୍ଜି ଅଛି (ଦୟାକରି ଦେବା ପୂର୍ବରୁ ଯାଞ୍ଚ କରନ୍ତୁ)।",
      Telugu: "నాకు కొన్ని మందుల పట్ల అలెర్జీ ఉంది (దయచేసి మందులు రాసే ముందు సరిచూడండి).",
      Arabic: "لدي حساسية من بعض الأدوية (يرجى التحقق قبل وصف العلاج).",
      German: "Ich bin gegen bestimmte Medikamente allergisch (bitte vor der Verschreibung prüfen).",
      French: "Je suis allergique à certains médicaments (veuillez vérifier avant de prescrire).",
    },
  },
];

async function callGeminiIfConfigured(prompt: string): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
        signal: AbortSignal.timeout(8000),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as BuddyRequest;

  if (body.mode === "translate") {
    const text = (body.text || "").trim();
    const fromLang = body.fromLang || "Hindi / Hinglish";
    const toLang = body.toLang || "English";

    if (!text) {
      return NextResponse.json({ translated: "" });
    }

    const aiReply = await callGeminiIfConfigured(
      `You are a medical translator helping a traveler speak with a doctor. Translate the following text accurately and concisely from ${fromLang} to ${toLang}. Return ONLY the translated text.\n\nText: ${text}`
    );

    if (aiReply) {
      return NextResponse.json({ translated: aiReply, engine: "gemini" });
    }

    // Smart prototype fallback
    const lower = text.toLowerCase();
    for (const entry of PHRASE_MAP) {
      if (entry.patterns.some((p) => lower.includes(p.toLowerCase()))) {
        const result =
          toLang === "English"
            ? entry.en
            : entry.translations[toLang] || entry.en;
        return NextResponse.json({ translated: result, engine: "phrasebook" });
      }
    }

    return NextResponse.json({
      translated:
        toLang === "English"
          ? `[${fromLang} → English]: "${text}" (Add GEMINI_API_KEY in .env.local for live AI translation of custom sentences)`
          : `[${fromLang} → ${toLang}]: "${text}" (Add GEMINI_API_KEY in .env.local for live AI translation of custom sentences)`,
      engine: "fallback",
    });
  }

  // Triage / Customer Care Buddy mode
  const message = (body.message || "").trim();
  const city = body.city || "your current city";
  const lower = message.toLowerCase();

  if (RED_FLAG_TERMS.some((term) => lower.includes(term))) {
    return NextResponse.json({
      reply:
        "URGENT: Symptoms like chest pain, trouble breathing, severe bleeding, or fainting need immediate emergency care. Please call 112 or 108 (Ambulance) right away, or go to the nearest hospital Emergency Room shown on the Clinics page.",
      urgent: true,
    });
  }

  const aiReply = await callGeminiIfConfigured(
    `You are CarePass Buddy, a calm, concise travel-health assistant for a traveler in ${city}. Help them decide between pharmacy/ORS, 10-Min Video Triage (₹299), or an in-person clinic visit. Never diagnose definitively; always flag emergencies (call 112/108). Keep reply under 70 words. Respond in the same language or clear English.\n\nTraveler: ${message}`
  );

  if (aiReply) {
    return NextResponse.json({ reply: aiReply, urgent: false, engine: "gemini" });
  }

  // Rule-based multilingual CarePass Buddy fallback
  if (
    lower.includes("stomach") ||
    lower.includes("pet") ||
    lower.includes("vomit") ||
    lower.includes("loose") ||
    lower.includes("food")
  ) {
    return NextResponse.json({
      reply: `For stomach issues / food poisoning in ${city}: start sipping ORS + clean water right away. If you have repeated vomiting, fever, or can't keep fluids down, book a CarePass clinic (or 10-Min Video Triage for ₹299) so a doctor can prescribe safe anti-nausea/hydration care.`,
      urgent: false,
    });
  }

  if (lower.includes("fever") || lower.includes("bukhar") || lower.includes("flu")) {
    return NextResponse.json({
      reply: `For fever in ${city}: stay hydrated and monitor your temperature. If it lasts >24 hours, crosses 102°F (38.9°C), or comes with chills/rash, visit a nearby general physician for a quick check & blood panel.`,
      urgent: false,
    });
  }

  if (lower.includes("price") || lower.includes("cost") || lower.includes("fee") || lower.includes("kitna")) {
    return NextResponse.json({
      reply: `CarePass Verified clinics lock consultation fees upfront (typically ₹500–₹600 daytime) and provide itemized receipts for travel insurance. 10-Min Video Triage is ₹299 anywhere in India.`,
      urgent: false,
    });
  }

  return NextResponse.json({
    reply: `I'm CarePass Buddy! Tell me your symptoms (in English, Hinglish, Hindi, Odia, Telugu, Arabic, or German) or ask about clinic fees in ${city}. If you're unsure whether to visit a hospital, you can also use our 10-Min Video Triage (₹299) or switch to the "Translator" tab when speaking with a doctor.`,
    urgent: false,
  });
}
