/* NextMove arka plan analiz işçisi (Service Worker)
   Sayfa kapansa, yenilense veya başka sayfaya geçilse de Gemini isteğini bitirir
   ve sonucu IndexedDB'ye yazar. Sayfa geri geldiğinde sonucu oradan okur. */
var JOB_DB = 'nextmove-db', JOB_STORE = 'jobs';

function jobDb() {
    return new Promise(function(res, rej) {
        var r = indexedDB.open(JOB_DB, 1);
        r.onupgradeneeded = function() { r.result.createObjectStore(JOB_STORE, { keyPath: 'id' }); };
        r.onsuccess = function() { res(r.result); };
        r.onerror = function() { rej(r.error); };
    });
}
async function jobGet(key) {
    var db = await jobDb();
    return new Promise(function(res, rej) {
        var q = db.transaction(JOB_STORE).objectStore(JOB_STORE).get(key || 'current');
        q.onsuccess = function() { res(q.result || null); };
        q.onerror = function() { rej(q.error); };
    });
}
async function jobPut(job) {
    var db = await jobDb();
    return new Promise(function(res, rej) {
        var tx = db.transaction(JOB_STORE, 'readwrite');
        tx.objectStore(JOB_STORE).put(job);
        tx.oncomplete = res;
        tx.onerror = function() { rej(tx.error); };
    });
}
async function finishJob(runId, patch) {
    var j = await jobGet();
    if (!j || j.runId !== runId) return;
    for (var k in patch) j[k] = patch[k];
    await jobPut(j);
}

