import { NextRequest, NextResponse } from "next/server";
import { CLINICS } from "@/lib/data";

interface BuddyAction {
  label: string;
  href: string;
}

interface BuddyRequest {
  mode: "triage" | "translate" | "doctor-reply";
  message?: string;
  text?: string;
  fromLang?: string;
  toLang?: string;
  city?: string;
  pathname?: string;
  doctorName?: string;
  lockedFee?: number;
  symptomLabel?: string;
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

const PHRASE_MAP: Array<{
  patterns: string[];
  en: string;
  translations: Record<string, string>;
}> = [
  {
    patterns: ["hello", "hi", "hey", "namaste"],
    en: "Hello! I've received your CarePass. How are you feeling right now, and when are you heading over?",
    translations: {
      "Hindi / Hinglish":
        "नमस्ते! मुझे आपका CarePass मिल गया है। अभी आप कैसा महसूस कर रहे हैं और कब तक आ रहे हैं?",
      Hindi:
        "नमस्ते! मुझे आपका CarePass मिल गया है। अभी आप कैसा महसूस कर रहे हैं और कब तक आ रहे हैं?",
      Odia: "ନମସ୍କାର! ମୁଁ ଆପଣଙ୍କର CarePass ପାଇଛି। ବର୍ତ୍ତମାନ ଆପଣ କିପରି ଅନୁଭବ କରୁଛନ୍ତି ଏବଂ କେତେବେଳେ ଆସୁଛନ୍ତି?",
      Telugu: "హలో! నాకు మీ CarePass అందింది. ప్రస్తుతం మీకు ఎలా ఉంది మరియు ఎప్పుడు వస్తున్నారు?",
      Arabic: "مرحباً! لقد استلمت بطاقة CarePass الخاصة بك. كيف تشعر الآن ومتى ستصل؟",
      German: "Hallo! Ich habe Ihren CarePass erhalten. Wie fühlen Sie sich gerade und wann kommen Sie vorbei?",
      French: "Bonjour ! J'ai bien reçu votre CarePass. Comment vous sentez-vous et quand arrivez-vous ?",
    },
  },
  {
    patterns: ["kya", "what", "samajh", "understand", "confused"],
    en: "Sorry if that wasn't clear! Tell me your main symptom (e.g. fever, stomach pain, or injury) or if you need directions to the clinic.",
    translations: {
      "Hindi / Hinglish":
        "माफ़ कीजिए अगर बात साफ नहीं थी! मुझे अपना मुख्य लक्षण बताएं (जैसे बुखार, पेट दर्द, या चोट) या अगर आपको क्लिनिक का रास्ता चाहिए।",
      Hindi:
        "माफ़ कीजिए अगर बात साफ नहीं थी! मुझे अपना मुख्य लक्षण बताएं (जैसे बुखार, पेट दर्द, या चोट) या अगर आपको क्लिनिक का रास्ता चाहिए।",
      Odia: "କ୍ଷମା କରିବେ! ଦୟାକରି ଆପଣଙ୍କର ମୁଖ୍ୟ ଲକ୍ଷଣ (ଯଥା ଜ୍ୱର, ପେଟ ଯନ୍ତ୍ରଣା, କିମ୍ବା ଆଘାତ) କୁହନ୍ତୁ କିମ୍ବା କ୍ଲିନିକର ରାସ୍ତା ପଚାରନ୍ତୁ।",
      Telugu: "క్షమించండి! దయచేసి మీ ప్రధాన లక్షణం (జ్వరం, కడుపు నొప్పి, లేదా గాయం) చెప్పండి లేదా క్లినిక్ దారి అడగండి.",
      Arabic: "عذراً إذا لم يكن ذلك واضحاً! أخبرني بأعراضك الرئيسية (مثل الحمى أو ألم المعدة) أو إذا كنت تحتاج إلى الاتجاهات.",
      German: "Entschuldigung! Nennen Sie mir einfach Ihr Hauptsymptom (z. B. Fieber oder Bauchschmerzen) oder fragen Sie nach dem Weg.",
      French: "Désolé si ce n'était pas clair ! Indiquez-moi votre symptôme principal ou demandez l'itinéraire.",
    },
  },
  {
    patterns: ["stomach", "pet", "dard", "pain", "পେଟ", "కడుపు", "معدتي", "bauch", "vomit"],
    en: "I understand you're having stomach discomfort. Please sip ORS + clean water slowly, and come straight to reception—we'll check your hydration right away.",
    translations: {
      "Hindi / Hinglish":
        "समझ गया, आपको पेट में तकलीफ है। कृपया धीरे-धीरे ORS और साफ पानी पिएं, और सीधे रिसेप्शन पर आएं—हम तुरंत जांच करेंगे।",
      Hindi:
        "समझ गया, आपको पेट में तकलीफ है। कृपया धीरे-धीरे ORS और साफ पानी पिएं, और सीधे रिसेप्शन पर आएं—हम तुरंत जांच करेंगे।",
      Odia: "ମୁଁ ବୁଝିପାରୁଛି ଆପଣଙ୍କର ପେଟରେ କଷ୍ଟ ହେଉଛି। ଦୟାକରି ଧୀରେ ଧୀରେ ORS ପିଅନ୍ତୁ ଏବଂ ସିଧା ରିସେପ୍ସନକୁ ଆସନ୍ତୁ।",
      Telugu: "మీకు కడుపు నొప్పిగా ఉందని అర్థమైంది. దయచేసి కొద్దికొద్దిగా ORS తాగండి మరియు నేరుగా రిసెప్షన్‌కు రండి.",
      Arabic: "أفهم أنك تعاني من ألم في المعدة. يرجى شرب محلول الجفاف ببطء والتوجه مباشرة إلى الاستقبال.",
      German: "Ich verstehe, dass Sie Bauchschmerzen haben. Trinken Sie langsam ORS-Lösung und melden Sie sich direkt an der Rezeption.",
      French: "Je comprends que vous avez mal au ventre. Buvez lentement de l'eau avec SRO et présentez-vous à la réception.",
    },
  },
  {
    patterns: ["fever", "bukhar", "hot", "ଜ୍ୱର", "జ్వరం", "حمى", "fieber"],
    en: "Got it—for your fever, stay hydrated and avoid heavy exertion. When you arrive, tell reception your CarePass ID so we check your vitals immediately.",
    translations: {
      "Hindi / Hinglish":
        "ठीक है—बुखार के लिए पानी पिएं और आराम करें। पहुंचने पर रिसेप्शन को अपना CarePass ID बताएं ताकि हम तुरंत जांच शुरू करें।",
      Hindi:
        "ठीक है—बुखार के लिए पानी पिएं और आराम करें। पहुंचने पर रिसेप्शन को अपना CarePass ID बताएं ताकि हम तुरंत जांच शुरू करें।",
      Odia: "ଠିକ୍ ଅଛି—ଜ୍ୱର ପାଇଁ ପାଣି ପିଅନ୍ତୁ ଏବଂ ବିଶ୍ରାମ ନିଅନ୍ତୁ। ପହଞ୍ଚିବା ପରେ ରିସେପ୍ସନରେ ଆପଣଙ୍କର CarePass ID ଦେଖାନ୍ତୁ।",
      Telugu: "సరే—జ్వరం కోసం నీరు త్రాగండి మరియు విశ్రాంతి తీసుకోండి. వచ్చినప్పుడు రిసెప్షన్‌లో మీ CarePass ID చూపించండి.",
      Arabic: "حسناً—بالنسبة للحمى، حافظ على شرب السوائل. عند وصولك، أبلغ الاستقبال برقم CarePass الخاص بك.",
      German: "Verstanden—trinken Sie bei Fieber ausreichend Wasser. Nennen Sie am Empfang Ihre CarePass-ID für den schnellen Check.",
      French: "Bien reçu—hydratez-vous bien pour la fièvre. Présentez votre identifiant CarePass à la réception.",
    },
  },
  {
    patterns: ["fee", "price", "cost", "money", "kitna", "paisa"],
    en: "Your consultation fee is locked via CarePass—no extra or surprise charges at the desk.",
    translations: {
      "Hindi / Hinglish":
        "आपकी कंसल्टेशन फीस CarePass से लॉक है—काउंटर पर कोई एक्स्ट्रा या छुपा हुआ चार्ज नहीं लगेगा।",
      Hindi:
        "आपकी कंसल्टेशन फीस CarePass से लॉक है—काउंटर पर कोई एक्स्ट्रा या छुपा हुआ चार्ज नहीं लगेगा।",
      Odia: "ଆପଣଙ୍କର ପରାମର୍ଶ ଫି CarePass ଦ୍ୱାରା ଲକ୍ ହୋଇଛି—କୌଣସି ଅତିରିକ୍ତ ଚାର୍ଜ ଲାଗିବ ନାହିଁ।",
      Telugu: "మీ కన్సల్టేషన్ ఫీజు CarePass ద్వారా లాక్ చేయబడింది—అదనపు ఛార్జీలు ఉండవు.",
      Arabic: "رسوم الاستشارة الخاصة بك ثابتة عبر CarePass ولن يتم فرض أي رسوم إضافية.",
      German: "Ihre Beratungsgebühr ist über CarePass festgeschrieben—keine versteckten Zusatzkosten.",
      French: "Vos frais de consultation sont bloqués via CarePass—aucun frais supplémentaire.",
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

async function translateText(
  text: string,
  fromLang: string,
  toLang: string
): Promise<string> {
  if (!text || fromLang === toLang) return text;

  const aiReply = await callGeminiIfConfigured(
    `You are an invisible medical translator bridging a patient and doctor. Translate accurately and naturally from ${fromLang} to ${toLang}. Return ONLY the translated text.\n\nMessage: ${text}`
  );
  if (aiReply) return aiReply;

  const lower = text.toLowerCase();
  for (const entry of PHRASE_MAP) {
    if (entry.patterns.some((p) => lower.includes(p.toLowerCase()))) {
      return toLang === "English"
        ? entry.en
        : entry.translations[toLang] || entry.en;
    }
  }

  return toLang === "English"
    ? text
    : `[${toLang}] ${text}`;
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as BuddyRequest;

  // 1. Invisible translation mode
  if (body.mode === "translate") {
    const text = (body.text || "").trim();
    const fromLang = body.fromLang || "Hindi / Hinglish";
    const toLang = body.toLang || "English";
    const translated = await translateText(text, fromLang, toLang);
    return NextResponse.json({ translated });
  }

  // 2. Contextual Doctor Chat reply (with invisible 2-way translation)
  if (body.mode === "doctor-reply") {
    const rawPatientMsg = (body.message || "").trim();
    const patientLang = body.fromLang || "English";
    const doctorName = body.doctorName || "Doctor";
    const lockedFee = body.lockedFee ?? 600;
    const symptomLabel = body.symptomLabel || "your consultation";

    // Step A: Translate patient message -> English for the doctor
    const patientInEnglish = await translateText(
      rawPatientMsg,
      patientLang,
      "English"
    );

    // Step B: Generate contextual doctor reply in English
    let doctorEnglishReply = "";
    const aiDoc = await callGeminiIfConfigured(
      `You are ${doctorName} replying to a traveler who booked ${symptomLabel} (locked fee ₹${lockedFee}). Reply briefly (1-2 warm, practical sentences) in English to their message.\n\nPatient message: ${patientInEnglish}`
    );

    if (aiDoc) {
      doctorEnglishReply = aiDoc;
    } else {
      const lower = patientInEnglish.toLowerCase();
      if (lower.includes("hello") || lower.includes("hi") || lower.includes("hey") || lower.includes("namaste")) {
        doctorEnglishReply = PHRASE_MAP[0].en;
      } else if (lower.includes("kya") || lower.includes("what") || lower.includes("?") && lower.length < 15) {
        doctorEnglishReply = PHRASE_MAP[1].en;
      } else if (lower.includes("fee") || lower.includes("price") || lower.includes("cost") || lower.includes("kitna")) {
        doctorEnglishReply = `Your consultation fee is locked at ₹${lockedFee} via CarePass—no extra or surprise charges at the desk.`;
      } else if (lower.includes("stomach") || lower.includes("pet") || lower.includes("vomit") || lower.includes("pain")) {
        doctorEnglishReply = PHRASE_MAP[2].en;
      } else if (lower.includes("fever") || lower.includes("bukhar")) {
        doctorEnglishReply = PHRASE_MAP[3].en;
      } else {
        doctorEnglishReply = `Thanks for letting me know ("${patientInEnglish}"). We have noted this for ${symptomLabel}—please show your CarePass at reception when you arrive.`;
      }
    }

    // Step C: Translate doctor's English reply -> patient's language invisibly
    const doctorForPatient = await translateText(
      doctorEnglishReply,
      "English",
      patientLang
    );

    return NextResponse.json({
      patientInEnglish,
      doctorEnglishReply,
      doctorForPatient,
    });
  }

  // 3. Interactive CarePass Buddy Concierge
  const message = (body.message || "").trim();
  const city = body.city || "";
  const lower = message.toLowerCase();
  const actions: BuddyAction[] = [];

  if (RED_FLAG_TERMS.some((term) => lower.includes(term))) {
    return NextResponse.json({
      reply:
        "URGENT SAFETY ALERT:\n• Symptoms like chest pain, breathing trouble, severe bleeding, or fainting need immediate ER care.\n• Call 112 or 108 (Ambulance) right now.\n• Or head directly to the nearest hospital Emergency Room.",
      urgent: true,
      escalateToHuman: true,
      actions: [{ label: "Find Nearest Hospital Now", href: "/clinics" }],
    });
  }

  if (
    lower.includes("human") ||
    lower.includes("agent") ||
    lower.includes("person") ||
    lower.includes("support") ||
    lower.includes("insaan") ||
    lower.includes("care")
  ) {
    return NextResponse.json({
      reply:
        "Sure! You can connect to a real CarePass coordinator right here:\n• Click 'Live Agent Chat' below to talk directly with our backend team in this window.\n• Or message us on WhatsApp / Phone anytime.",
      urgent: false,
      escalateToHuman: true,
      actions: [{ label: "Browse Clinics Myself", href: "/clinics" }],
    });
  }

  if (
    lower.includes("how") ||
    lower.includes("new") ||
    lower.includes("help") ||
    lower.includes("guide") ||
    lower.includes("kaise") ||
    lower.includes("work")
  ) {
    return NextResponse.json({
      reply:
        "Here is how I'd use CarePass step-by-step:\n1. Tap 'Use My Live GPS' (or type any city) on the Home screen.\n2. Pick your symptom to see Verified clinics with locked fees + real nearby hospitals.\n3. Book your slot to get your Price Pass & private doctor chat.",
      urgent: false,
      escalateToHuman: false,
      actions: [
        { label: "Go to Home Triage", href: "/" },
        { label: "Try 10-Min Video Triage (₹299)", href: "/book/video-triage" },
      ],
    });
  }

  const matchedCityClinic = CLINICS.find((c) =>
    lower.includes(c.city.toLowerCase())
  );
  if (matchedCityClinic) {
    const cityClinics = CLINICS.filter((c) => c.city === matchedCityClinic.city);
    return NextResponse.json({
      reply: `Verified options in ${matchedCityClinic.city}:\n• ${cityClinics.length} CarePass Verified clinic(s) available.\n• Top match: ${matchedCityClinic.name} (${matchedCityClinic.doctorName}).\n• Locked consultation fee: ₹${matchedCityClinic.consultFeeDay}.`,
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

  if (
    lower.includes("stomach") ||
    lower.includes("pet") ||
    lower.includes("vomit") ||
    lower.includes("loose") ||
    lower.includes("food")
  ) {
    return NextResponse.json({
      reply:
        "Quick steps for stomach pain / food poisoning:\n• Start sipping ORS + clean bottled water immediately.\n• Avoid dairy, street food, and caffeine today.\n• If you are vomiting or have fever, book a 10-Min Video Triage (₹299) or visit a nearby clinic.",
      urgent: false,
      escalateToHuman: false,
      actions: [
        {
          label: "Find Clinics for Stomach",
          href: `/clinics?symptom=stomach${city ? `&city=${encodeURIComponent(city)}` : ""}`,
        },
        { label: "Book Video Triage (₹299)", href: "/book/video-triage?symptom=stomach" },
      ],
    });
  }

  if (lower.includes("fever") || lower.includes("bukhar") || lower.includes("flu")) {
    return NextResponse.json({
      reply:
        "Quick steps for fever:\n• Rest and drink plenty of fluids.\n• Monitor your temperature every 4 hours.\n• If it crosses 102°F or lasts >24 hours, visit a clinic for a rapid check.",
      urgent: false,
      escalateToHuman: false,
      actions: [
        {
          label: "Find Fever Clinics",
          href: `/clinics?symptom=fever${city ? `&city=${encodeURIComponent(city)}` : ""}`,
        },
        { label: "Book Video Triage (₹299)", href: "/book/video-triage?symptom=fever" },
      ],
    });
  }

  if (
    lower.includes("price") ||
    lower.includes("cost") ||
    lower.includes("fee") ||
    lower.includes("insurance") ||
    lower.includes("receipt")
  ) {
    return NextResponse.json({
      reply:
        "How CarePass pricing works:\n• Verified clinic fees are locked upfront (₹500–₹600 daytime).\n• 10-Min Video Triage is ₹299 anywhere.\n• Every booking includes an itemized receipt with Reg # for travel insurance.",
      urgent: false,
      escalateToHuman: false,
      actions: [{ label: "Browse Verified Clinics", href: "/clinics" }],
    });
  }

  const aiReply = await callGeminiIfConfigured(
    `You are CarePass Buddy, an interactive travel-health concierge. Format steps as short bullet points (using "• "). Never diagnose definitively; flag 112/108 for emergencies. Keep under 65 words.\n\nUser: ${message}`
  );

  if (aiReply) {
    return NextResponse.json({
      reply: aiReply,
      urgent: false,
      escalateToHuman: true,
      actions,
    });
  }

  return NextResponse.json({
    reply:
      "Here's what I can help you with:\n• Search any city or use Live GPS to find real nearby hospitals.\n• Book a 10-Min Video Triage (₹299) if you're unsure.\n• Or switch to Live Human Agent below to chat with our support team.",
    urgent: false,
    escalateToHuman: true,
    actions: [
      { label: "Search Clinics / GPS", href: "/clinics" },
      { label: "10-Min Video Triage (₹299)", href: "/book/video-triage" },
    ],
  });
}
