// ============ server.js ============
// Read-only Chatbot for MSSQL + Ollama (llama3.2:3b)
// .env yok — tüm ayarlar burada.

import express from 'express';
import http from 'http';
import { Server as IOServer } from 'socket.io';
import cors from 'cors';
import axios from 'axios';

// ---- MSSQL (Windows Auth için msnodesqlv8) ----
let mssql = null;
try {
    mssql = (await import('mssql/msnodesqlv8.js')).default;
} catch (e) {
    console.error('❌ msnodesqlv8 yok. Kur: npm i msnodesqlv8');
    console.error('   Ayrıca “ODBC Driver 17/18 for SQL Server” kurulu olmalı.');
    process.exit(1);
}

// ---------- SABİT AYARLAR ----------
const PORT = 3001;

// Ollama
const OLLAMA_URL = 'http://127.0.0.1:11434';
const OLLAMA_MODEL = 'llama3.2:3b';

// MSSQL — .NET appsettings.json ile aynı hedef
const sqlConfig = {
    driver: 'msnodesqlv8',
    connectionString:
        'Driver={ODBC Driver 17 for SQL Server};' +
        'Server=LAPTOP-HTD71DAA\\SQLEXPRESS;' +
        'Database=OTU_Final_Project;' +
        'Trusted_Connection=Yes;' +
        'TrustServerCertificate=Yes;'
};

// ---------- APP / IO ----------
const app = express();
const server = http.createServer(app);
const io = new IOServer(server, {
    cors: {
        origin: [
            'http://localhost',
            'http://localhost:3000',
            'http://localhost:5173',
            'https://localhost:7222'
        ],
        methods: ['GET', 'POST']
    }
});
app.use(cors());
app.use(express.json());

// ---------- Yardımcılar ----------
function normalizeTR(s = '') {
    return String(s || '')
        .toLowerCase()
        .normalize('NFKD')
        .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ı/g, 'i')
        .replace(/ö/g, 'o').replace(/ç/g, 'c')
        .replace(/[^\p{L}\p{N}\s_]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}
const compact = s => normalizeTR(s).replace(/\s+|_/g, '');
const uniq = a => [...new Set(a)];
function splitCamelOrUnderscore(n) { if (!n) return []; const u = n.replace(/[_\-]+/g, ' '); const c = u.replace(/([a-z0-9])([A-Z])/g, '$1 $2'); return c.split(/\s+/).filter(Boolean); }
function ngrams(ws, maxN = 3) { const arr = []; for (let n = 1; n <= maxN; n++) { for (let i = 0; i <= ws.length - n; i++) { arr.push(ws.slice(i, i + n).join(' ')); } } return arr; }

// kök sözlük (TR/EN)
const WORD_MAP = new Map(Object.entries({
    task: 'gorev', tasks: 'gorev',
    assignment: 'atama', assignments: 'atama',
    employee: 'calisan', employees: 'calisan',
    person: 'kisi', people: 'kisi',
    contact: 'iletisim', contacts: 'iletisim',
    company: 'firma', companies: 'firma',
    customer: 'musteri', customers: 'musteri',
    supplier: 'tedarikci', suppliers: 'tedarikci',
    product: 'urun', products: 'urun',
    brand: 'marka', brands: 'marka',
    category: 'kategori', categories: 'kategori',
    account: 'hesap', accounts: 'hesap',
    bank: 'banka', banks: 'banka',
    grant: 'hibe', grants: 'hibe',
    pos: 'pos',
    sale: 'satis', sales: 'satis',
    report: 'rapor', reports: 'rapor',
    statistic: 'istatistik', statistics: 'istatistik', stats: 'istatistik',
    calendar: 'takvim', note: 'not',
    board: 'board', raci: 'raci',
    dynamic: 'dinamik'
}));
const toTrStem = w => WORD_MAP.get(compact(w)) || compact(w);

const READ_ONLY_WARNING = 'Üzgünüm, bu chatbot sadece okuma amaçlıdır. Veri ekleme, silme, güncelleme veya oluşturma işlemi yapamam.';
const VOICE_UNAVAILABLE_WARNING = 'Üzgünüm, ses kaydı içeriklerini bu chatbot üzerinden analiz edemem. Bu bir metin tabanlı chatbot ve ses dosyası çözümleyemez.';

