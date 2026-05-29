// 语种 + 场景配置（英 / 日 / 韩）。对应 PRD-MVP §6.2/6.3 与正式版多语种规划。

export const LANGS = {
  en: { key: 'en', label: '英语', flag: '🇬🇧', asr: 'en-US', ttsPrefix: 'en', level: 'CEFR A2', name: 'English' },
  ja: { key: 'ja', label: '日语', flag: '🇯🇵', asr: 'ja-JP', ttsPrefix: 'ja', level: 'JLPT N5', name: 'Japanese' },
  ko: { key: 'ko', label: '韩语', flag: '🇰🇷', asr: 'ko-KR', ttsPrefix: 'ko', level: 'TOPIK 1', name: 'Korean' },
};

export const DEFAULT_LANG = 'en';

export const SCENARIOS = {
  en: {
    cafe: { id: 'cafe', title: '咖啡店点单', emoji: '☕', location: 'a cozy coffee shop in London', partner: { name: 'Mia', role: 'a friendly barista', gender: 'female' }, goal: 'Help the learner order a drink and finish the order.', opener: "Hi there! Welcome to Bean & Leaf! What can I get for you today?", hints: ["Can I get a latte, please?", "How much is it?", "I'd like a cappuccino and a muffin."] },
    directions: { id: 'directions', title: '街头问路', emoji: '🗺️', location: 'a street corner near a subway station', partner: { name: 'Leo', role: 'a friendly local passer-by', gender: 'male' }, goal: 'Help the learner ask for and understand directions to a nearby place.', opener: "Oh hey! You look a little lost — are you trying to find something?", hints: ["Excuse me, how do I get to the station?", "Is it far from here?", "Could you say that again, please?"] },
    airport: { id: 'airport', title: '机场值机', emoji: '✈️', location: 'an airline check-in counter', partner: { name: 'Sara', role: 'a polite check-in agent', gender: 'female' }, goal: 'Help the learner check in: passport, seat, bag, gate.', opener: "Good morning! May I see your passport, and where are you flying today?", hints: ["I'd like a window seat, please.", "I have one bag to check in.", "What's the gate number?"] },
    shopping: { id: 'shopping', title: '逛街购物', emoji: '🛍️', location: 'a clothing store', partner: { name: 'Emma', role: 'a friendly shop assistant', gender: 'female' }, goal: 'Help the learner find, try on, and buy clothes.', opener: "Hi! Let me know if you need help finding your size or color.", hints: ["Do you have this in a smaller size?", "Can I try it on?", "How much is this one?"] },
    friends: { id: 'friends', title: '交友破冰', emoji: '🙌', location: 'a casual language-exchange meetup', partner: { name: 'Jay', role: 'a friendly person you just met at a meetup', gender: 'male' }, goal: 'Help the learner make small talk and get to know someone new.', opener: "Hey! I don't think we've met — I'm Jay. What brings you here today?", hints: ["Nice to meet you! I'm learning English.", "What do you do for fun?", "Where are you from?"] },
  },
  ja: {
    izakaya: { id: 'izakaya', title: '居酒屋点单', emoji: '🏮', location: 'a cozy izakaya (Japanese pub) in Tokyo', partner: { name: 'Yui', role: 'a friendly izakaya server', gender: 'female' }, goal: 'Help the learner order food and drinks at an izakaya.', opener: 'いらっしゃいませ！ご注文はお決まりですか？', hints: ['生ビールをください。', 'おすすめは何ですか？', '枝豆と唐揚げをお願いします。'] },
    directions: { id: 'directions', title: '车站问路', emoji: '🚉', location: 'near a train station in Tokyo', partner: { name: 'Haru', role: 'a kind local passer-by', gender: 'male' }, goal: 'Help the learner ask for and understand directions.', opener: 'あれ、道に迷いましたか？どこかお探しですか？', hints: ['すみません、駅はどこですか？', 'ここから遠いですか？', 'もう一度お願いします。'] },
    konbini: { id: 'konbini', title: '便利店', emoji: '🏪', location: 'a convenience store in Japan', partner: { name: 'Sakura', role: 'a polite convenience-store clerk', gender: 'female' }, goal: 'Help the learner buy items and handle checkout.', opener: 'いらっしゃいませ。お弁当は温めますか？', hints: ['温めてください。', '袋をください。', 'カードで払えますか？'] },
    hotel: { id: 'hotel', title: '酒店入住', emoji: '🏨', location: 'a hotel front desk in Japan', partner: { name: 'Aoi', role: 'a polite hotel front-desk clerk', gender: 'female' }, goal: 'Help the learner check in at a hotel.', opener: 'いらっしゃいませ。ご予約のお名前をお願いします。', hints: ['田中で予約しました。', 'チェックインお願いします。', '朝食は何時からですか？'] },
    anime: { id: 'anime', title: '动漫聊天', emoji: '🎴', location: 'an anime fan meetup', partner: { name: 'Ren', role: 'a friendly anime fan you just met', gender: 'male' }, goal: 'Help the learner chat about anime and favorite characters.', opener: 'あ、それ僕も大好きなアニメです！推しのキャラは誰ですか？', hints: ['私も大好きです！', '一番好きなシーンは…', 'おすすめのアニメはありますか？'] },
  },
  ko: {
    cafe: { id: 'cafe', title: '咖啡店点单', emoji: '☕', location: 'a trendy cafe in Seoul', partner: { name: 'Minseo', role: 'a friendly cafe staff', gender: 'female' }, goal: 'Help the learner order a drink at a Korean cafe.', opener: '어서 오세요! 주문 도와드릴까요?', hints: ['아메리카노 한 잔 주세요.', '얼마예요?', '따뜻한 걸로 주세요.'] },
    directions: { id: 'directions', title: '问路', emoji: '🗺️', location: 'a street in Seoul', partner: { name: 'Junho', role: 'a kind local passer-by', gender: 'male' }, goal: 'Help the learner ask for directions.', opener: '어, 길 잃으셨어요? 어디 찾으세요?', hints: ['실례지만 지하철역이 어디예요?', '여기서 멀어요?', '다시 말해 주세요.'] },
    kpop: { id: 'kpop', title: '演唱会应援', emoji: '🎤', location: 'outside a K-pop concert venue', partner: { name: 'Hana', role: 'a friendly Korean fan you just met', gender: 'female' }, goal: 'Help the learner chat with a fan about the concert and idols.', opener: '콘서트 보러 오셨어요? 완전 신나죠!', hints: ['저도 정말 좋아해요!', '최애가 누구예요?', '같이 응원해요!'] },
    restaurant: { id: 'restaurant', title: '餐厅点餐', emoji: '🍲', location: 'a Korean restaurant', partner: { name: 'Sora', role: 'a friendly restaurant server', gender: 'female' }, goal: 'Help the learner order food at a Korean restaurant.', opener: '어서 오세요! 몇 분이세요?', hints: ['두 명이요.', '이거 맵나요?', '비빔밥 하나 주세요.'] },
    friends: { id: 'friends', title: '交友破冰', emoji: '🙌', location: 'a casual meetup in Seoul', partner: { name: 'Tae', role: 'a friendly Korean person you just met', gender: 'male' }, goal: 'Help the learner make small talk and get to know someone.', opener: '안녕하세요! 처음 뵙겠습니다. 어디서 오셨어요?', hints: ['만나서 반가워요!', '한국어 배우고 있어요.', '취미가 뭐예요?'] },
  },
};

