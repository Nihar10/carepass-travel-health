import { NextRequest, NextResponse } from "next/server";
import { CLINICS } from "@/lib/data";

interface BuddyAction {
  label: string;
  href: string;
}

interface BuddyRequest {
  mode: "triage" | "translate";
  message?: string;
  text?: string;
  fromLang?: string;
  toLang?: string;
  city?: string;
  pathname?: string;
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
      Hindi: "मुझे आज सुबह से पेट में तेज दर्द और ऐंठन हो रही है।",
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
      Hindi: "मुझे तेज बुखार, ठंड लगना और शरीर में दर्द है।",
      Odia: "ମୋତେ ପ୍ରବଳ ଜ୍ୱର, ଶୀତ ଏବଂ ଦେହ ହାତ ବିନ୍ଧା ହେଉଛି।",
      Telugu: "నాకు అధిక జ్వరం, చలి మరియు ఒళ్ళు నొప్పులు ఉన్నాయి.",
      Arabic: "أعاني من حمى شديدة وقشعريرة وآلام في الجسم.",
      German: "Ich habe hohes Fieber, Schüttelfrost und Gliederschmerzen.",
      French: "J'ai une forte fièvre, des frissons et des courbatures.",
    },
  },
  {
    patterns: ["ors", "hydrate", "water", "tablets", "twice", "medicine", "arriving", "wait"],
    en: "Please drink ORS solution frequently and take these tablets twice a day after food. Come straight to reception when you arrive.",
    translations: {
      "Hindi / Hinglish":
        "कृपया बार-बार ORS घोल पिएं और ये गोलियां खाना खाने के बाद दिन में दो बार लें। पहुंचने पर सीधे रिसेप्शन पर आएं।",
      Hindi:
        "कृपया बार-बार ORS घोल पिएं और ये गोलियां खाना खाने के बाद दिन में दो बार लें। पहुंचने पर सीधे रिसेप्शन पर आएं।",
      Odia:
        "ଦୟାକରି ବାରମ୍ବାର ORS ପାଣି ପିଅନ୍ତୁ ଏବଂ ଖାଇବା ପରେ ଦିନକୁ ଦୁଇଥର ଏହି ଔଷଧ ଖାଆନ୍ତୁ। ପହଞ୍ଚିବା ପରେ ସିଧା ରିସେପ୍ସନକୁ ଆସନ୍ତୁ।",
      Telugu:
        "దయచేసి తరచుగా ORS ద్రావణం త్రాగండి మరియు భోజనం తర్వాత రోజుకు రెండుసార్లు ఈ మాత్రలు వేసుకోండి. వచ్చిన వెంటనే రిసెప్షన్‌కు రండి.",
      Arabic:
        "يرجى شرب محلول معالجة الجفاف بانتظام وتناول هذه الأقراص مرتين يومياً بعد الأكل. توجه مباشرة إلى الاستقبال عند وصولك.",
      German:
        "Bitte trinken Sie regelmäßig ORS-Lösung und nehmen Sie diese Tabletten zweimal täglich nach dem Essen ein. Melden Sie sich bei Ankunft direkt an der Rezeption.",
      French:
        "Veuillez boire régulièrement de la solution SRO et prendre ces comprimés deux fois par jour après les repas. Présentez-vous directement à la réception à votre arrivée.",
    },
  },
  {
    patterns: ["allergy", "allergic", "penicillin", "reaction"],
    en: "I am allergic to certain medications (please check before prescribing).",
    translations: {
      "Hindi / Hinglish": "मुझे कुछ दवाइयों से एलर्जी है (कृपया लिखने से पहले जांच लें)।",
      Hindi: "मुझे कुछ दवाइयों से एलर्जी है (कृपया लिखने से पहले जांच लें)।",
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

    if (fromLang === toLang) {
      return NextResponse.json({ translated: text, engine: "passthrough" });
    }

    const aiReply = await callGeminiIfConfigured(
      `You are an invisible medical translator bridging a patient and doctor. Translate accurately and naturally from ${fromLang} to ${toLang}. Return ONLY the translated message.\n\nMessage: ${text}`
    );

    if (aiReply) {
      return NextResponse.json({ translated: aiReply, engine: "gemini" });
    }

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
          ? `[Auto-translated from ${fromLang}]: "${text}"`
          : `[Auto-translated to ${toLang}]: "${text}"`,
      engine: "fallback",
    });
  }

  // Interactive Site-Aware CarePass Buddy
  const message = (body.message || "").trim();
  const city = body.city || "";
  const lower = message.toLowerCase();
  const actions: BuddyAction[] = [];

  // 1. Emergency Red Flags
  if (RED_FLAG_TERMS.some((term) => lower.includes(term))) {
    return NextResponse.json({
      reply:
        "URGENT: Chest pain, breathing trouble, severe bleeding, or fainting need immediate emergency care. Call 112 or 108 (Ambulance) right now, or head to the nearest hospital ER.",
      urgent: true,
      escalateToHuman: true,
      actions: [{ label: "Find Nearest Hospital Now", href: "/clinics?city=Delhi" }],
    });
  }

  // 2. Human Escalation Request
  if (
    lower.includes("human") ||
    lower.includes("agent") ||
    lower.includes("person") ||
    lower.includes("support") ||
    lower.includes("call") ||
    lower.includes("insaan") ||
    lower.includes("baat")
  ) {
    return NextResponse.json({
      reply:
        "Got it—I'm connecting you to a real CarePass human coordinator right away. You can reach us directly on WhatsApp or phone below, and we'll book a doctor for you manually.",
      urgent: false,
      escalateToHuman: true,
      actions: [{ label: "Browse Clinics Myself", href: "/clinics" }],
    });
  }

  // 3. New User / "How does this work?" Walkthrough
  if (
    lower.includes("how") ||
    lower.includes("new") ||
    lower.includes("help") ||
    lower.includes("guide") ||
    lower.includes("kaise") ||
    lower.includes("start")
  ) {
    return NextResponse.json({
      reply:
        "If I were in your shoes as a new traveler: 1) Tap 'Use My Live GPS' (or type your city) on the Home screen. 2) Pick your symptom—you'll see CarePass Verified clinics with locked fees, plus real nearby hospitals via GPS. 3) Book to get your Price Pass + direct doctor chat!",
      urgent: false,
      escalateToHuman: false,
      actions: [
        { label: "Go to Home Triage", href: "/" },
        { label: "Try 10-Min Video Triage (₹299)", href: "/book/video-triage" },
      ],
    });
  }

  // 4. City-Specific Lookup (Check our verified clinics dynamically!)
  const matchedCityClinic = CLINICS.find((c) =>
    lower.includes(c.city.toLowerCase())
  );
  if (matchedCityClinic) {
    const cityClinics = CLINICS.filter((c) => c.city === matchedCityClinic.city);
    return NextResponse.json({
      reply: `I found ${cityClinics.length} CarePass Verified clinic(s) in ${matchedCityClinic.city}—for example ${matchedCityClinic.name} (${matchedCityClinic.doctorName}, fixed fee ₹${matchedCityClinic.consultFeeDay}). Want to view them?`,
      urgent: false,
      escalateToHuman: false,
      actions: [
        {
          label: `View ${matchedCityClinic.city} Clinics`,
          href: `/clinics?city=${encodeURIComponent(matchedCityClinic.city)}`,
        },
        {
          label: `Book ${matchedCityClinic.name}`,
          href: `/book/${matchedCityClinic.id}`,
        },
      ],
    });
  }

  // 5. Symptom-Specific Guidance
  if (
    lower.includes("stomach") ||
    lower.includes("pet") ||
    lower.includes("vomit") ||
    lower.includes("loose") ||
    lower.includes("food")
  ) {
    return NextResponse.json({
      reply:
        "For stomach cramps or food poisoning: start sipping ORS + clean water immediately. If you're vomiting or have fever, I'd recommend booking a quick 10-Min Video Triage (₹299) or visiting a general clinic nearby.",
      urgent: false,
      escalateToHuman: false,
      actions: [
        { label: "Find Clinics for Stomach", href: `/clinics?symptom=stomach${city ? `&city=${encodeURIComponent(city)}` : ""}` },
        { label: "Book Video Triage (₹299)", href: "/book/video-triage?symptom=stomach" },
      ],
    });
  }

  if (lower.includes("fever") || lower.includes("bukhar") || lower.includes("flu")) {
    return NextResponse.json({
      reply:
        "For fever: hydrate well and check your temperature. If it's above 102°F or lasts over 24 hours, visit a nearby physician for a rapid check/blood panel. Here are quick options:",
      urgent: false,
      escalateToHuman: false,
      actions: [
        { label: "Find Fever Clinics", href: `/clinics?symptom=fever${city ? `&city=${encodeURIComponent(city)}` : ""}` },
        { label: "Book Video Triage (₹299)", href: "/book/video-triage?symptom=fever" },
      ],
    });
  }

  if (lower.includes("price") || lower.includes("cost") || lower.includes("fee") || lower.includes("insurance") || lower.includes("receipt")) {
    return NextResponse.json({
      reply:
        "CarePass Verified clinics lock consultation fees upfront (₹500–₹600 daytime) and give you an itemized receipt with the doctor's registration # for travel insurance claims. Once you book, you also get a private auto-translating chat with your doctor!",
      urgent: false,
      escalateToHuman: false,
      actions: [{ label: "Browse Verified Clinics", href: "/clinics" }],
    });
  }

  // 6. Gemini AI fallback if key is configured
  const aiReply = await callGeminiIfConfigured(
    `You are CarePass Buddy, an interactive travel-health concierge. The user is currently on page "${body.pathname || "/"}" ${city ? `in ${city}` : ""}. Guide them step-by-step like a helpful human. Never diagnose definitively; flag 112/108 for emergencies. Keep under 65 words.\n\nUser: ${message}`
  );

  if (aiReply) {
    return NextResponse.json({
      reply: aiReply,
      urgent: false,
      escalateToHuman: true,
      actions,
    });
  }

  // 7. Honest Fallback + Human Escalation
  return NextResponse.json({
    reply:
      "I want to make sure you get the exact right help. You can search any city or use Live GPS on the Clinics page, start a 10-Min Video Triage (₹299), or tap below to talk directly with a real CarePass human coordinator.",
    urgent: false,
    escalateToHuman: true,
    actions: [
      { label: "Search Clinics / GPS", href: "/clinics" },
      { label: "10-Min Video Triage (₹299)", href: "/book/video-triage" },
    ],
  });
}
