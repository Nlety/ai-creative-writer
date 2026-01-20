/**
 * AI Creative Writer - 主应用
 */
const AppState = { type: 'story', style: '', title: '', prompt: '', content: '', works: [] };
const DOM = {};

function initDOM() {
    DOM.workTitle = document.getElementById('work-title');
    DOM.styleSelect = document.getElementById('style-select');
    DOM.promptInput = document.getElementById('prompt-input');
    DOM.outputArea = document.getElementById('output-area');
    DOM.libraryPanel = document.getElementById('library-panel');
    DOM.libraryOverlay = document.getElementById('library-overlay');
    DOM.libraryList = document.getElementById('library-list');
    DOM.settingsModal = document.getElementById('settings-modal');
    DOM.loadingOverlay = document.getElementById('loading-overlay');
    DOM.loadingText = document.getElementById('loading-text');
    DOM.toast = document.getElementById('toast');
}

function initEvents() {
    document.querySelectorAll('.type-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            AppState.type = btn.dataset.type;
        });
    });

    DOM.styleSelect.addEventListener('change', () => AppState.style = DOM.styleSelect.value);
    DOM.workTitle.addEventListener('input', () => AppState.title = DOM.workTitle.value);
    DOM.promptInput.addEventListener('input', () => AppState.prompt = DOM.promptInput.value);

    document.getElementById('btn-generate').addEventListener('click', handleGenerate);
    document.getElementById('btn-continue').addEventListener('click', handleContinue);
    document.getElementById('btn-rewrite').addEventListener('click', handleGenerate);
    document.getElementById('btn-inspire').addEventListener('click', handleInspire);
    document.getElementById('btn-copy').addEventListener('click', () => copyText(AppState.content));
    document.getElementById('btn-save').addEventListener('click', handleSave);

    document.getElementById('btn-library').addEventListener('click', openLibrary);
    document.getElementById('btn-close-library').addEventListener('click', closeLibrary);
    DOM.libraryOverlay.addEventListener('click', closeLibrary);

    document.getElementById('btn-settings').addEventListener('click', openSettings);
    document.getElementById('btn-close-settings').addEventListener('click', closeSettings);
    document.getElementById('btn-cancel-settings').addEventListener('click', closeSettings);
    document.getElementById('btn-save-settings').addEventListener('click', saveSettings);

    // 示例按钮
    document.querySelectorAll('.example-btn').forEach(btn => {
        btn.addEventListener('click', () => loadExample(btn.dataset.example));
    });
}

// 示例灵感数据
const CREATIVE_EXAMPLES = {
    adventure: {
        type: 'story',
        style: 'suspense',
        title: '雪山密令',
        prompt: `一支探险队在喜马拉雅山脉发现了一座被冰雪封印千年的古老神殿，当他们打开石门的那一刻...`
    },
    love: {
        type: 'poem',
        style: 'romantic',
        title: '月下相思',
        prompt: `写一首关于异地恋人在月圆之夜互相思念的诗，要有意境，用现代诗风格`
    },
    product: {
        type: 'slogan',
        style: 'minimalist',
        title: '智能手表营销文案',
        prompt: `为一款高端智能运动手表写营销文案，卖点是：7天超长续航、专业运动监测、商务休闲两用设计`
    },
    scifi: {
        type: 'story',
        style: 'sci-fi',
        title: '2147年的地球',
        prompt: `在2147年，人类已经实现意识上传，一位老人决定在生命的最后一天，把他的记忆传给孙女...`
    }
};

function loadExample(type) {
    const example = CREATIVE_EXAMPLES[type];
    if (!example) return;

    // 设置类型按钮
    document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
    document.querySelector(`.type-btn[data-type="${example.type}"]`)?.classList.add('active');

    DOM.workTitle.value = example.title;
    DOM.styleSelect.value = example.style;
    DOM.promptInput.value = example.prompt;

    AppState.type = example.type;
    AppState.style = example.style;
    AppState.title = example.title;
    AppState.prompt = example.prompt;

    showToast('info', '已加载灵感', '点击"开始创作"开始 AI 写作');
}

async function handleGenerate() {
    const prompt = DOM.promptInput.value.trim();
    if (!prompt) { showToast('warning', '请输入创意灵感', ''); return; }

    DOM.outputArea.innerHTML = '';
    AppState.content = '';

    const typePrompts = {
        story: `请根据以下灵感创作一个精彩的短篇故事：\n${prompt}`,
        poem: `请根据以下主题创作一首优美的诗歌：\n${prompt}`,
        article: `请根据以下主题撰写一篇精彩的文章：\n${prompt}`,
        slogan: `请为以下场景创作有创意的广告文案（多条）：\n${prompt}`,
        lyrics: `请根据以下主题创作一首歌词：\n${prompt}`
    };

    await AIService.generate(
        typePrompts[AppState.type] || typePrompts.story, AppState.type, AppState.style,
        (t) => { AppState.content += t; DOM.outputArea.innerHTML = formatContent(AppState.content); },
        () => { showToast('success', '创作完成', ''); },
        (e) => { showToast('error', '创作失败', e.message); }
    );
}