const TABLE_ALIASES = {
    taskassignments: ['gorevatama', 'gorev atama', 'task assignment', 'task assignments', 'atama listesi', 'assignment list', 'gorev listesi', 'gorev listesti', 'gorev listesi tablosu'],
    tasks: ['gorev', 'gorevler', 'task', 'tasks', 'gorev listesi', 'task list'],
    notes: ['not', 'notlar', 'note', 'notes'],
    calendartasks: ['takvim', 'calendar', 'takvim gorev', 'calendar tasks'],
    dynamictabledefinitions: ['dinamik tablo', 'dynamic table', 'tablo tanim', 'table definition'],
    dynamictabledata: ['dinamik tablo veri', 'dynamic table data', 'tablo verisi'],
    uploadedtables: ['hazir tablo', 'hazir tablo yukle', 'uploaded tables', 'loaded tables'],
    uploadedrows: ['hazir tablo satir', 'uploaded rows', 'table rows'],
    dynamicboarditems: ['raci', 'board', 'dynamic board', 'raci matrix'],
    dynamicboardcomments: ['board yorum', 'board comments', 'raci yorum'],
    ocrtasklogs: ['ocr log', 'ocr logs', 'ocr kayit', 'ocr kayitlari']
};


// ---------- SQL Havuzu ----------
let poolPromise = null;
async function getPool() {
    if (!poolPromise) {
        poolPromise = mssql.connect(sqlConfig).catch(err => { poolPromise = null; throw err; });
    }
    return poolPromise;
}

// ---------- Şema ----------
let SCHEMA = { tables: [], byNorm: new Map(), alias: new Map() };

function buildAltKeysForTable(t) {
    const parts = splitCamelOrUnderscore(t.name).map(toTrStem).map(normalizeTR);
    const keys = new Set();
    parts.forEach(p => keys.add(p));
    ngrams(parts, 3).forEach(k => keys.add(k));
    keys.add(normalizeTR(t.name));
    keys.add(compact(t.name));
    if (keys.has('gorev') && keys.has('atama')) { keys.add('gorev atama'); keys.add('gorevatama'); }
    // sayfa/özellik isimleri
    if (/calendar/i.test(t.name)) { keys.add('takvim'); keys.add('calendar'); }
    if (/note/i.test(t.name)) { keys.add('not'); }
    if (/dynamic/i.test(t.name)) { keys.add('dinamik'); keys.add('hazir tablo'); keys.add('hazir tablo yukle'); }
    if (/board/i.test(t.name)) { keys.add('raci'); keys.add('dynamicboard'); }

    const aliasKeys = TABLE_ALIASES[compact(t.name)] || [];
    aliasKeys.forEach(a => keys.add(a));
    return { keys: uniq([...keys]).map(compact), parts };
}

async function refreshSchema() {
    const pool = await getPool();
    const tablesRes = await pool.request().query(`
    SELECT TABLE_SCHEMA, TABLE_NAME, TABLE_TYPE
    FROM INFORMATION_SCHEMA.TABLES
    WHERE TABLE_TYPE IN ('BASE TABLE','VIEW')
      AND TABLE_SCHEMA NOT IN ('sys','INFORMATION_SCHEMA')
  `);

    const tableList = tablesRes.recordset.map(r => ({
        schema: r.TABLE_SCHEMA,
        name: r.TABLE_NAME,
        type: r.TABLE_TYPE,
        fqName: `[${r.TABLE_SCHEMA}].[${r.TABLE_NAME}]`,
        norm: compact(r.TABLE_NAME),
        parts: splitCamelOrUnderscore(r.TABLE_NAME).map(p => toTrStem(p))
    }));

    const newTables = [];
    for (const t of tableList) {
        const colsRes = await pool.request()
            .input('schema', mssql.NVarChar, t.schema)
            .input('table', mssql.NVarChar, t.name)
            .query(`
        SELECT c.COLUMN_NAME, c.DATA_TYPE, c.IS_NULLABLE,
               COLUMNPROPERTY(OBJECT_ID(CONCAT(c.TABLE_SCHEMA,'.',c.TABLE_NAME)), c.COLUMN_NAME, 'IsIdentity') AS IsIdentity
        FROM INFORMATION_SCHEMA.COLUMNS c
        WHERE c.TABLE_SCHEMA=@schema AND c.TABLE_NAME=@table
        ORDER BY c.ORDINAL_POSITION
      `);

        const cols = colsRes.recordset.map(c => ({
            name: c.COLUMN_NAME,
            type: c.DATA_TYPE,
            isNullable: c.IS_NULLABLE === 'YES',
            isIdentity: !!c.IsIdentity
        }));

        const idCandidates = cols.filter(c => /(^id$)|(_id$)|(id$)/i.test(c.name)).map(c => c.name);
        const nameCandidates = cols.filter(c => /(name|ad|isim|title|aciklama|description)/i.test(c.name)).map(c => c.name);

        const { keys } = buildAltKeysForTable(t);
        newTables.push({ ...t, columns: cols, idCandidates, nameCandidates, altKeys: keys });
    }

    SCHEMA.tables = newTables;
    SCHEMA.byNorm = new Map(newTables.map(t => [t.norm, t]));
    const alias = new Map(); newTables.forEach(t => t.altKeys.forEach(k => alias.set(k, t)));
    SCHEMA.alias = alias;
    return SCHEMA;
}

