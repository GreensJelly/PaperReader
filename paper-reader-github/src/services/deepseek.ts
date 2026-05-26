const API_URL = 'https://api.deepseek.com/v1/chat/completions';

async function call(key: string, messages: Array<{role: string; content: string}>, temp = 0.7, maxTokens = 2000): Promise<string> {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: 'deepseek-chat', messages, temperature: temp, max_tokens: maxTokens }),
  });
  if (!res.ok) throw new Error('API 请求失败');
  return (await res.json()).choices[0].message.content;
}

function parseJSON(text: string) {
  const m = text.match(/[\[{][\s\S]*[\]}]/);
  return m ? JSON.parse(m[0]) : null;
}

// 翻译 — reduced token limit for faster response
export const translate = (key: string, text: string, from: string, to: string) =>
  call(key, [
    { role: 'system', content: `学术翻译：${from}→${to}，只返回译文` },
    { role: 'user', content: text },
  ], 0.3, 1024);

// 生成搜索关键词
export const generateSearchKeywords = async (key: string, content: string): Promise<string[]> => {
  const r = await call(key, [
    { role: 'system', content: '根据内容生成3-5个英文搜索关键词，每行一个，不要编号' },
    { role: 'user', content },
  ], 0.3);
  return r.split('\n').map(k => k.trim()).filter(Boolean);
};

// 推荐相关文献 - 根据捕获内容直接推荐论文
export const recommendPapers = async (key: string, content: string) => {
  const r = await call(key, [
    { role: 'system', content: `你是学术文献推荐专家。根据用户提供的内容，推荐5-8篇相关的真实学术论文。
返回JSON数组，每个元素包含：
- title: 论文标题（英文原名）
- authors: 作者列表（数组）
- year: 发表年份
- abstract: 简短摘要（50字内中文）
- source: 来源（如 "IEEE", "ACM", "arXiv", "Nature", "Science" 等）
- url: 论文链接（如不确定则为空字符串）
- relevance: 相关性说明（一句话）

只返回JSON数组，不要其他内容。确保推荐的论文是真实存在的知名论文。` },
    { role: 'user', content },
  ], 0.5);
  return parseJSON(r) || [];
};

// 提取知识点
export const extractKnowledge = async (key: string, content: string) => {
  const r = await call(key, [
    { role: 'system', content: '提取知识点，返回JSON数组[{name,definition,category}]，只返回JSON' },
    { role: 'user', content },
  ], 0.3);
  return parseJSON(r) || [];
};

// 笔记建议
export const suggestNotes = async (key: string, content: string) => {
  const r = await call(key, [
    { role: 'system', content: '推荐2-3个笔记条目，返回JSON数组[{title,content,tags}]，只返回JSON' },
    { role: 'user', content },
  ], 0.7);
  return parseJSON(r) || [];
};

// 概念解释
export const explainConcept = (key: string, concept: string) =>
  call(key, [
    { role: 'system', content: '用中文简洁解释学术概念（定义+特点+应用），200字内' },
    { role: 'user', content: concept },
  ], 0.5);
