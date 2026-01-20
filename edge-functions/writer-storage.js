/**
 * 阿里云 ESA 边缘函数 - AI 创意写作存储服务
 */
const NAMESPACE = 'ai_writer';
const WORKS_INDEX_KEY = 'works_index';

export default { async fetch(request) { return handleRequest(request); } };

async function handleRequest(request) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    if (method === 'OPTIONS') return handleCORS();

    try {
        if (method === 'POST' && path === '/api/works') return await handleSave(request);
        if (method === 'GET' && path === '/api/works') return await handleGetList();
        if (method === 'GET' && path.startsWith('/api/works/')) return await handleGet(path);
        if (method === 'DELETE' && path.startsWith('/api/works/')) return await handleDelete(path);
        return new Response('Not Found', { status: 404, headers: getCORSHeaders() });
    } catch (error) {
        return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { 'Content-Type': 'application/json', ...getCORSHeaders() } });
    }
}

async function handleSave(request) {
    const body = await request.json();
    const { id, title, type, content, style } = body;
    if (!id || !content) return new Response(JSON.stringify({ error: 'Missing fields' }), { status: 400, headers: { 'Content-Type': 'application/json', ...getCORSHeaders() } });

    const edgeKV = new EdgeKV({ namespace: NAMESPACE });
    const now = new Date().toISOString();
    const data = { id, title: title || '未命名', type: type || 'story', content, style: style || '', createdAt: now };

    await edgeKV.put(`work_${id}`, JSON.stringify(data));

    let index = [];
    try { const d = await edgeKV.get(WORKS_INDEX_KEY, { type: 'text' }); if (d) index = JSON.parse(d); } catch (e) { }
    const idx = index.findIndex(i => i.id === id);
    const item = { id, title: data.title, type: data.type, createdAt: now };
    if (idx >= 0) index[idx] = item; else index.unshift(item);
    await edgeKV.put(WORKS_INDEX_KEY, JSON.stringify(index));

    return new Response(JSON.stringify({ success: true, data }), { status: 200, headers: { 'Content-Type': 'application/json', ...getCORSHeaders() } });
}

async function handleGetList() {
    const edgeKV = new EdgeKV({ namespace: NAMESPACE });
    let index = [];
    try { const d = await edgeKV.get(WORKS_INDEX_KEY, { type: 'text' }); if (d) index = JSON.parse(d); } catch (e) { }
    return new Response(JSON.stringify({ success: true, works: index }), { status: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache', ...getCORSHeaders() } });
}

async function handleGet(path) {
    const id = path.split('/').pop();
    const edgeKV = new EdgeKV({ namespace: NAMESPACE });
    const data = await edgeKV.get(`work_${id}`, { type: 'text' });
    if (!data) return new Response(JSON.stringify({ error: 'Not found' }), { status: 404, headers: { 'Content-Type': 'application/json', ...getCORSHeaders() } });
    return new Response(JSON.stringify({ success: true, data: JSON.parse(data) }), { status: 200, headers: { 'Content-Type': 'application/json', ...getCORSHeaders() } });
}

async function handleDelete(path) {
    const id = path.split('/').pop();
    const edgeKV = new EdgeKV({ namespace: NAMESPACE });
    await edgeKV.delete(`work_${id}`);
    let index = [];
    try { const d = await edgeKV.get(WORKS_INDEX_KEY, { type: 'text' }); if (d) index = JSON.parse(d); } catch (e) { }
    index = index.filter(i => i.id !== id);
    await edgeKV.put(WORKS_INDEX_KEY, JSON.stringify(index));
    return new Response(JSON.stringify({ success: true }), { status: 200, headers: { 'Content-Type': 'application/json', ...getCORSHeaders() } });
}

function handleCORS() { return new Response(null, { status: 204, headers: getCORSHeaders() }); }
function getCORSHeaders() { return { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Max-Age': '86400' }; }