// ---------- Güvenli SELECT / COUNT ----------
const bracketIdentifier = id => `[${String(id).replace(/]/g, ']]')}]`;

function buildSelectQuery(table, filters = [], limit = 200, selectCols = null) {
    const allCols = table.columns.map(c => c.name);
    let colsArr = allCols;
    if (Array.isArray(selectCols) && selectCols.length) {
        const wanted = new Set(selectCols.map(c => compact(c)));
        colsArr = allCols.filter(c => wanted.has(compact(c)));
        if (!colsArr.length) colsArr = allCols;
    }
    const cols = colsArr.map(c => bracketIdentifier(c)).join(', ');
    const tableName = table.fqName;
    const safeLimit = Math.max(1, Math.min(limit || 200, 1000));

    const whereParts = [], inputs = {};
    filters.forEach((f, i) => {
        const p = `p${i}`, col = bracketIdentifier(f.col);
        if (f.op === 'like') { whereParts.push(`${col} LIKE @${p}`); inputs[p] = { type: mssql.NVarChar, value: `%${f.val}%` }; }
        else { whereParts.push(`${col} = @${p}`); inputs[p] = { type: mssql.NVarChar, value: f.val }; }
    });

    const where = whereParts.length ? `WHERE ${whereParts.join(' AND ')}` : '';
    return { sql: `SELECT TOP (${safeLimit}) ${cols} FROM ${tableName} ${where}`, inputs };
}

function buildCountQuery(table, filters = []) {
    const tableName = table.fqName;
    const whereParts = [], inputs = {};
    filters.forEach((f, i) => {
        const p = `p${i}`, col = bracketIdentifier(f.col);
        if (f.op === 'like') { whereParts.push(`${col} LIKE @${p}`); inputs[p] = { type: mssql.NVarChar, value: `%${f.val}%` }; }
        else { whereParts.push(`${col} = @${p}`); inputs[p] = { type: mssql.NVarChar, value: f.val }; }
    });
    const where = whereParts.length ? `WHERE ${whereParts.join(' AND ')}` : '';
    return { sql: `SELECT COUNT(1) AS TotalCount FROM ${tableName} ${where}`, inputs };
}

// ---------- LLM Sınıflandırma ----------
async function classifyIntent(userText) {
    const prompt = `
ONLY JSON. No prose.
Extract: {"intent":"read|write|unknown","action":string,"table":string|null,"id":string|number|null,"column":string|null,"value":string|null}
If the user wants INSERT/UPDATE/DELETE/CREATE/ALTER/TRUNCATE/MERGE or "ekle/sil/güncelle/olustur/değiştir", intent="write".
If the user wants list/show/find/summary/search/details/count/describe/columns/özet/yorumla, intent="read".
User: """${userText}"""
`;
    try {
        const res = await axios.post(`${OLLAMA_URL}/v1/responses`, { model: OLLAMA_MODEL, input: prompt }, { timeout: 20000 });
        let txt = '';
        if (Array.isArray(res.data?.output)) txt = res.data.output.map(o => o?.content?.[0]?.text || '').join(' ');
        else if (typeof res.data === 'string') txt = res.data;
        else txt = JSON.stringify(res.data);
        const m = txt.match(/\{[\s\S]*\}/); return JSON.parse(m ? m[0] : txt);
    } catch {
        const low = (userText || '').toLowerCase();
        const writeKeys = ['insert', 'update', 'delete', 'drop', 'create', 'alter', 'truncate', 'merge', 'ekle', 'sil', 'güncelle', 'olustur', 'değiştir'];
        if (writeKeys.some(k => low.includes(k))) return { intent: 'write' };
        return { intent: 'read' };
    }
}

