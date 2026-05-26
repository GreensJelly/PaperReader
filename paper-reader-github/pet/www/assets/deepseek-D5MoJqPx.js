var e=`https://api.deepseek.com/v1/chat/completions`;async function t(t,n,r=.7){let i=await fetch(e,{method:`POST`,headers:{"Content-Type":`application/json`,Authorization:`Bearer ${t}`},body:JSON.stringify({model:`deepseek-chat`,messages:n,temperature:r,max_tokens:2e3})});if(!i.ok)throw Error(`API 请求失败`);return(await i.json()).choices[0].message.content}function n(e){let t=e.match(/[\[{][\s\S]*[\]}]/);return t?JSON.parse(t[0]):null}var r=(e,n,r,i)=>t(e,[{role:`system`,content:`学术翻译：${r}→${i}，只返回译文`},{role:`user`,content:n}],.3),i=async(e,n)=>(await t(e,[{role:`system`,content:`根据内容生成3-5个英文搜索关键词，每行一个，不要编号`},{role:`user`,content:n}],.3)).split(`
`).map(e=>e.trim()).filter(Boolean),a=async(e,r)=>n(await t(e,[{role:`system`,content:`你是学术文献推荐专家。根据用户提供的内容，推荐5-8篇相关的真实学术论文。
返回JSON数组，每个元素包含：
- title: 论文标题（英文原名）
- authors: 作者列表（数组）
- year: 发表年份
- abstract: 简短摘要（50字内中文）
- source: 来源（如 "IEEE", "ACM", "arXiv", "Nature", "Science" 等）
- url: 论文链接（如不确定则为空字符串）
- relevance: 相关性说明（一句话）

只返回JSON数组，不要其他内容。确保推荐的论文是真实存在的知名论文。`},{role:`user`,content:r}],.5))||[],o=async(e,r)=>n(await t(e,[{role:`system`,content:`提取知识点，返回JSON数组[{name,definition,category}]，只返回JSON`},{role:`user`,content:r}],.3))||[],s=async(e,r)=>n(await t(e,[{role:`system`,content:`推荐2-3个笔记条目，返回JSON数组[{title,content,tags}]，只返回JSON`},{role:`user`,content:r}],.7))||[],c=(e,n)=>t(e,[{role:`system`,content:`用中文简洁解释学术概念（定义+特点+应用），200字内`},{role:`user`,content:n}],.5);export{s as a,a as i,o as n,r as o,i as r,c as t};