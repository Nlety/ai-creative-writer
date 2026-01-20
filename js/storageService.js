/**
 * 存储服务 - 作品集
 */
const ESA_DOMAIN = '';
const LOCAL_KEY = 'ai_works_local';

function getBaseDomain() { return ESA_DOMAIN || window.location.origin; }
function generateUUID() { return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16); }); }

function getLocalList() { try { return JSON.parse(localStorage.getItem(LOCAL_KEY)) || []; } catch (e) { return []; } }
function saveLocal(item) { const list = getLocalList(); const idx = list.findIndex(i => i.id === item.id); if (idx >= 0) list[idx] = item; else list.unshift(item); if (list.length > 50) list.splice(50); localStorage.setItem(LOCAL_KEY, JSON.stringify(list)); return item; }
function deleteLocal(id) { localStorage.setItem(LOCAL_KEY, JSON.stringify(getLocalList().filter(i => i.id !== id))); }
function getLocal(id) { return getLocalList().find(i => i.id === id); }

async function saveToCloud(item) { try { const r = await fetch(`${getBaseDomain()}/api/works`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(item) }); return { success: r.ok }; } catch (e) { return { success: false }; } }
async function deleteFromCloud(id) { try { await fetch(`${getBaseDomain()}/api/works/${id}`, { method: 'DELETE' }); return { success: true }; } catch (e) { return { success: false }; } }

async function saveWork(item) { if (!item.id) item.id = generateUUID(); item.createdAt = new Date().toISOString(); saveLocal(item); const cloud = await saveToCloud(item); return { success: true, item, cloudSync: cloud.success }; }
async function getWorks() { return getLocalList(); }
async function deleteWork(id) { deleteLocal(id); await deleteFromCloud(id); return { success: true }; }

window.StorageService = { generateUUID, saveWork, getWorks, deleteWork, getLocal };
