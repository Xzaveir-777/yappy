import { SCENARIOS, buildReviewPrompt } from '../../../lib/scenario';

const ARK_BASE = process.env.ARK_BASE_URL || 'https://ark.cn-beijing.volces.com/api/v3';

const MOCK_REVIEW = {
  score: 82,
  highlights: ['敢于开口，全程用英语完成了任务', '能听懂对方的追问并回应'],
  corrections: [
    { said: 'I want a coffee', better: 'Can I get a coffee, please?', why: '更自然礼貌的点单说法' },
    { said: 'How much?', better: 'How much is it?', why: '加上 is it 更完整' },
  ],
  newPhrases: ['for here or to go?', 'a flat white', "I'll have…"],
  encouragement: '这次完成得很棒，下次试着多说一句细节，会更流利！',
};

function safeParseJSON(text) {
  if (!text) return null;
  let t = text.trim();
  // 去掉可能的 ```json 包裹
  t = t.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start === -1 || end === -1) return null;
  try {
    return JSON.parse(t.slice(start, end + 1));
  } catch {
    return null;
  }
}

export async function POST(req) {
  let payload;
  try {
    payload = await req.json();
  } catch {
    return Response.json({ error: 'invalid body' }, { status: 400 });
  }

  const { messages = [], scenarioId, lang = 'en' } = payload;
  const scenario = (SCENARIOS[lang] && SCENARIOS[lang][scenarioId]) || SCENARIOS.en.cafe;
  const apiKey = process.env.ARK_API_KEY;
  const model = process.env.ARK_MODEL || 'doubao-seed-1-6-251015';

  if (!apiKey || messages.length === 0) {
    return Response.json({ review: MOCK_REVIEW, source: 'mock' });
  }

  try {
    const transcript = messages
      .map((m) => `${m.role === 'user' ? 'Learner' : scenario.partner.name}: ${m.content}`)
      .join('\n');

    const res = await fetch(`${ARK_BASE}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: buildReviewPrompt(scenario, lang) },
          { role: 'user', content: `Conversation transcript:\n${transcript}` },
        ],
        temperature: 0.5,
        max_tokens: 500,
      }),
    });

    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    const parsed = safeParseJSON(content);
    if (parsed && typeof parsed.score !== 'undefined') {
      return Response.json({ review: parsed, source: 'doubao' });
    }
    return Response.json({ review: MOCK_REVIEW, source: 'mock', warning: '复盘解析失败，已用占位结果' });
  } catch (e) {
    return Response.json({ review: MOCK_REVIEW, source: 'mock', warning: `复盘请求异常：${String(e)}` });
  }
}
