// 豆包大模型 TTS（HTTP 非流式 V1）。
// 关键坑（来自官方文档）：鉴权头是 `Authorization: Bearer;${token}`（分号！）；
// body.app.token 是 fake，可传任意非空串；cluster 固定 volcano_tts；成功 code=3000，音频在 data(base64)。
// 未配置凭证或调用失败 → 返回 { fallback:true }，前端改用浏览器内置语音。

export async function POST(req) {
  let payload;
  try {
    payload = await req.json();
  } catch {
    return Response.json({ error: 'invalid body' }, { status: 400 });
  }

  const text = (payload?.text || '').toString().slice(0, 300);
  if (!text) return Response.json({ error: 'empty text' }, { status: 400 });

  const appid = process.env.DOUBAO_TTS_APPID;
  const accessToken = process.env.DOUBAO_TTS_ACCESS_TOKEN;
  const voice = payload?.voice || process.env.DOUBAO_TTS_VOICE || 'zh_female_shuangkuaisisi_moon_bigtts';

  // 未配置 → 让前端用浏览器语音
  if (!appid || !accessToken) {
    return Response.json({ fallback: true, reason: 'no_tts_credentials' });
  }

  try {
    const body = {
      app: { appid, token: 'fake', cluster: 'volcano_tts' },
      user: { uid: 'yappy-demo' },
      audio: { voice_type: voice, encoding: 'mp3', speed_ratio: 1.0 },
      request: { reqid: crypto.randomUUID(), text, operation: 'query' },
    };

    const res = await fetch('https://openspeech.bytedance.com/api/v1/tts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer;${accessToken}`,
      },
      body: JSON.stringify(body),
    });

    const data = await res.json();
    if (data?.code === 3000 && data?.data) {
      return Response.json({ audio: data.data, encoding: 'mp3', source: 'doubao' });
    }
    return Response.json({ fallback: true, error: data?.message || `code ${data?.code}` });
  } catch (e) {
    return Response.json({ fallback: true, error: String(e) });
  }
}
