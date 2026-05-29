import { SCENARIOS, buildSystemPrompt } from '../../../lib/scenario';

const ARK_BASE = process.env.ARK_BASE_URL || 'https://ark.cn-beijing.volces.com/api/v3';

// 无 key / 调用失败时的内置 mock 回复（让 UI 与游戏化照样可玩）
const MOCK = {
  cafe: [
    "Sure! Would you like that hot or iced?",
    "Great choice! What size — small, medium, or large?",
    "Lovely! Anything else for you today, maybe a muffin?",
    "Perfect. That'll be 3 pounds 50, please. How would you like to pay?",
    "Thank you so much! Your drink will be ready in a moment. Enjoy!",
  ],
  directions: [
    "Sure! Where are you trying to go?",
    "Ah, it's not far at all — go straight for two blocks.",
    "Then turn left at the traffic lights, you'll see it on your right.",
    "You can't miss it! It takes about five minutes on foot.",
    "No problem at all — have a great day!",
  ],
  airport: [
    "Thank you! And how many bags are you checking in today?",
    "Got it. Would you prefer a window or an aisle seat?",
    "All set! Your seat is 24A. Here is your boarding pass.",
    "Your gate is B12, and boarding starts at 3:40.",
    "You're all checked in — have a wonderful flight!",
  ],
};

function mockReply(scenarioId, userTurns) {
  const lines = MOCK[scenarioId] || MOCK.cafe;
  return lines[Math.min(userTurns - 1, lines.length - 1)] || lines[lines.length - 1];
}

function sseHeaders() {
  return {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
  };
}

export async function POST(req) {
  let payload;
  try {
    payload = await req.json();
  } catch {
    return Response.json({ error: 'invalid body' }, { status: 400 });
  }

  const { messages = [], scenarioId, lang = 'en', level, stream = false } = payload;
  const scenario = (SCENARIOS[lang] && SCENARIOS[lang][scenarioId]) || SCENARIOS.en.cafe;
  const userTurns = messages.filter((m) => m.role === 'user').length;
  const apiKey = process.env.ARK_API_KEY;
  const model = process.env.ARK_MODEL || 'doubao-seed-1-6-251015';
  const enc = new TextEncoder();
  const send = (c, obj) => c.enqueue(enc.encode(`data: ${JSON.stringify(obj)}\n\n`));

  // ============ 流式（live 模式） ============
  if (stream) {
    // 无 key → 逐词流式 mock
    if (!apiKey) {
      const text = mockReply(scenarioId, userTurns);
      const words = text.split(' ');
      const rs = new ReadableStream({
        async start(controller) {
          send(controller, { meta: { source: 'mock' } });
          for (let i = 0; i < words.length; i++) {
            send(controller, { delta: (i ? ' ' : '') + words[i] });
            await new Promise((r) => setTimeout(r, 55));
          }
          send(controller, { done: true });
          controller.close();
        },
      });
      return new Response(rs, { headers: sseHeaders() });
    }

    // 真豆包 → 代理 Ark 的 SSE，转成统一的 {delta} 格式
    const rs = new ReadableStream({
      async start(controller) {
        try {
          const arkRes = await fetch(`${ARK_BASE}/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify({
              model,
              messages: [{ role: 'system', content: buildSystemPrompt(scenario, lang, level) }, ...messages],
              temperature: 0.8,
              max_tokens: 220,
              stream: true,
            }),
          });

          if (!arkRes.ok || !arkRes.body) {
            const errText = await arkRes.text().catch(() => '');
            send(controller, { meta: { source: 'mock' }, warning: `方舟调用失败：${errText.slice(0, 120) || arkRes.status}` });
            for (const w of mockReply(scenarioId, userTurns).split(' ')) { send(controller, { delta: w + ' ' }); await new Promise((r) => setTimeout(r, 55)); }
            send(controller, { done: true });
            controller.close();
            return;
          }

          send(controller, { meta: { source: 'doubao' } });
          const reader = arkRes.body.getReader();
          const dec = new TextDecoder();
          let buf = '';
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buf += dec.decode(value, { stream: true });
            const lines = buf.split('\n');
            buf = lines.pop();
            for (const line of lines) {
              const l = line.trim();
              if (!l.startsWith('data:')) continue;
              const data = l.slice(5).trim();
              if (data === '[DONE]') continue;
              try {
                const j = JSON.parse(data);
                const d = j?.choices?.[0]?.delta?.content;
                if (d) send(controller, { delta: d });
              } catch { /* skip partial */ }
            }
          }
          send(controller, { done: true });
          controller.close();
        } catch (e) {
          send(controller, { warning: `方舟请求异常：${String(e).slice(0, 120)}`, done: true });
          controller.close();
        }
      },
    });
    return new Response(rs, { headers: sseHeaders() });
  }

  // ============ 非流式（兼容旧调用） ============
  if (!apiKey) {
    return Response.json({ reply: mockReply(scenarioId, userTurns), source: 'mock' });
  }
  try {
    const res = await fetch(`${ARK_BASE}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: buildSystemPrompt(scenario, lang, level) }, ...messages],
        temperature: 0.8,
        max_tokens: 220,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      const detail = data?.error?.message || data?.message || `HTTP ${res.status}`;
      return Response.json({ reply: mockReply(scenarioId, userTurns), source: 'mock', warning: `方舟调用失败：${detail}` });
    }
    const reply = data?.choices?.[0]?.message?.content?.trim();
    return Response.json({ reply: reply || mockReply(scenarioId, userTurns), source: reply ? 'doubao' : 'mock' });
  } catch (e) {
    return Response.json({ reply: mockReply(scenarioId, userTurns), source: 'mock', warning: `方舟请求异常：${String(e)}` });
  }
}
