/**
 * AI 服务 - 创意写作
 */
const CONFIG_KEY = 'ai_writer_config';
const REMOTE_CONFIG_URL = 'https://ai-pages.dc616fa1.er.aliyun-esa.net/api/storage?key=config';
const DECRYPT_KEY = 'shfn73fnein348un';
const TYPE_NAMES = { story: '故事', poem: '诗歌', article: '文章', slogan: '文案', lyrics: '歌词' };
const STYLE_NAMES = { humorous: '幽默诙谐', romantic: '浪漫唯美', suspense: '悬疑刺激', 'sci-fi': '科幻未来', classical: '古典雅致', minimalist: '简约现代' };

/**
 * 使用 CryptoJS RC4 解密配置
 */
function decryptConfig(encryptedValue) {
    try {
        const decrypted = CryptoJS.RC4.decrypt(encryptedValue, DECRYPT_KEY).toString(CryptoJS.enc.Utf8);
        if (!decrypted) return null;
        const config = JSON.parse(decrypted);
        config.modelName = 'GLM-4-Flash';
        return config;
    } catch (e) {
        console.error('Decrypt error:', e);
        return null;
    }
}

async function fetchRemoteConfig() {
    try {
        const response = await fetch(REMOTE_CONFIG_URL);
        if (!response.ok) return null;
        const data = await response.json();
        if (data && data.value) {
            const config = decryptConfig(data.value);
            if (config && config.apiUrl && config.apiKey) {
                localStorage.setItem(CONFIG_KEY + '_remote', JSON.stringify(config));
                return config;
            }
        }
        return null;
    } catch (e) { return null; }
}

function getModelConfig() {
    try {
        const userConfig = localStorage.getItem(CONFIG_KEY);
        if (userConfig) {
            const parsed = JSON.parse(userConfig);
            if (parsed && parsed.apiUrl && parsed.apiKey && parsed.modelName) return parsed;
        }
        const remoteConfig = localStorage.getItem(CONFIG_KEY + '_remote');
        if (remoteConfig) return JSON.parse(remoteConfig);
        return null;
    } catch (e) { return null; }
}

function saveModelConfig(config) { localStorage.setItem(CONFIG_KEY, JSON.stringify(config)); }

async function initConfig() {
    const existingConfig = getModelConfig();
    if (existingConfig) return existingConfig;
    return await fetchRemoteConfig();
}

async function hasAvailableConfig() {
    const config = getModelConfig();
    if (config && config.apiUrl && config.apiKey) return true;
    const remoteConfig = await fetchRemoteConfig();
    return !!(remoteConfig && remoteConfig.apiUrl && remoteConfig.apiKey);
}

async function generate(prompt, type, style, onMessage, onComplete, onError) {
    let config = getModelConfig();
    if (!config || !config.apiUrl || !config.apiKey) config = await fetchRemoteConfig();
    if (!config || !config.apiUrl || !config.apiKey || !config.modelName) { onError(new Error('请先配置模型')); return { abort: () => { } }; }

    const typeHint = TYPE_NAMES[type] || '创意内容';
    const styleHint = style && STYLE_NAMES[style] ? `，风格为${STYLE_NAMES[style]}` : '';
    const systemPrompt = `你是一位才华横溢的中文创意作家，擅长创作${typeHint}${styleHint}。你的作品文笔优美，富有创意和感染力。`;

    const controller = new AbortController();

    try {
        const response = await fetch(`${config.apiUrl}/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${config.apiKey}` },
            body: JSON.stringify({ model: config.modelName, messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: prompt }], stream: true, temperature: 0.9 }),
            signal: controller.signal
        });

        if (!response.ok) throw new Error(`请求失败: ${response.status}`);

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) { onComplete(); break; }
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';
            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const data = line.slice(6).trim();
                    if (data === '[DONE]') { onComplete(); return; }
                    try { const content = JSON.parse(data).choices?.[0]?.delta?.content; if (content) onMessage(content); } catch (e) { }
                }
            }
        }
    } catch (error) { if (error.name !== 'AbortError') onError(error); }

    return { abort: () => controller.abort() };
}

async function getInspiration(type, onComplete, onError) {
    let config = getModelConfig();
    if (!config || !config.apiUrl || !config.apiKey) config = await fetchRemoteConfig();
    if (!config) { onError(new Error('请先配置模型')); return; }

    const prompts = {
        story: '请给我一个有创意的短篇故事题材建议，包含主角设定和核心冲突，20字以内',
        poem: '请给我一个诗歌创作主题建议，20字以内',
        article: '请给我一个有趣的文章选题建议，20字以内',
        slogan: '请随机给我一个需要文案的产品或活动场景，15字以内',
        lyrics: '请给我一个歌词创作的情感主题，15字以内'
    };

    try {
        const response = await fetch(`${config.apiUrl}/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${config.apiKey}` },
            body: JSON.stringify({ model: config.modelName, messages: [{ role: 'user', content: prompts[type] || prompts.story }], stream: false, temperature: 1 })
        });
        const data = await response.json();
        onComplete(data.choices?.[0]?.message?.content || '写一个关于冒险的故事');
    } catch (e) { onError(e); }
}

window.AIService = { getModelConfig, saveModelConfig, initConfig, hasAvailableConfig, generate, getInspiration, TYPE_NAMES };