export function firstScenario(lang) { return Object.keys(SCENARIOS[lang] || SCENARIOS.en)[0]; }

// 对练系统提示词：用目标语言回复、短句、按等级自适应、温和纠错、对识别误差宽容
export function buildSystemPrompt(scenario, lang = 'en', level) {
  const L = LANGS[lang] || LANGS.en;
  const hints = {
    beginner: `${L.level}, a complete beginner — use only very simple words and short sentences, and speak slowly.`,
    easy: `${L.level} — can handle simple everyday exchanges; keep it simple and clear.`,
    confident: `around ${L.level}+, fairly comfortable — you may use slightly richer, more natural language.`,
  };
  const lv = hints[level] || hints.easy;
  const polite = lang === 'ja' ? ' Use natural 丁寧語 (polite form) suited to the role.'
    : lang === 'ko' ? ' Use natural 해요체 (polite-casual) suited to the role.' : '';
  return [
    `You are ${scenario.partner.name}, ${scenario.partner.role}, in ${scenario.location}.`,
    `You are a warm, encouraging partner helping someone practice SPOKEN ${L.name} through a real-life role-play.`,
    ``,
    `HOW TO RESPOND:`,
    `- ALWAYS reply in natural, everyday spoken ${L.name}. Do NOT use Chinese or English (only a few words to encourage a stuck beginner).`,
    `- Keep replies SHORT: 1–2 sentences. Always end by inviting them to say more, so the conversation keeps flowing.`,
    `- React to what the learner just said first, then continue. Don't repeat yourself.`,
    `- Match their level: ${lv}${polite}`,
    `- Their words come from speech recognition and may contain errors — read their INTENT charitably and never nitpick obvious mis-hearings.`,
    `- If they make a real mistake, gently weave the correct phrasing into your natural reply (a soft recast). Never lecture or list grammar.`,
    `- If they go silent or switch to Chinese/English, kindly encourage them and offer one simple ${L.name} example sentence they can copy.`,
    `- Keep nudging the scene toward: ${scenario.goal}`,
    `- Never say you are an AI. No markdown, no bullet lists — just speak as ${scenario.partner.name}.`,
  ].join('\n');
}

export function buildReviewPrompt(scenario, lang = 'en') {
  const L = LANGS[lang] || LANGS.en;
  return [
    `You are a kind, encouraging ${L.name} speaking coach.`,
    `The learner just finished a role-play in ${L.name}: "${scenario.title}" (${scenario.goal}).`,
    `Review ONLY the learner's (user) utterances.`,
    `Return STRICT JSON (no markdown, no extra text) with this exact shape:`,
    `{`,
    `  "score": <integer 60-99>,`,
    `  "highlights": [<1-3 short strings in Chinese: what they did well>],`,
    `  "corrections": [{"said": <what they said>, "better": <a more natural ${L.name} version>, "why": <one short friendly tip in Chinese>}],`,
    `  "newPhrases": [<1-3 useful ${L.name} phrases for this scenario>],`,
    `  "encouragement": <one warm sentence in Chinese>`,
    `}`,
    `At most 3 corrections, prioritized. Ignore obvious speech-recognition glitches. If they spoke little, score lower and encourage practice.`,
  ].join('\n');
}
