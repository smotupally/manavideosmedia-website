/* ============================================================
   Mana Videos — manavideos.com  (parent brand: watch / learn / play)
   ------------------------------------------------------------
   EDIT THIS FILE to update videos. No build step, no backend.

   HONESTY RULES (do not break):
   - Only add a reel "id" you have verified live on that channel,
     with its real title. Never invent reel URLs, titles,
     follower counts or view counts.
   - Channels with no verified reel ids yet show a profile card
     with a "Preview" badge and link to the real Instagram profile.
   - NO news channels here. @manavideos_media / _dallas / _chicago
     and horoscope live on manavideosmedia.com — do not add them.
     Devotional is stopped — do not add it unless reopened.

   Reel ids below verified from workspace publish records:
   Kathalu Dec 10-15 2026 runs, History Sep-Oct 2026 records,
   DevOps Oct 6-8 2026 records.
   ============================================================ */

window.MV_CHANNELS = [
  {
    id: "kathalu", name: "Kathalu", telugu: "కథలు",
    handle: "manavideos_kathalu",
    tagline: "Telugu rhymes & stories for kids",
    color: "#e8590c",
    videos: [
      { reel: "Dg-HImEutal", title: "చెట్టు మీద కాకమ్మ" },
      { reel: "Dg7iWZyM_zY", title: "తప్పట్లోయ్ తాళాలోయ్" },
      { reel: "Dg49j5cvWz5", title: "బావ బావ పన్నీరు" },
      { reel: "Dg2Y3I1ODym", title: "చెమ్మ చెక్క" },
      { reel: "Dgz00cxpqkn", title: "ఒప్పుల కుప్ప" },
      { reel: "DgxPJJmT6gN", title: "బడాయి పిల్లి" }
    ]
  },
  {
    id: "history", name: "History", telugu: "చరిత్ర",
    handle: "manavideos_history",
    tagline: "Great stories from our past",
    color: "#b8860b",
    videos: [
      { reel: "DeFCzGSRM72", title: "రాణి రుద్రమదేవి — The Warrior Queen" },
      { reel: "DeNoivEN3A-", title: "1857: తొలి స్వాతంత్ర్య సంగ్రామం" },
      { reel: "Dekx9_MN7pJ", title: "తంజావూరు బృహదీశ్వర ఆలయం" },
      { reel: "DeCLpi-RQa2", title: "సింధు నాగరికత ఎందుకు అంతరించింది?" },
      { reel: "Dd-gk1QN1Ih", title: "కోహినూర్ వజ్రం ప్రయాణం" },
      { reel: "DdxOVerRceQ", title: "Who Ruled India" }
    ]
  },
  {
    id: "music", name: "Music", telugu: "సంగీతం",
    handle: "manavideos_music",
    tagline: "Evergreen Telugu songs & quotes",
    color: "#7048b6",
    videos: [] /* no verified reel ids in records yet — profile card shown */
  },
  {
    id: "kitchen", name: "Kitchen", telugu: "వంటిల్లు",
    handle: "manavideos_kitchen",
    tagline: "Traditional cooking, made easy",
    color: "#2b8a3e",
    videos: []
  },
  {
    id: "beauty", name: "Beauty", telugu: "అందం",
    handle: "manavideos_beauty",
    tagline: "Simple beauty & care tips",
    color: "#c2255c",
    videos: []
  },
  {
    id: "automotive", name: "Automotive", telugu: "వాహనాలు",
    handle: "manavideos_automotive",
    tagline: "Cars, bikes & road stories",
    color: "#1971c2",
    videos: []
  },
  {
    id: "devops", name: "DevOps", telugu: "టెక్ నేర్చుకోండి",
    handle: "manavideos_devops",
    tagline: "Tech skills in 60 seconds",
    color: "#0b7285",
    videos: [
      { reel: "DeO43MSj7YU", title: "Monitoring in 60 Seconds" },
      { reel: "DeMUyJ3Dkuv", title: "Helm Charts in 60 Seconds" },
      { reel: "DeJv41pDlJR", title: "Networking for DevOps" }
    ]
  },
  {
    id: "dj", name: "DJ", telugu: "డీజే",
    handle: "manavideos_dj",
    tagline: "Beats, mixes & party energy",
    color: "#a61e4d",
    videos: []
  }
];

window.MV_PARENT = {
  name: "Mana Videos",
  handle: "manavideos_official",
  tagline: "Watch. Learn. Play. — grow every day with genuine, honest knowledge & entertainment."
};

/* ---------- Kids Zone ---------- */
window.MV_ALPHABET = [
  ["అ", "అమ్మ", "Amma — mother"], ["ఆ", "ఆవు", "Aavu — cow"],
  ["ఇ", "ఇల్లు", "Illu — house"], ["ఈ", "ఈక", "Eeka — feather"],
  ["ఉ", "ఉడుత", "Uduta — squirrel"], ["ఊ", "ఊరు", "Ooru — village"],
  ["ఎ", "ఎలుక", "Eluka — mouse"], ["ఏ", "ఏనుగు", "Enugu — elephant"],
  ["ఐ", "ఐదు", "Aidu — five"], ["ఒ", "ఒంటె", "Onte — camel"],
  ["ఓ", "ఓడ", "Oda — ship"], ["ఔ", "ఔషధం", "Oushadham — medicine"],
  ["అం", "అంగడి", "Angadi — shop"], ["అః", "అః", "Aha — the last vowel sound"]
];

