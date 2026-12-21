/* Mana Videos Media — EN | తెలుగు UI toggle (2026-12-18).
   Loaded on every page via navfix.js. Translates UI chrome only (nav,
   header, footer, search, section headings, buttons, form labels);
   article headlines/body stay exactly as published. Choice persists
   in localStorage (mvLang); default English. */
(function () {
  if (window.__mvLang) return;
  window.__mvLang = true;

  var TE = {
    'Today': 'ఈరోజు', 'Home': 'హోమ్', 'News': 'వార్తలు', 'News ▾': 'వార్తలు ▾',
    'All Stories': 'అన్ని వార్తలు', 'Community News': 'కమ్యూనిటీ వార్తలు',
    'Politics': 'రాజకీయాలు', 'NRI Hub': 'ఎన్నారై హబ్',
    'Visa & Immigration': 'వీసా, ఇమిగ్రేషన్', 'Archive': 'పాత వార్తలు',
        'Matrimony': 'వివాహం', 'About': 'మా గురించి',
    'Contact': 'సంప్రదించండి', 'Contact Us': 'మమ్మల్ని సంప్రదించండి',
    'Stories': 'వార్తలు', 'Search': 'వెతకండి', 'Close': 'మూసివేయండి',
    'Explore': 'చూడండి', 'Categories': 'విభాగాలు', 'Connect': 'కలవండి',
    'Instagram': 'ఇన్‌స్టాగ్రామ్', 'LATEST': 'తాజా వార్తలు',
    'USA Telugu News, Every Morning & Evening': 'అమెరికా తెలుగు వార్తలు, ప్రతి ఉదయం, సాయంత్రం',
    'USA Telugu News, Every Morning & Evening  •': 'అమెరికా తెలుగు వార్తలు, ప్రతి ఉదయం, సాయంత్రం •',
    'Helping our people grow every day with the knowledge we give — genuine, honest day-to-day info for the Telugu diaspora.':
      'మనం ఇచ్చే జ్ఞానంతో మనవాళ్లు ప్రతిరోజూ ఎదగాలి — అమెరికాలోని తెలుగువారి కోసం నిజమైన, నమ్మకమైన రోజువారీ సమాచారం.',
    'All rights reserved.': 'అన్ని హక్కులు మావే.',
    'Latest Stories': 'తాజా వార్తలు', 'Latest Reels': 'తాజా రీల్స్',
    'View all →': 'అన్నీ చూడండి →',
    'Follow →': 'ఫాలో అవ్వండి →', 'Read Latest Stories': 'తాజా వార్తలు చదవండి',
    'Follow on Instagram': 'ఇన్‌స్టాగ్రామ్‌లో ఫాలో అవ్వండి',
    'Get in Touch': 'మమ్మల్ని సంప్రదించండి',
    'Reach out →': 'మాట్లాడండి →', 'Related Stories': 'ఇంకా వార్తలు', 'Popular topics': 'ప్రాచుర్యం పొందిన అంశాలు',
    'Continue Reading': 'చదవడం కొనసాగించండి', 'Clear': 'తుడిచేయండి',
    '← Newer Story': '← కొత్త వార్త', 'Older Story →': 'పాత వార్త →',
    'Visa Help': 'వీసా సహాయం', 'Reels': 'రీల్స్', 'Events': 'కార్యక్రమాలు', 'Corrections': 'సవరణలు', 'Roundup Reels': 'రౌండప్ రీల్స్', 'Community Events': 'కమ్యూనిటీ కార్యక్రమాలు', 'Corrections & Sources': 'సవరణలు, వనరులు', 'Visa & Consulate Help': 'వీసా, కాన్సులేట్ సహాయం', 'Saved Stories': 'సేవ్ చేసిన వార్తలు',
    'Browse all stories →': 'అన్ని వార్తలు చూడండి →',
    'stories': 'వార్తలు',
    'H-1B, H-4, green card, PERM and USCIS updates that affect Telugu families in the USA, newest first.':
      'అమెరికాలోని తెలుగు కుటుంబాలను ప్రభావితం చేసే H-1B, H-4, గ్రీన్ కార్డ్, PERM, USCIS వార్తలు — తాజావి ముందు.',
    'Events, achievements, safety updates and stories from the Telugu community across America, newest first.':
      'అమెరికా అంతటా తెలుగువారి కార్యక్రమాలు, విజయాలు, భద్రతా వార్తలు — తాజావి ముందు.',
    'Congress, elections, bills and policy changes that matter to Telugu America, newest first.':
      'తెలుగు అమెరికాకు ముఖ్యమైన కాంగ్రెస్, ఎన్నికలు, బిల్లులు, విధాన మార్పుల వార్తలు — తాజావి ముందు.',
    'India-US travel, flights, consular updates and diaspora news for Telugu families, newest first.':
      'తెలుగు కుటుంబాల కోసం భారత్-అమెరికా ప్రయాణం, విమానాలు, కాన్సులేట్ వార్తలు — తాజావి ముందు.',
    'Share this story:': 'ఈ వార్తను షేర్ చేయండి:', 'Copy Link': 'లింక్ కాపీ చేయండి',
    'All': 'అన్నీ', 'Filter by date:': 'తేదీ ప్రకారం చూడండి:',
    'About Mana Videos Media': 'మన వీడియోస్ మీడియా గురించి',
    'Follow the News Where You Already Are': 'మీరు ఉన్నచోటే వార్తలు ఫాలో అవ్వండి',
    'Business Email': 'బిజినెస్ ఇమెయిల్', 'Instagram DM': 'ఇన్‌స్టాగ్రామ్ మెసేజ్',
    'Your Name': 'మీ పేరు', 'Your Email': 'మీ ఇమెయిల్', 'Topic': 'అంశం',
    'Message': 'మీ మాట', 'Send Message': 'పంపండి',
    'Your Rashi': 'మీ రాశి', "Partner's Rashi": 'భాగస్వామి రాశి',
    'Check Compatibility': 'పొంతన చూడండి',
    'Mana Matrimony': 'మన వివాహం', 'Simple, Transparent Pricing': 'సులభమైన, స్పష్టమైన ధరలు',
    'Free': 'ఉచితం', 'Premium': 'ప్రీమియం', 'Elite': 'ఎలైట్',
    'Why Mana Matrimony?': 'మన వివాహం ఎందుకు?',
    'Create Your Free Profile': 'ఉచిత ప్రొఫైల్ పెట్టండి',
    'Create Free Profile': 'ఉచిత ప్రొఫైల్ పెట్టండి', 'View Plans': 'ప్లాన్లు చూడండి',
    'Get Started': 'మొదలుపెట్టండి', 'Choose Premium': 'ప్రీమియం తీసుకోండి',
    'Choose Elite': 'ఎలైట్ తీసుకోండి', 'Get Curated Matches': 'సరిపోయే సంబంధాలు చూడండి',
    'Contact Now': 'ఇప్పుడే సంప్రదించండి', 'Looking for': 'కావాల్సింది',
    'Your Name *': 'మీ పేరు *', 'Email *': 'ఇమెయిల్ *', 'Phone': 'ఫోన్',
    'Age Range': 'వయసు', 'Location': 'ఊరు', 'Profession': 'ఉద్యోగం',
    'About / Preferences': 'మీ గురించి / మీకు కావాల్సినవి',
    'Advertise': 'ప్రకటన ఇవ్వండి', '⟳ Refresh': '⟳ మళ్లీ చూడండి',
    'Telugu Diaspora News • USA': 'తెలుగువారి వార్తలు • అమెరికా',
    'Install': 'ఇన్‌స్టాల్ చేయండి',
    'For Telugu Families in the USA & India': 'అమెరికా, భారతదేశంలోని తెలుగు కుటుంబాల కోసం',
    'Family-oriented Telugu matchmaking for our community in America and back home. Tell us what you are looking for, and we share curated matches privately — no public profile, no casual dating.':
      'అమెరికాలోనూ, స్వదేశంలోనూ ఉన్న మన తెలుగువారి కోసం కుటుంబ పద్ధతిలో సంబంధాలు చూస్తాం. మీకు కావాల్సింది చెప్పండి, సరిపోయే సంబంధాలు మీకు మాత్రమే పంపుతాం — పబ్లిక్ ప్రొఫైల్ ఉండదు, క్యాజువల్ డేటింగ్ కాదు.',
    'How It Works': 'ఇది ఎలా పనిచేస్తుంది', 'Free to start': 'మొదలుపెట్టడం ఉచితం',
    'Privacy-first': 'మీ వివరాలు మీవే', 'Parents welcome': 'తల్లిదండ్రులూ రావచ్చు',
    'USA & India matches': 'అమెరికా, భారతదేశ సంబంధాలు',
    'Made for Telugu families — whether you are in Dallas, Houston, Chicago or Hyderabad, and whether you are searching for yourself or for your son or daughter.':
      'తెలుగు కుటుంబాల కోసమే — మీరు డల్లాస్, హ్యూస్టన్, చికాగో, హైదరాబాద్ ఎక్కడున్నా, మీ కోసమైనా మీ కొడుకు, కూతురి కోసమైనా చూడవచ్చు.',
    'Tell us about the profile': 'ప్రొఫైల్ గురించి చెప్పండి',
    'Fill the short Quick Match form below. It takes about two minutes, and starting is completely free.':
      'కింద ఉన్న చిన్న ఫారం నింపండి. రెండు నిమిషాలు పడుతుంది, మొదలుపెట్టడం పూర్తిగా ఉచితం.',
    'We review by hand': 'మేమే చూస్తాం',
    'Every request is read by a person, not just a computer. We may write back to confirm details before matching.':
      'ప్రతి అభ్యర్థనను ఒక మనిషే చదువుతారు, కంప్యూటర్ మాత్రమే కాదు. సంబంధాలు చూసే ముందు వివరాలు నిర్ధారించుకోవడానికి మీకు రాయవచ్చు.',
    'Matches shared privately': 'సంబంధాలు మీకు మాత్రమే',
    'Suitable profiles are shared with you directly. Your contact details go to the other family only with your consent.':
      'సరిపోయే ప్రొఫైళ్లు నేరుగా మీకే పంపుతాం. మీ ఫోన్, ఇమెయిల్ అవతలి కుటుంబానికి మీరు ఒప్పుకుంటేనే వెళ్తాయి.',
    'Families meet and decide': 'కుటుంబాలు కలిసి నిర్ణయించుకుంటాయి',
    'Talk, involve both families, check horoscopes if you wish — the decision is always yours, at your pace.':
      'మాట్లాడుకోండి, రెండు కుటుంబాలనూ కలపండి, కావాలంటే జాతకాలు చూసుకోండి — నిర్ణయం ఎప్పుడూ మీదే, మీ వేగంతోనే.',
    'What a Profile Looks Like': 'ప్రొఫైల్ ఎలా ఉంటుంది',
    'Real profiles are never shown publicly. These samples only show the kind of details families share with us.':
      'నిజమైన ప్రొఫైళ్లు ఎప్పుడూ పబ్లిక్‌గా చూపించం. కుటుంబాలు మాతో ఏ వివరాలు పంచుకుంటాయో చూపించడానికే ఈ నమూనాలు.',
    'SAMPLE': 'నమూనా',
    'Sample profiles are illustrative only — not real members. Real profiles are shared privately, only with consent.':
      'ఇవి నమూనా ప్రొఫైళ్లు మాత్రమే — నిజమైన సభ్యులు కాదు. నిజమైన ప్రొఫైళ్లు ఒప్పుకుంటేనే, మీకు మాత్రమే పంపుతాం.',
    'MOST POPULAR': 'ఎక్కువమంది తీసుకునేది', 'forever free': 'ఎప్పుడూ ఉచితం',
    '3 months': '3 నెలలు', '6 months': '6 నెలలు',
    'approx. $0': 'సుమారు $0', 'approx. $54': 'సుమారు $54', 'approx. $162': 'సుమారు $162',
    'Create profile': 'ప్రొఫైల్ పెట్టండి', 'Browse matches': 'సంబంధాలు చూడండి',
    'First consultation free': 'మొదటి సంప్రదింపు ఉచితం', 'Basic search filters': 'సాధారణ వెతుకులాట',
    'Everything in Free': 'ఉచితంలో ఉన్నవన్నీ', 'Verified badge': 'నిర్ధారించిన గుర్తు',
    'Unlimited messaging': 'ఎన్ని మెసేజ్‌లైనా', 'View contact details': 'సంప్రదింపు వివరాలు చూడండి',
    'Priority matching': 'ముందుగా సంబంధాలు', 'Dedicated advisor': 'మీ కోసమే ఒక సలహాదారు',
    'Everything in Premium': 'ప్రీమియంలో ఉన్నవన్నీ', 'Personal matchmaker': 'మీ కోసమే సంబంధాలు చూసేవారు',
    'Horoscope matching': 'జాతక పొంతన', 'Family meetings arranged': 'కుటుంబాల కలయిక ఏర్పాటు',
    'Background verification': 'వివరాల నిర్ధారణ',
    'Dollar amounts are approximate, at about ₹92 = $1 (December 2026), and change with the exchange rate. Plans are priced in rupees; we confirm all details by email before any payment.':
      'డాలర్ల మొత్తాలు సుమారుగా, సుమారు ₹92 = $1 (డిసెంబర్ 2026) లెక్కన; మారకం రేటుతో మారుతాయి. ప్లాన్లు రూపాయల్లోనే; ఏ చెల్లింపుకైనా ముందు అన్ని వివరాలు ఇమెయిల్‌లో నిర్ధారిస్తాం.',
    'Reviewed by Hand': 'మనుషులే చూస్తారు',
    'Every request is read by a person. Verification steps happen before contact details are shared.':
      'ప్రతి అభ్యర్థనను ఒక మనిషే చదువుతారు. సంప్రదింపు వివరాలు ఇచ్చే ముందు నిర్ధారణ జరుగుతుంది.',
    'Privacy Protected': 'మీ వివరాలు సురక్షితం',
    'No public profile. Your contact details are shared only with your consent, and we never sell your information.':
      'పబ్లిక్ ప్రొఫైల్ ఉండదు. మీ వివరాలు మీరు ఒప్పుకుంటేనే ఇస్తాం, మీ సమాచారం ఎప్పుడూ అమ్మం.',
    'Community Focused': 'మన సమాజం కోసమే',
    'Telugu families in USA & India. Cultural fit matters.':
      'అమెరికా, భారతదేశంలోని తెలుగు కుటుంబాలు. మన సంస్కృతి కలవడం ముఖ్యం.',
    'Serious Matches': 'నిజమైన సంబంధాలే',
    'No casual dating. Marriage-minded profiles only.': 'క్యాజువల్ డేటింగ్ కాదు. పెళ్లి కోసమే వచ్చిన ప్రొఫైళ్లు మాత్రమే.',
    'Stay safe:': 'జాగ్రత్త:',
    'never send money to another profile or family, whatever the reason. We will never ask you to pay a profile directly. If anything feels wrong, write to us at manavideosmedia@gmail.com and we will look into it.':
      'ఏ కారణం చెప్పినా అవతలి ప్రొఫైల్‌కు, కుటుంబానికి డబ్బు పంపకండి. ప్రొఫైల్‌కు నేరుగా చెల్లించమని మేము ఎప్పుడూ అడగం. ఏదైనా తేడాగా అనిపిస్తే manavideosmedia@gmail.com కు రాయండి, మేము చూస్తాం.',
    'Common Questions': 'సాధారణ ప్రశ్నలు',
    'Is it really free to start?': 'మొదలుపెట్టడం నిజంగా ఉచితమేనా?',
    'Yes. Creating your profile and the first consultation are free. Paid plans only add features like priority matching and a dedicated advisor.':
      'అవును. ప్రొఫైల్ పెట్టడం, మొదటి సంప్రదింపు ఉచితం. డబ్బు ప్లాన్లలో ముందుగా సంబంధాలు, మీ కోసమే సలహాదారు లాంటి అదనపు సౌకర్యాలు మాత్రమే.',
    'I am a parent searching for my son or daughter. Can I register?':
      'నేను తల్లిని/తండ్రిని, నా కొడుకు, కూతురి కోసం చూస్తున్నాను. నేను నమోదు చేయవచ్చా?',
    'Yes — many of our families search this way. Choose "My son" or "My daughter" in the form, and tell us about them in the preferences box.':
      'చేయవచ్చు — మన కుటుంబాల్లో చాలామంది ఇలాగే చూస్తారు. ఫారంలో "నా కొడుకు" లేదా "నా కూతురు" ఎంచుకుని, వారి గురించి రాయండి.',
    'Who can see my profile and contact details?': 'నా ప్రొఫైల్, నా వివరాలు ఎవరు చూడగలరు?',
    'Your profile is not public. We share suitable matches privately, and your phone or email goes to the other family only after you agree.':
      'మీ ప్రొఫైల్ పబ్లిక్ కాదు. సరిపోయే సంబంధాలు మీకు మాత్రమే పంపుతాం; మీ ఫోన్, ఇమెయిల్ మీరు ఒప్పుకున్నాకే అవతలి కుటుంబానికి వెళ్తాయి.',
    'How do I receive matches?': 'సంబంధాలు నాకు ఎలా వస్తాయి?',
    'After we review your request, we write to your email with suitable profiles. Reply to that email to tell us who interests you, and we take it from there.':
      'మీ అభ్యర్థన చూశాక, సరిపోయే ప్రొఫైళ్లతో మీ ఇమెయిల్‌కు రాస్తాం. ఎవరు నచ్చారో ఆ ఇమెయిల్‌కు జవాబివ్వండి, తర్వాతది మేము చూసుకుంటాం.',
    'Do you check horoscopes?': 'జాతకాలు చూస్తారా?',
    'Horoscope matching is included in the Elite plan. You can also try our free rashi compatibility check at manavideos.com/horoscope.':
      'ఎలైట్ ప్లాన్‌లో జాతక పొంతన ఉంది. manavideos.com/horoscope లో ఉచిత రాశి పొంతన కూడా చూసుకోవచ్చు.',
    'How do I pay for Premium or Elite?': 'ప్రీమియం, ఎలైట్‌కు ఎలా చెల్లించాలి?',
    'Tell us your plan in the form and we confirm everything by email before any payment. Never pay anyone who contacts you claiming to be a match.':
      'ఫారంలో మీ ప్లాన్ చెప్పండి, ఏ చెల్లింపుకైనా ముందు అన్నీ ఇమెయిల్‌లో నిర్ధారిస్తాం. సంబంధం అని చెప్పి వచ్చినవారికి ఎప్పుడూ డబ్బు ఇవ్వకండి.',
    'Quick Match Request': 'సంబంధం కోసం అభ్యర్థన',
    'Profile for': 'ఎవరి కోసం', 'Myself': 'నా కోసం', 'My son': 'నా కొడుకు',
    'My daughter': 'నా కూతురు', 'My brother': 'నా అన్న/తమ్ముడు', 'My sister': 'నా అక్క/చెల్లి',
    'Bride': 'వధువు', 'Groom': 'వరుడు',
    'Phone (optional)': 'ఫోన్ (ఇష్టమైతే)', 'Plan interest': 'ఏ ప్లాన్ కావాలి',
    'Free — start free': 'ఉచితం — ఉచితంగా మొదలుపెట్టండి',
    'Premium — ₹4,999 / 3 months': 'ప్రీమియం — ₹4,999 / 3 నెలలు',
    'Elite — ₹14,999 / 6 months': 'ఎలైట్ — ₹14,999 / 6 నెలలు',
    'Not sure yet': 'ఇంకా నిర్ణయించలేదు',
    'Matches are sent to this email. Please double-check it.':
      'సంబంధాలు ఈ ఇమెయిల్‌కే పంపుతాం. ఒకసారి సరిచూసుకోండి.',
    'Education, family, where you are settled, and what matters to you — anything that helps us match well.':
      'చదువు, కుటుంబం, ఎక్కడ స్థిరపడ్డారు, మీకు ఏది ముఖ్యం — మంచి సంబంధం చూడటానికి సహాయపడేది ఏదైనా రాయండి.',
    'I agree that Mana Videos Media may contact me about matches and share my details with a suitable family only after asking me first.':
      'సంబంధాల గురించి మన వీడియోస్ మీడియా నన్ను సంప్రదించవచ్చని, నా వివరాలు సరిపోయే కుటుంబానికి నన్ను ముందు అడిగాకే ఇవ్వాలని నేను ఒప్పుకుంటున్నాను.',
    'Page Not Found': 'పేజీ దొరకలేదు',
    'Sorry, this page has moved or no longer exists. Try searching for the story, or head to today’s news.':
      'క్షమించండి, ఈ పేజీ మారిపోయింది లేదా ఇప్పుడు లేదు. వార్తను వెతికి చూడండి, లేదా ఈరోజు వార్తలు చదవండి.',
    'Go to Home': 'హోమ్‌కు వెళ్లండి', 'Today’s News': 'ఈరోజు వార్తలు',
    'Submitting opens your email app with the details filled in — nothing is sent until you press send there. Your information is completely private. We never spam.':
      'పంపితే మీ వివరాలతో మీ ఇమెయిల్ యాప్ తెరుచుకుంటుంది — అక్కడ పంపే బటన్ నొక్కేవరకు ఏదీ వెళ్లదు. మీ సమాచారం పూర్తిగా మీదే. మేము స్పామ్ చేయం.',
  };
  var PLACEHOLDERS = {
    'Search all stories… try H-1B, recall, Dallas': 'వార్తలు వెతకండి… H-1B, recall, Dallas అని చూడండి',
    'Search stories… (try H-1B, Dallas)': 'వార్తలు వెతకండి… (H-1B, Dallas)',
    'Search the archive… (try H-1B, Dallas)': 'పాత వార్తలు వెతకండి… (H-1B, Dallas)',
    "Tell us what's on your mind…": 'మీ మనసులో ఉన్నది చెప్పండి…',
    'e.g. Ravi Kumar': 'ఉదా. రవి కుమార్', 'City, State': 'ఊరు, రాష్ట్రం',
    'e.g. Software Engineer': 'ఉదా. సాఫ్ట్‌వేర్ ఇంజనీర్',
    "Tell us about yourself and what you're looking for...": 'మీ గురించి, మీకు కావాల్సిన సంబంధం గురించి చెప్పండి...'
  };
  var ARIA = { 'Search all stories': 'అన్ని వార్తలు వెతకండి', 'Close': 'మూసివేయండి',
    'Back to top': 'పైకి వెళ్లండి' };

  var lang = 'en';
  try { if (localStorage.getItem('mvLang') === 'te') lang = 'te'; } catch (e) {}

  var css = [
    '.mv-lang{display:inline-flex;flex:0 0 auto;margin-left:10px;border:1px solid #d4af37;',
    'border-radius:999px;overflow:hidden;font:600 13px "Noto Sans","Noto Sans Telugu",sans-serif}',
    '.mv-lang button{background:transparent;border:0;color:#d4af37;padding:7px 12px;min-height:44px;cursor:pointer;',
    'font:inherit;letter-spacing:.4px}',
    '.mv-lang button[aria-pressed="true"]{background:#d4af37;color:#0a1628}',
    '@media (max-width:640px){.mv-lang{margin-left:6px}.mv-lang button{padding:7px 9px}}'
  ].join('');

  /* Chrome scope: never article body / card headlines. Root-page headings
     and known-label buttons are handled by exact-text match below. */
  var SCOPE = 'header,.topbar,.mainnav,footer,.kicker,.mv-search-panel,.mv-search-btn,' +
    '#mv-install,.section-head,.more,.share-label,.share-btn,.ticker-label,' +
    '.related-stories>h2,.related-stories>h3,.mv-recent,.mv-prevnext,.mv-search-filters,label,.btn,button,a.more,.mat-hero,.mat-section,.not-found,.saved-page,.category-intro,.category-count';
  var originals = new WeakMap();

  function translateNode(node) {
    var raw = node.nodeValue, key = raw.trim();
    if (!key) return;
    var rec = originals.get(node);
    if (!rec || (raw !== rec.orig && raw !== rec.rendered)) {
      rec = { orig: raw, rendered: raw }; originals.set(node, rec);
    }
    var orig = rec.orig, okey = orig.trim();
    if (lang === 'te' && TE[okey]) {
      rec.rendered = orig.replace(okey, TE[okey]); if (node.nodeValue !== rec.rendered) node.nodeValue = rec.rendered;
    } else if (lang === 'te' && /^(Loading stories|Searching \d+ stories|Search is unavailable|\d+\+? results? for|No stories found)/.test(okey)) {
      var t = okey
        .replace(/^Loading stories…$/, 'వార్తలు వస్తున్నాయి…')
        .replace(/^Searching (\d+) stories\. Type a keyword above\.$/, '$1 వార్తల్లో వెతుకుతున్నాం. పైన ఒక పదం రాయండి.')
        .replace(/^Search is unavailable right now\. Please try again shortly\.$/, 'వెతకడం ఇప్పుడు పనిచేయడం లేదు. కొంచెం సేపటి తర్వాత మళ్లీ చూడండి.')
        .replace(/^(\d+\+?) results? for (.+)$/, '$2 కోసం $1 ఫలితాలు')
        .replace(/^No stories found for (.+)\. Try a shorter keyword, like H-1B or Dallas\.$/,
          '$1 కోసం వార్తలు దొరకలేదు. H-1B లేదా Dallas లాంటి చిన్న పదం చూడండి.');
      rec.rendered = orig.replace(okey, t); if (node.nodeValue !== rec.rendered) node.nodeValue = rec.rendered;
    } else if (lang === 'en' && node.nodeValue !== orig) {
      rec.rendered = orig; node.nodeValue = orig;
    }
  }
  function applyTo(root) {
    var els = [];
    if (root.nodeType === 1) {
      if (root.matches && root.matches(SCOPE)) els.push(root);
      if (root.querySelectorAll) els = els.concat([].slice.call(root.querySelectorAll(SCOPE)));
    }
    /* Root-page (non-article) h1/h2 known headings */
    if (!/\/articles\//.test(location.pathname)) {
      els = els.concat([].slice.call(document.querySelectorAll('h1,h2')));
    }
    els.forEach(function (el) {
      if (el.closest && el.closest('.article-body,.card,.related-card')) return;
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      var n; while ((n = walker.nextNode())) translateNode(n);
    });
    document.querySelectorAll('[placeholder]').forEach(function (el) {
      if (!el.dataset.mvPh) el.dataset.mvPh = el.getAttribute('placeholder');
      var o = el.dataset.mvPh;
      el.setAttribute('placeholder', lang === 'te' && PLACEHOLDERS[o] ? PLACEHOLDERS[o] : o);
    });
    document.querySelectorAll('[aria-label]').forEach(function (el) {
      if (!el.dataset.mvAr) el.dataset.mvAr = el.getAttribute('aria-label');
      var o = el.dataset.mvAr;
      el.setAttribute('aria-label', lang === 'te' && ARIA[o] ? ARIA[o] : o);
    });
    document.documentElement.lang = lang === 'te' ? 'te' : 'en';
  }

  function setLang(next) {
    lang = next;
    try { localStorage.setItem('mvLang', next); } catch (e) {}
    document.querySelectorAll('.mv-lang button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.lang === next));
    });
    applyTo(document.body);
  }

  function init() {
    var nav = document.querySelector('.mainnav');
    if (!nav) return;
    var container = nav.querySelector('.container') || nav;
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    var wrap = document.createElement('span');
    wrap.className = 'mv-lang';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Language / భాష');
    wrap.innerHTML =
      '<button type="button" data-lang="en" aria-pressed="' + (lang === 'en') + '">EN</button>' +
      '<button type="button" data-lang="te" aria-pressed="' + (lang === 'te') + '">తెలుగు</button>';
    /* Phones: the toggle lives in the topbar (date row) so the nav
       row stays a single scrollable line of links + compact icons;
       desktop keeps it in the nav. Moves live on resize/rotate. */
    var mq = window.matchMedia('(max-width: 768px)');
    function place() {
      var top = document.querySelector('.topbar .container');
      var host = (mq.matches && top) ? top : container;
      if (wrap.parentElement !== host) {
        /* Desktop order stays toggle, search, saved even if this
           script happens to load after search.js/saved.js. */
        var before = host === container &&
          container.querySelector('.mv-search-btn,.mv-saved-link');
        if (before) container.insertBefore(wrap, before);
        else host.appendChild(wrap);
      }
    }
    place();
    if (mq.addEventListener) mq.addEventListener('change', place);
    wrap.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-lang]');
      if (b) setLang(b.dataset.lang);
    });

    applyTo(document.body);
    /* Search panel / install banner inject later — translate on arrival. */
    new MutationObserver(function (muts) {
      if (lang !== 'te') return;
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType === 1) applyTo(n);
          else if (n.nodeType === 3 && n.parentElement && n.parentElement.closest &&
                   !n.parentElement.closest('.mv-lang') &&
                   n.parentElement.closest(SCOPE) &&
                   !n.parentElement.closest('.article-body,.card,.related-card')) translateNode(n);
        });
        if (m.type === 'characterData') {
          var p = m.target.parentElement;
          if (p && p.closest && !p.closest('.mv-lang') && p.closest(SCOPE) &&
              !p.closest('.article-body,.card,.related-card')) translateNode(m.target);
        }
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else { init(); }
})();