async function handleContinue() {
    if (!AppState.content) { showToast('warning', '请先生成内容', ''); return; }

    await AIService.generate(
        `请继续以下内容的创作：\n${AppState.content}\n\n请自然衔接，继续发展情节或内容：`, AppState.type, AppState.style,
        (t) => { AppState.content += t; DOM.outputArea.innerHTML = formatContent(AppState.content); },
        () => { showToast('success', '续写完成', ''); },
        (e) => { showToast('error', '续写失败', e.message); }
    );
}

async function handleInspire() {
    showLoading('获取灵感...');
    await AIService.getInspiration(AppState.type,
        (text) => { DOM.promptInput.value = text; AppState.prompt = text; hideLoading(); showToast('success', '灵感已生成', ''); },
        (e) => { hideLoading(); showToast('error', '获取失败', e.message); }
    );
}

function formatContent(text) { return text.replace(/\n/g, '<br>'); }

async function handleSave() {
    if (!AppState.content) { showToast('warning', '无内容保存', ''); return; }
    showLoading('保存中...');
    const work = { title: AppState.title || '未命名作品', type: AppState.type, content: AppState.content, style: AppState.style };
    const result = await StorageService.saveWork(work);
    hideLoading();
    if (result.success) { showToast('success', '保存成功', result.cloudSync ? '已同步云端' : '已保存本地'); loadLibrary(); }
}

function copyText(text) {
    if (!text) { showToast('warning', '无内容复制', ''); return; }
    navigator.clipboard.writeText(text).then(() => showToast('success', '已复制', ''));
}

async function loadLibrary() { AppState.works = await StorageService.getWorks(); renderLibrary(); }

function renderLibrary() {
    if (AppState.works.length === 0) { DOM.libraryList.innerHTML = '<p class="text-gray-400 text-sm text-center py-8">暂无作品</p>'; return; }
    DOM.libraryList.innerHTML = AppState.works.map(w => `
    <div class="work-item" data-id="${w.id}">
      <div class="title">${escapeHtml(w.title)}</div>
      <div class="meta"><span class="type-badge">${AIService.TYPE_NAMES[w.type] || w.type}</span><span>${formatDate(w.createdAt)}</span></div>
    </div>
  `).join('');
    DOM.libraryList.querySelectorAll('.work-item').forEach(el => el.addEventListener('click', () => loadWork(el.dataset.id)));
}

function loadWork(id) {
    const work = StorageService.getLocal(id);
    if (!work) return;
    DOM.workTitle.value = work.title;
    DOM.styleSelect.value = work.style || '';
    DOM.outputArea.innerHTML = formatContent(work.content);
    AppState.title = work.title;
    AppState.type = work.type;
    AppState.style = work.style || '';
    AppState.content = work.content;
    document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
    document.querySelector(`.type-btn[data-type="${work.type}"]`)?.classList.add('active');
    closeLibrary();
}

function openLibrary() { DOM.libraryPanel.classList.add('open'); DOM.libraryOverlay.classList.add('show'); }
function closeLibrary() { DOM.libraryPanel.classList.remove('open'); DOM.libraryOverlay.classList.remove('show'); }

function openSettings() {
    const config = AIService.getModelConfig() || {};
    document.getElementById('api-url').value = config.apiUrl || '';
    document.getElementById('api-key').value = config.apiKey || '';
    document.getElementById('model-name').value = config.modelName || '';
    DOM.settingsModal.classList.add('show');
}
function closeSettings() { DOM.settingsModal.classList.remove('show'); }
function saveSettings() {
    const config = { apiUrl: document.getElementById('api-url').value.trim(), apiKey: document.getElementById('api-key').value.trim(), modelName: document.getElementById('model-name').value.trim() };
    if (!config.apiUrl || !config.apiKey || !config.modelName) { showToast('warning', '配置不完整', ''); return; }
    AIService.saveModelConfig(config); closeSettings(); showToast('success', '配置已保存', '');
}

function showLoading(t) { DOM.loadingText.textContent = t; DOM.loadingOverlay.classList.add('show'); }
function hideLoading() { DOM.loadingOverlay.classList.remove('show'); }

function showToast(type, title, message) {
    const colors = { success: 'from-green-500 to-emerald-500', error: 'from-red-500 to-rose-500', warning: 'from-amber-500 to-orange-500', info: 'from-amber-500 to-rose-500' };
    document.getElementById('toast-icon').className = `w-8 h-8 rounded-full flex items-center justify-center text-white font-bold bg-gradient-to-r ${colors[type]}`;
    document.getElementById('toast-icon').textContent = { success: '✓', error: '✕', warning: '!', info: 'i' }[type];
    document.getElementById('toast-title').textContent = title;
    document.getElementById('toast-message').textContent = message;
    DOM.toast.classList.add('show');
    setTimeout(() => DOM.toast.classList.remove('show'), 3000);
}

function escapeHtml(t) { const d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
function formatDate(d) { const date = new Date(d), diff = Date.now() - date; if (diff < 60000) return '刚刚'; if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`; if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`; return date.toLocaleDateString('zh-CN'); }

async function init() {
    initDOM(); initEvents(); await loadLibrary();
    const config = await AIService.initConfig();
    if (!config) setTimeout(() => { openSettings(); showToast('info', '欢迎使用', '请配置 AI 模型'); }, 500);
}
document.addEventListener('DOMContentLoaded', init);