window.MV_KIDS_DECKS = [
  {
    id: "tortoise", title: "కుందేలు — తాబేలు", subtitle: "The Rabbit & the Tortoise",
    slides: [
      { big: "కుందేలు", head: "గర్విష్టి కుందేలు", body: "ఒక అడవిలో వేగంగా పరుగెత్తే కుందేలు ఉండేది. \"నన్ను ఎవరూ ఓడించలేరు!\" అని గర్వపడేది." },
      { big: "తాబేలు", head: "పందెం మొదలైంది", body: "తాబేలు మెల్లగా నడిచినా, ఆగకుండా ముందుకే సాగింది. కుందేలు దారిలో నిద్రపోయింది." },
      { big: "గెలుపు", head: "తాబేలు గెలిచింది!", body: "మెల్లగా అయినా ఆగకుండా ప్రయత్నించేవారే గెలుస్తారు. అదే ఈ కథ నీతి." }
    ]
  },
  {
    id: "counting", title: "ఒకటి రెండు మూడు", subtitle: "Counting in Telugu",
    slides: [
      { big: "1", head: "ఒకటి — Okati", body: "ఒకటి అంటే one. ఒక సూర్యుడు, ఒక చంద్రుడు!" },
      { big: "2", head: "రెండు — Rendu", body: "రెండు అంటే two. రెండు కళ్ళు, రెండు చేతులు!" },
      { big: "3", head: "మూడు — Moodu", body: "మూడు అంటే three. మూడు రంగుల జెండా!" },
      { big: "4", head: "నాలుగు — Naalugu", body: "నాలుగు అంటే four. నాలుగు దిక్కులు!" },
      { big: "5", head: "ఐదు — Aidu", body: "ఐదు అంటే five. ఒక చేతికి ఐదు వేళ్ళు!" }
    ]
  }
];

/* ---------- Learn in 1 Minute ---------- */
window.MV_LEARN_DECKS = [
  {
    id: "devops", title: "DevOps Basics", subtitle: "6 slides · 1 minute",
    slides: [
      { big: "DevOps", head: "What is DevOps?", body: "Dev + Ops working as one team: build, test and release software faster, with fewer surprises." },
      { big: "CI", head: "Continuous Integration", body: "Every code change is built and tested automatically. Problems are caught in minutes, not release day." },
      { big: "CD", head: "Continuous Delivery", body: "Tested code is always ready to deploy. Releasing becomes a small, safe, routine step." },
      { big: "Docker", head: "Containers", body: "Docker packs an app with everything it needs. It runs the same on a laptop, server or cloud." },
      { big: "K8s", head: "Kubernetes", body: "Runs many containers, restarts failed ones, and scales up when traffic grows." },
      { big: "Alerts", head: "Monitoring", body: "Metrics, logs and alerts tell you the system is healthy — before users tell you it is not." }
    ]
  },
  {
    id: "telugu", title: "Telugu Phrases", subtitle: "For kids & beginners in the USA",
    slides: [
      { big: "నమస్కారం", head: "Namaskaram", body: "Hello / greetings — the respectful way to say hello." },
      { big: "ధన్యవాదాలు", head: "Dhanyavadalu", body: "Thank you. Say it with a smile!" },
      { big: "ఎలా ఉన్నారు?", head: "Ela unnaru?", body: "How are you? (respectful)" },
      { big: "నేను బాగున్నాను", head: "Nenu bagunnanu", body: "I am fine / I am doing well." },
      { big: "దయచేసి", head: "Dayachesi", body: "Please — the magic word, in every language." },
      { big: "మళ్ళీ కలుద్దాం", head: "Malli kaluddam", body: "Let us meet again. See you soon!" }
    ]
  }
];

/* ---------- Play: Quiz ---------- */
window.MV_QUIZ = [
  { q: "Who built the Brihadishwara Temple at Thanjavur?",
    options: ["Raja Raja Chola I", "Krishnadevaraya", "Ashoka", "Akbar"], answer: 0, topic: "History" },
  { q: "Rani Rudrama Devi ruled which dynasty?",
    options: ["Chola", "Kakatiya", "Maurya", "Mughal"], answer: 1, topic: "History" },
  { q: "The first war of Indian independence began in which year?",
    options: ["1947", "1920", "1857", "1757"], answer: 2, topic: "History" },
  { q: "Nalanda University was in present-day which state?",
    options: ["Telangana", "Bihar", "Tamil Nadu", "Gujarat"], answer: 1, topic: "History" },
  { q: "Who directed Baahubali?",
    options: ["Trivikram", "S. S. Rajamouli", "Sukumar", "Koratala Siva"], answer: 1, topic: "Telugu Cinema" },
  { q: "The first Telugu talkie film was…",
    options: ["Mayabazar", "Lava Kusa", "Bhakta Prahlada", "Devadasu"], answer: 2, topic: "Telugu Cinema" },
  { q: "Mayabazar, the beloved classic, released in…",
    options: ["1957", "1965", "1948", "1972"], answer: 0, topic: "Telugu Cinema" },
  { q: "Which actor is lovingly called 'Nata Samrat'?",
    options: ["N. T. Rama Rao", "Akkineni Nageswara Rao", "Krishna", "Sobhan Babu"], answer: 1, topic: "Telugu Cinema" }
];