// ---------- Yazma Niyetini Katı Engelle ----------
function isWriteLike(text) {
    const low = (text || '').toLowerCase();
    return ['insert', 'update', 'delete', 'drop', 'create', 'alter', 'truncate', 'merge', 'ekle', 'sil', 'güncelle', 'oluştur', 'olustur', 'değiştir', 'degistir'].some(k => low.includes(k));
}

function isVoiceQuery(text) {
    const low = normalizeQueryTypos(text);
    return /ses\s*kaydi|ses\s*dosyasi|audio|voice|wav|mp3/.test(low);
}


function normalizeQueryTypos(text) {
    const low = normalizeTR(text);
    return low
        .replace(/listesti/g, 'listesi')
        .replace(/gorev\s*listesti/g, 'gorev listesi')
        .replace(/görev\s*listesti/g, 'gorev listesi');
}

function extractIdFromText(raw, cls) {
    if (cls?.id != null) {
        return String(cls.id).trim();
    }

    const m = raw.match(/(?:id|ıd|idsi|id'si)\s*[:#]?\s*(\d{1,12})/i) || raw.match(/#(\d{1,12})/);
    return m ? m[1] : null;
}

function buildIdFilterCandidates(table, idValue) {
    if (!idValue) return [];
    const names = [];
    const first = pickIdColumn(table);
    if (first) names.push(first);
    for (const c of table.idCandidates || []) {
        if (!names.includes(c)) names.push(c);
    }
    return names.map(name => ({ col: name, op: '=', val: idValue }));
}

// ---------- Tablo Bulma (güçlü kurallar) ----------
const NEG_IDENTITY_HINTS = ['role', 'rol', 'claim', 'kimlik', 'identity', 'kullanici', 'user', 'login', 'token', 'auth', 'yetki', 'authorization'];

function baseTokensAndPhrases(text) {
    const words = normalizeTR(text).split(/\s+/).map(toTrStem).filter(Boolean);
    const phrasesArr = ngrams(words, 3);
    return { tokens: new Set(phrasesArr.map(compact).concat(words.map(compact))), phrases: new Set(phrasesArr.map(compact)), partsSet: new Set(words) };
}

function scoreTableForQuery(table, tokens, phrases, partsSet) {
    let score = 0;
    if (tokens.has(table.norm) || phrases.has(table.norm)) score += 8;
    for (const ak of table.altKeys) { if (tokens.has(ak) || phrases.has(ak)) score += 6; }
    for (const ak of table.altKeys) { for (const q of phrases) { if (ak.includes(q) || q.includes(ak)) score += 3; } }
    for (const t of tokens) { if (table.altKeys.includes(t)) score += 1; }

    // özel: task+assignment / gorev+atama
    const tp = new Set(table.parts.map(p => toTrStem(p)));
    const hasTA = (tp.has('task') || tp.has('gorev')) && (tp.has('assignment') || tp.has('atama'));
    const qTA = (partsSet.has('task') || partsSet.has('gorev')) && (partsSet.has('assignment') || partsSet.has('atama'));
    if (hasTA && qTA) score += 10;

    // AspNet* negatif, kullanıcı istemiyorsa
    if (/^AspNet/i.test(table.name) || /User|Role|Claim|Login|Token/i.test(table.name)) {
        const hasIdentityHint = [...partsSet].some(w => NEG_IDENTITY_HINTS.includes(w));
        if (!hasIdentityHint) score -= 8;
    }
    return score;
}

function bestTableFromText(text) {
    const { tokens, phrases, partsSet } = baseTokensAndPhrases(text);
    let best = null, bestScore = -999;
    for (const t of SCHEMA.tables) {
        const s = scoreTableForQuery(t, tokens, phrases, partsSet);
        if (s > bestScore) { best = t; bestScore = s; }
    }
    return { table: best, score: bestScore };
}

// Kesin eşleme kuralları (önce bunlar)
function strictKeywordRoute(text) {
    const low = normalizeQueryTypos(text);

    // yardımcı: isim regex ile ara
    const findBy = (regexArr, prefer = []) => {
        const arr = SCHEMA.tables.filter(t => regexArr.some(r => r.test(t.name)));
        if (!arr.length) return null;
        for (const p of prefer) {
            const f = arr.find(t => new RegExp(p, 'i').test(t.name));
            if (f) return f;
        }
        return arr[0];
    };

    // 1) TAKVİM
    if (/\btakvim\b|calendar/.test(low)) {
        const t = findBy([/^Calendar/i, /Calendar/i, /Event/i, /Schedule/i], ['CalendarTasks', 'Calendar']);
        if (t) return t;
    }
    // 2) DİNAMİK TABLO / HAZIR TABLO
    if (/dinamik|hazir\s*tablo|hazir\s*tablo\s*yukle/.test(low)) {
        const t = findBy([/^DynamicTable/i, /DynamicTables?/i, /Dynamic/i], ['DynamicTableDefinitions', 'DynamicTables']);
        if (t) return t;
    }
    // 3) NOT
    if (/\bnot\b|note/.test(low)) {
        const t = findBy([/^Notes?/i, /Note/i], ['Notes']);
        if (t) return t;
    }
    // 4) RACI / BOARD
    if (/\braci\b|dynamicboard|board/.test(low)) {
        const t = findBy([/^DynamicBoard/i, /Board/i], ['DynamicBoardItems', 'DynamicBoardComments']);
        if (t) return t;
    }
    // 5) GÖREV ATAMA
    if (/(gorev\s*atama)|\btask\s*assign|assignment\s*list|atama\s*listesi|gorev\s*listesi|gorev\s*listesti/.test(low)) {
        const t = findBy([/^TaskAssignments?/i, /^TaskAssignment/i], ['TaskAssignments']);
        if (t) return t;
    }
    // 6) GÖREV (sadece task derse önce Tasks, yoksa Assignments)
    if (/\bgorev\b|\btask\b|gorev\s*listesi|task\s*list/.test(low)) {
        const tasks = SCHEMA.tables.find(t => /^Tasks$/i.test(t.name) || /^Task$/i.test(t.name));
        if (tasks) return tasks;
        const ta = SCHEMA.tables.find(t => /^TaskAssignments?/i.test(t.name));
        if (ta) return ta;
    }
    return null;
}

function findTableByHint(hint) {
    if (!hint) return null;
    const h = compact(hint);
    if (SCHEMA.byNorm.has(h)) return SCHEMA.byNorm.get(h);
    if (SCHEMA.alias.has(h)) return SCHEMA.alias.get(h);
    for (const [k, t] of SCHEMA.alias.entries()) { if (k.includes(h) || h.includes(k)) return t; }
    return null;
}

function pickIdColumn(table) {
    if (table?.idCandidates?.length) return table.idCandidates[0];
    const cand = table?.columns?.find(c => /(^id$)|(_id$)/i.test(c.name));
    return cand ? cand.name : (table?.columns?.[0]?.name || null);
}

// seçilecek alanları kullanıcı cümlesinden çek
function parseRequestedColumns(text, table) {
    const m = text.match(/(?:alan|kolon|sütun|sutun)(?:lar[ıi]?|lar)?\s*(?:[:\-]|\s+)(.+)$/i);
    if (!m) return null;
    const raw = m[1]
        .replace(/ ve /gi, ',')
        .replace(/[,;]+/g, ',')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
    if (!raw.length) return null;
    const set = new Set(table.columns.map(c => compact(c.name)));
    const cols = raw.filter(x => set.has(compact(x)));
    return cols.length ? cols : null;
}

// ---------- Özet ----------
async function summarizeTable(table, filters = [], selectCols = null) {
    const pool = await getPool();
    const { sql: cSql, inputs: cIn } = buildCountQuery(table, filters);
    const cReq = pool.request(); for (const k of Object.keys(cIn || {})) { const { type, value } = cIn[k]; cReq.input(k, type, value); }
    const cRs = await cReq.query(cSql);
    const total = cRs.recordset?.[0]?.TotalCount ?? 0;

    const { sql, inputs } = buildSelectQuery(table, filters, 5, selectCols);
    const req = pool.request(); for (const k of Object.keys(inputs || {})) { const { type, value } = inputs[k]; req.input(k, type, value); }
    const rs = await req.query(sql);
    const rows = rs.recordset || [];

    const cols = table.columns.map(c => `${c.name} (${c.type})${c.isIdentity ? ' [IDENTITY]' : ''}${c.isNullable ? ' [NULL]' : ''}`);
    return [
        `🗂️ Tablo: ${table.fqName} (${table.type === 'VIEW' ? 'view' : 'table'})`,
        `🔢 Kayıt sayısı: ${total}`,
        table.idCandidates.length ? `🆔 ID aday(ları): ${table.idCandidates.join(', ')}` : '',
        table.nameCandidates.length ? `🏷️ İsim/başlık alan(ları): ${table.nameCandidates.join(', ')}` : '',
        `📑 Sütunlar (ilk 12):`,
        ...cols.slice(0, 12).map(s => '  - ' + s),
        `📌 Örnek ilk 5 kayıt:`,
        '```json',
        JSON.stringify(rows, null, 2),
        '```'
    ].filter(Boolean).join('\n');
}

// ---------- DEBUG ----------
app.get('/debug/tables', async (_, res) => {
    try {
        if (!SCHEMA.tables.length) await refreshSchema();
        res.json({
            count: SCHEMA.tables.length,
            items: SCHEMA.tables.map(t => ({
                table: t.fqName, type: t.type,
                idCandidates: t.idCandidates, nameCandidates: t.nameCandidates,
                altKeyCount: t.altKeys.length
            }))
        });
    } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
});

app.get('/', (_, res) => res.send('Read-only Chatbot (MSSQL + Ollama) çalışıyor.'));

// ---------- SOCKET ----------
io.on('connection', socket => {
    socket.emit('bot-response', 'Read-only chatbot hazır (yazma istekleri reddedilir).');

    socket.on('refresh-schema', async (_, cb) => {
        try { await refreshSchema(); cb && cb({ ok: true, tables: SCHEMA.tables.map(t => t.fqName) }); }
        catch (e) { cb && cb({ ok: false, error: String(e.message || e) }); }
    });

    socket.on('user-message', async (text, cb) => {
        try {
            const raw = text || '';
            const low = normalizeQueryTypos(raw);

            // 0) yazma engeli
            if (isWriteLike(raw)) {
                const msg = READ_ONLY_WARNING;
                socket.emit('bot-response', msg);
                return cb && cb({ ok: false, reason: 'write_forbidden' });
            }

            if (isVoiceQuery(raw)) {
                socket.emit('bot-response', VOICE_UNAVAILABLE_WARNING);
                return cb && cb({ ok: false, reason: 'voice_unavailable' });
            }

            // 1) şema
            if (!SCHEMA.tables.length) await refreshSchema();

            // 2) niyet
            const cls = await classifyIntent(raw);
            if (String(cls?.intent || '') === 'write') {
                const msg = READ_ONLY_WARNING;
                socket.emit('bot-response', msg);
                return cb && cb({ ok: false, reason: 'write_forbidden' });
            }

            // 3) tablo seçimi: kesin kurallar -> LLM ipucu -> skor -> sayfa-anahtar kelime
            let table = strictKeywordRoute(raw);
            if (!table && cls?.table) table = findTableByHint(cls.table);
            if (!table) {
                const { table: best } = bestTableFromText(raw);
                if (best) table = best;
            }
            if (!table) table = null; // guessByPageKeywords artık strictKeywordRoute içinde

            if (!table) {
                socket.emit('bot-response', 'Hangi tabloyu kastettiğini anlayamadım. Net tablo adı ver (örn. "TaskAssignment").');
                return cb && cb({ ok: false, reason: 'no_table' });
            }

            // 4) filtre ve kolon
            const filters = [];
            const requestedId = extractIdFromText(raw, cls);
            const idCandidates = buildIdFilterCandidates(table, requestedId);
            if (idCandidates.length) {
                filters.push(idCandidates[0]);
            } else {
                const nameCol = table.nameCandidates?.[0];
                if (nameCol) {
                    const q = raw.match(/"([^"]+)"/) || raw.match(/'([^']+)'/);
                    const guess = q ? q[1] : null;
                    if (guess?.trim()) filters.push({ col: nameCol, op: 'like', val: guess.trim() });
                }
            }
            const selectCols = parseRequestedColumns(raw, table);

            // 5) “özet/yorum/bilgi”
            const wantsSummary = /özet|ozet|yorum|yorumla|describe|summary|columns?|schema|bilgi|analiz|istatistik|yorumlar\s*misin/.test(low);
            if (wantsSummary) {
                let summaryFilters = filters;
                let payload = await summarizeTable(table, summaryFilters, selectCols);

                if (requestedId && idCandidates.length > 1 && payload.includes('🔢 Kayıt sayısı: 0')) {
                    for (const candidateFilter of idCandidates.slice(1)) {
                        const nextPayload = await summarizeTable(table, [candidateFilter], selectCols);
                        if (!nextPayload.includes('🔢 Kayıt sayısı: 0')) {
                            summaryFilters = [candidateFilter];
                            payload = nextPayload;
                            break;
                        }
                    }
                }
                socket.emit('bot-response', payload);
                return cb && cb({ ok: true, summary: true, table: table.fqName });
            }

            // 6) listeleme
            const wantsAll = /bütün verileri yaz|butun verileri yaz|tüm verileri yaz|tum verileri yaz|hepsini yaz|all data|write all data/.test(low);
            const wantsAllProperties = /tum ozellik|tüm özellik|butun ozellik|all properties|all fields/.test(low);
            const limit = wantsAll ? 1000 : (wantsAllProperties ? 50 : 200);

            const { sql, inputs } = buildSelectQuery(table, filters, limit, selectCols);
            const req = (await getPool()).request();
            for (const k of Object.keys(inputs || {})) { const { type, value } = inputs[k]; req.input(k, type, value); }
            const rs = await req.query(sql);
            const rows = rs.recordset || [];

            if (!rows.length && requestedId && idCandidates.length > 1) {
                for (const candidateFilter of idCandidates.slice(1)) {
                    const retry = buildSelectQuery(table, [candidateFilter], limit, selectCols);
                    const retryReq = (await getPool()).request();
                    for (const k of Object.keys(retry.inputs || {})) { const { type, value } = retry.inputs[k]; retryReq.input(k, type, value); }
                    const retryRs = await retryReq.query(retry.sql);
                    if ((retryRs.recordset || []).length) {
                        rows.length = 0;
                        rows.push(...retryRs.recordset);
                        break;
                    }
                }
            }
            
            if (!rows.length) {
                socket.emit('bot-response', `🔎 ${table.name} tablosunda kriterlere uygun kayıt bulunamadı.`);
                return cb && cb({ ok: true, count: 0, table: table.fqName, rows: [] });
            }

            const sampleKeys = wantsAllProperties ? Object.keys(rows[0] || {}) : Object.keys(rows[0] || {}).slice(0, 12);
            const visibleCount = wantsAllProperties ? Math.min(10, rows.length) : Math.min(5, rows.length);
            const preview = rows.slice(0, visibleCount).map(r => {
                const o = {}; sampleKeys.forEach(k => o[k] = r[k]); return o;
            });

            socket.emit('bot-response', [
                `✅ ${table.name} (${rows.length} kayıt — ilk ${visibleCount} gösterildi):`,
                '```json', JSON.stringify(preview, null, 2), '```',
                wantsAll && rows.length > preview.length ? 'ℹ️ Tüm kayıtlar çekildi; önizlemede ilk satırlar gösterildi.' : ''
            ].join('\n'));

            return cb && cb({ ok: true, count: rows.length, table: table.fqName, rows: preview });

        } catch (err) {
            const msg = String(err?.message || err);
            socket.emit('bot-response', `⚠️ Hata: ${msg}`);
            cb && cb({ ok: false, error: msg });
        }
    });
});

// ---------- Sunucu ----------
(async () => {
    try {
        await refreshSchema();
        console.log('📘 Veritabanı şeması yüklendi. Tablo sayısı:', SCHEMA.tables.length);
    } catch (e) {
        console.error('Şema yüklenirken hata:', e);
        process.exit(1);
    }
    server.listen(PORT, () => {
        console.log(`✔ Read-only Chatbot port ${PORT} üzerinde çalışıyor`);
        console.log('GET  http://localhost:' + PORT + '/debug/tables');
    });
})();