self.addEventListener('install', function() { self.skipWaiting(); });
self.addEventListener('activate', function(e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('message', function(e) {
    var d = e.data || {};
    if (d.type === 'run') e.waitUntil(runJob(d));
    if (d.type === 'cancel') abortRun(d.runId);
});

function thinkingFor(model, level) {
    if (/^gemini-2\.5-pro/.test(model)) return null;
    if (/^gemini-2\.5/.test(model)) return { thinkingBudget: 0 };
    if (level === 'low' && /flash-lite/.test(model)) return { thinkingLevel: 'minimal' };
    if (level === 'low' || level === 'medium') return { thinkingLevel: level };
    return { thinkingLevel: 'high' };
}
var LIVE_EXTRA = /^gemini-([3-9])(\.\d+)?-flash(-lite)?$/;
function mkErr(msg, status) { var e = new Error(msg); e.status = status || 0; return e; }
function isSkippable(e) {
    var st = e.status || 0, m = e.message || '';
    if ([404, 429, 500, 502, 503, 504].indexOf(st) > -1) return true;
    return /not found|does not exist|no access|not have access|not supported|unsupported|decommission|deprecated|high demand|unavailable|overloaded|invalid model|unknown model|model_not_found|quota|rate limit/i.test(m);
}
var BAD_MODEL = /embed|whisper|tts|audio|speech|image|imagen|dall|moderation|rerank|guard|realtime|transcribe|babbage|davinci|search|computer|robotics|live|veo|aqa|sora|codex|deep-research|omni|banana|nano/i;
function discoverPicks(ids) {
    function score(id) {
        var n = 0;
        if (/flash|mini|small|haiku|instant|lite|chat|turbo|sonnet|scout|70b|versatile/i.test(id)) n += 3;
        if (/latest/i.test(id)) n += 1;
        if (/preview|exp|beta|thinking|reasoner|opus|large|max|pro/i.test(id)) n -= 1;
        return n;
    }
    return ids.filter(function(id) { return !BAD_MODEL.test(id) && LIVE_EXTRA.test(id); })
        .sort(function(a, b) { var d = score(b) - score(a); return d !== 0 ? d : (a < b ? 1 : -1); })
        .slice(0, 4);
}
async function listModels(apiKey) {
    var ctrl = new AbortController();
    var tm = setTimeout(function() { ctrl.abort(); }, 6000);
    try {
        var r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100', { headers: { 'X-goog-api-key': apiKey }, signal: ctrl.signal });
        if (!r.ok) return null;
        var d = await r.json();
        return (d.models || []).filter(function(m) { return (m.supportedGenerationMethods || []).indexOf('generateContent') > -1; })
            .map(function(m) { return m.name.replace(/^models\//, ''); }).filter(function(id) { return /^gemini/.test(id); });
    } catch (e) { return null; } finally { clearTimeout(tm); }
}
var ACTIVE = {}, CANCELLED = {};
function abortRun(runId) { CANCELLED[runId] = true; var c = ACTIVE[runId]; if (c) { try { c.abort(); } catch (e) {} } }
/* ---------- Gemini akış (stream) isteği + canlı ilerleme ---------- */
function expectedCount(payload) {
    var m = /tam olarak (\d+) öğe/.exec(JSON.stringify(payload));
    var n = m ? parseInt(m[1], 10) : 4;
    return Math.max(1, Math.min(n || 4, 8));
}
/* Akan JSON metninden hangi aşamada olduğunu ve yaklaşık yüzdeyi çıkarır (alan sırası: analysis, emotions, guide, responses) */
function analyzeProgress(text, expected) {
    var iA = text.indexOf('"analysis"'), iE = text.indexOf('"emotions"'), iG = text.indexOf('"guide"'), iR = text.indexOf('"responses"');
    var len = text.length;
    function part(from, typ) { return Math.max(0, Math.min(1, (len - from) / typ)); }
    if (iR > -1) {
        var tones = (text.match(/"toneKey"/g) || []).length;
        var inC = text.lastIndexOf('"counterResponses"') > text.lastIndexOf('"toneKey"');
        var n = Math.min(Math.max(tones, 1), expected);
        return { pct: 52 + 46 * part(iR, expected * 650), label: (inC ? 'Yanıt olasılıkları hesaplanıyor' : 'Yanıtların yazılıyor') + ' (' + n + '/' + expected + ')' };
    }
    if (iG > -1) return { pct: 44 + 8 * part(iG, 350), label: 'Öneriler hazırlanıyor' };
    if (iE > -1) return { pct: 34 + 10 * part(iE, 250), label: 'Duyguların analiz ediliyor' };
    if (iA > -1) return { pct: 22 + 12 * part(iA, 600), label: 'Mesajın analiz ediliyor' };
    return { pct: 21, label: 'Yanıt oluşturuluyor' };
}
async function readSSE(resp, onText) {
    var text = '', buf = '', apiErr = null, blocked = null;
    function handle(line) {
        line = line.trim();
        if (line.indexOf('data:') !== 0) return;
        var s = line.slice(5).trim();
        if (!s || s === '[DONE]') return;
        var j; try { j = JSON.parse(s); } catch (e) { return; }
        if (j.error) { apiErr = j.error; return; }
        if (j.promptFeedback && j.promptFeedback.blockReason) blocked = j.promptFeedback.blockReason;
        var c = j.candidates && j.candidates[0];
        var parts = (c && c.content && c.content.parts) || [];
        parts.forEach(function(p) { if (p && p.text && !p.thought) text += p.text; });
    }
    if (resp.body && resp.body.getReader) {
        var rd = resp.body.getReader(), dec = new TextDecoder();
        for (;;) {
            var r = await rd.read();
            if (r.done) break;
            buf += dec.decode(r.value, { stream: true });
            var ls = buf.split('\n'); buf = ls.pop();
            ls.forEach(handle);
            if (apiErr) break;
            onText(text);
        }
        buf += dec.decode();
        if (buf) buf.split('\n').forEach(handle);
    } else {
        (await resp.text()).split('\n').forEach(handle);
        onText(text);
    }
    if (apiErr && !text) throw mkErr(String(apiErr.message || 'Google hatası'), apiErr.code || 0);
    if (!text && blocked) throw mkErr('Yanıt engellendi: ' + blocked, 0);
    return text;
}
async function requestGemini(apiKey, model, payload, think, report, runId) {
    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':streamGenerateContent?alt=sse';
    var headers = { 'Content-Type': 'application/json', 'X-goog-api-key': apiKey };
    var body = JSON.parse(JSON.stringify(payload));
    body.generationConfig = body.generationConfig || {};
    body.generationConfig.maxOutputTokens = 16384;
    var tc = thinkingFor(model, think);
    if (tc) body.generationConfig.thinkingConfig = tc;
    var expected = expectedCount(payload), t0 = Date.now(), ctrl = null, tm = null;
    function arm(ms) { clearTimeout(tm); tm = setTimeout(function() { if (ctrl) ctrl.abort(); }, ms); }
    async function send(b) {
        ctrl = new AbortController(); ACTIVE[runId] = ctrl; arm(75000);
        return fetch(url, { method: 'POST', headers: headers, body: JSON.stringify(b), signal: ctrl.signal });
    }
    try {
        report({ stage: 'think', model: model, t0: t0, pct: 0, force: true });
        var resp = await send(body);
        if (tc && resp.status === 400) {
            var plain = JSON.parse(JSON.stringify(body));
            delete plain.generationConfig.thinkingConfig;
            resp = await send(plain);
        }
        if (!resp.ok) {
            var d = await resp.json().catch(function() { return {}; });
            if (Array.isArray(d)) d = d[0] || {};
            var em = (d.error && (d.error.message || (typeof d.error === 'string' ? d.error : ''))) || d.message || ('HTTP ' + resp.status);
            throw mkErr(String(em), resp.status);
        }
        var out = await readSSE(resp, function(text) {
            arm(40000);
            if (!text) return;
            var a = analyzeProgress(text, expected);
            report({ stage: 'write', model: model, t0: t0, pct: a.pct, label: a.label });
        });
        out = (out || '').trim();
        if (!out) throw mkErr('Yanıt oluşturulamadı.', 0);
        var t = out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1), ok = false;
try { ok = JSON.parse(t).responses.length > 0; } catch (x) {}
if (!ok) throw mkErr('Model eksik veya bozuk yanıt verdi. Tekrar dene.', 502);
return out;
    } catch (e) {
        if (CANCELLED[runId]) throw mkErr('Analiz iptal edildi.', 0);
        if (e && e.name === 'AbortError') throw mkErr('Model çok yavaş yanıt verdi (zaman aşımı), unavailable.', 504);
        if (e && typeof e.status === 'number') throw e;
        throw mkErr('Bağlantı kurulamadı. Key ve adresi kontrol et.', 0);
    } finally { clearTimeout(tm); if (ACTIVE[runId] === ctrl) delete ACTIVE[runId]; }
}

var progLast = 0;
async function progWrite(runId, p) {
    var now = Date.now();
    if (!p.force && now - progLast < 300) return;
    progLast = now;
    p.id = 'progress'; p.runId = runId; p.ts = now;
    try { await jobPut(p); } catch (e) {}
}
async function requestModel(apiKey, model, payload, think, runId) {
    return requestGemini(apiKey, model, payload, think, function(p) { return progWrite(runId, p); }, runId);
}

async function generate(d) {
    var jsonText = null, used = null, lastErr = null, tried = {}, deadline = Date.now() + 150000;
    async function tryList(list) {
        for (var i = 0; i < list.length; i++) {
            var m = list[i];
            if (CANCELLED[d.runId]) throw mkErr('Analiz iptal edildi.', 0);
            if (!m || tried[m]) continue;
            if (Date.now() > deadline) { lastErr = lastErr || mkErr('Analiz zaman aşımına uğradı. Tekrar dene.', 0); return false; }
            tried[m] = 1;
            try {
                jsonText = (await requestModel(d.apiKey, m, d.payload, d.think, d.runId)).trim();
                used = m;
                return true;
            } catch (e) {
                lastErr = e;
                if (!isSkippable(e)) throw e;
            }
        }
        return false;
    }
    if (d.customModel) {
        await tryList([d.customModel]);
    } else {
        if (d.cached) await tryList([d.cached]);
        if (!jsonText) await tryList(d.preset || []);
        if (!jsonText) {
            var ids = await listModels(d.apiKey);
            var preset = d.preset || [];
            var list;
            if (ids && ids.length) {
                var okPreset = preset.filter(function(id) { return ids.indexOf(id) > -1; });
                list = okPreset; /* gemini: sadece preset modeller */
            } else { list = preset.slice(); }
            await tryList(list);
        }
    }
    if (!jsonText) throw mkErr((lastErr && lastErr.message) || 'Çalışan model bulunamadı.', 0);
    if (jsonText.indexOf('```') === 0) jsonText = jsonText.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    var i = jsonText.indexOf('{'), j = jsonText.lastIndexOf('}');
    if (i > 0 || (j > -1 && j < jsonText.length - 1)) jsonText = jsonText.slice(i, j + 1);
    return { data: JSON.parse(jsonText), used: used };
}

async function runJob(d) {
    try {
        var out = await generate(d);
        await finishJob(d.runId, { status: 'done', data: out.data, used: out.used });
    } catch (err) {
        try { await finishJob(d.runId, { status: 'error', error: (err && err.message) || 'Bilinmeyen hata' }); } catch (e) {}
    }
}
/* ---- İnternetsiz kullanım: yalnızca kullanıcı açtıysa ---- */
var OFFLINE = 'nm-offline-v2';
var HOSTS = ['cdnjs.cloudflare.com','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('activate', function(e) { e.waitUntil(caches.delete('nm-offline-v1')); });
self.addEventListener('fetch', function(e) {
    var req = e.request, url = new URL(req.url);
    /* Yükle tuşunun istekleri önbellekten cevaplanmasın */
    if (req.cache === 'reload') return;
    if (req.method !== 'GET' || (url.origin !== location.origin && HOSTS.indexOf(url.hostname) < 0)) return;
    e.respondWith(fetch(req).catch(async function() {
        var cache = await caches.open(OFFLINE);
        if (!(await cache.match('./__offline_on'))) return Response.error();
        var hit = await cache.match(req, { ignoreSearch: url.origin === location.origin, ignoreVary: true });
        if (!hit && req.mode === 'navigate') hit = await cache.match('NextMove.html');
        return hit || Response.error();
    }));
});
