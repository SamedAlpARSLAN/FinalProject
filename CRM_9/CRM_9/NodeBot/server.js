// ============ server.js ============
// Read-only chatbot server (MSSQL)

import express from 'express';
import http from 'http';
import { Server as IOServer } from 'socket.io';
import cors from 'cors';

let mssql = null;
try {
    mssql = (await import('mssql/msnodesqlv8.js')).default;
} catch {
    console.error('msnodesqlv8 yok. Kur: npm i msnodesqlv8');
    process.exit(1);
}

const PORT = 3001;
const sqlConfig = {
    driver: 'msnodesqlv8',
    connectionString:
        'Driver={ODBC Driver 17 for SQL Server};' +
        'Server=LAPTOP-HTD71DAA\\SQLEXPRESS;' +
        'Database=OTU_Final_Project_Bireysel;' +
        'Trusted_Connection=Yes;' +
        'TrustServerCertificate=Yes;'
};

const READ_ONLY_WARNING = 'Nazik bir hatirlatma: Bu sohbet yardimcisi sadece okuma modunda calisir. Veri ekleme, silme veya guncelleme islemi yapamam.';
const VOICE_UNAVAILABLE_WARNING = 'Ses kaydi dosyasini gorebilirim ama icerigini ozetleyip yorumlayamam. Istersen ses disindaki alanlari detayli aktarabilirim.';
const ACTION_HINT = 'Sadece su islemleri yapabilirim: ozetle, yorumla, butun bilgilerini yaz.';
const TAB_HINT = 'Lutfen sekmenin tam adini yaz: Takvim, Gorev Atama, Dinamik Tablo, Hazir Tablo Yukle, Not, Gorev/Gorevler, RACI.';

const PROFILE = Object.freeze({
    CALENDAR: 'calendar',
    TASK_ASSIGNMENT: 'task_assignment',
    TASK_ITEMS: 'task_items',
    NOTE: 'note',
    RACI: 'raci',
    DYNAMIC_TABLE: 'dynamic_table',
    UPLOADED_TABLE: 'uploaded_table'
});

const PROFILE_UI_NAME = Object.freeze({
    [PROFILE.CALENDAR]: 'Takvim',
    [PROFILE.TASK_ASSIGNMENT]: 'Gorev Atama',
    [PROFILE.TASK_ITEMS]: 'Gorev/Gorevler',
    [PROFILE.NOTE]: 'Not',
    [PROFILE.RACI]: 'RACI',
    [PROFILE.DYNAMIC_TABLE]: 'Dinamik Tablo',
    [PROFILE.UPLOADED_TABLE]: 'Hazir Tablo Yukle'
});

const PROFILE_TABLE_PATTERNS = Object.freeze({
    [PROFILE.CALENDAR]: [/^CalendarTasks?$/i, /^Calendar/i],
    [PROFILE.TASK_ASSIGNMENT]: [/^TaskAssignments?$/i, /^TaskAssignment/i],
    [PROFILE.TASK_ITEMS]: [/^TaskItems?$/i, /^Tasks?$/i],
    [PROFILE.NOTE]: [/^Notes?$/i, /^Note/i],
    [PROFILE.RACI]: [/^DynamicBoardItems?$/i, /^DynamicBoard/i],
    [PROFILE.DYNAMIC_TABLE]: [/^DynamicTableDefinitions?$/i, /^DynamicTable/i],
    [PROFILE.UPLOADED_TABLE]: [/^UploadedTables?$/i, /^Uploaded/i]
});

const PROFILE_CHILD_TABLE_PATTERNS = Object.freeze({
    [PROFILE.DYNAMIC_TABLE]: [/^DynamicTableData$/i, /^DynamicTableDatas$/i],
    [PROFILE.UPLOADED_TABLE]: [/^UploadedRows?$/i]
});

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

function normalizeTR(s = '') {
    return String(s || '')
        .toLocaleLowerCase('tr-TR')
        .replace(/\u0131/g, 'i')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s_]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

const compact = (s) => normalizeTR(s).replace(/[\s_]+/g, '');
const uniq = (arr) => [...new Set(arr)];

function detectAction(text) {
    const low = normalizeTR(text);
    if (/(^|\s)(yorumla|yorum)($|\s)/.test(low)) return 'comment';
    if (/(^|\s)(ozetle|ozet)($|\s)/.test(low)) return 'summary';
    if (/(butun|tum).*(bilgi|ozellik)|bilgilerini\s*yaz|ozelliklerini\s*yaz|tum\s*bilgileri\s*yaz/.test(low)) return 'full';
    return null;
}

function detectProfileFromText(text) {
    const low = normalizeTR(text);

    if (/hazir\s*tablo\s*yukle|hazir\s*tablo|uploaded\s*table/.test(low)) return PROFILE.UPLOADED_TABLE;
    if (/dinamik\s*tablo|dynamic\s*table/.test(low)) return PROFILE.DYNAMIC_TABLE;
    if (/gorev\s*atama|task\s*assignment|assignment\s*list|atama\s*listesi/.test(low)) return PROFILE.TASK_ASSIGNMENT;
    if (/gorev\s*gorevler|gorev\/gorevler|\bgorevler\b|task\s*items?|task\s*list/.test(low)) return PROFILE.TASK_ITEMS;
    if (/(^|\s)not($|\s)|\bnotes?\b/.test(low)) return PROFILE.NOTE;
    if (/\braci\b|dynamic\s*board|\bboard\b/.test(low)) return PROFILE.RACI;
    if (/\btakvim\b|\bcalendar\b/.test(low)) return PROFILE.CALENDAR;

    return null;
}

function parseDateFromText(text) {
    const raw = String(text || '');

    const tr = raw.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
    if (tr) {
        const day = Number(tr[1]);
        const month = Number(tr[2]);
        const year = Number(tr[3]);
        const d = new Date(year, month - 1, day);
        if (d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day) {
            return { year, month, day, label: `${String(day).padStart(2, '0')}.${String(month).padStart(2, '0')}.${year}` };
        }
    }

    const iso = raw.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (iso) {
        const year = Number(iso[1]);
        const month = Number(iso[2]);
        const day = Number(iso[3]);
        const d = new Date(year, month - 1, day);
        if (d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day) {
            return { year, month, day, label: `${String(day).padStart(2, '0')}.${String(month).padStart(2, '0')}.${year}` };
        }
    }

    return null;
}

function extractIdFromText(raw) {
    const text = String(raw || '');
    const m = text.match(/(?:\bid\b|\u0131d)\s*[:#]?\s*(\d{1,12})/i) || text.match(/#(\d{1,12})/);
    return m ? Number(m[1]) : null;
}

function isWriteLike(text) {
    const low = normalizeTR(text);
    return ['insert', 'update', 'delete', 'drop', 'create', 'alter', 'truncate', 'merge', 'ekle', 'sil', 'guncelle', 'olustur', 'degistir', 'duzelt']
        .some((k) => low.includes(k));
}

function isVoiceQuery(text) {
    const low = normalizeTR(text);
    return /ses\s*kaydi|ses\s*dosyasi|audio|voice|wav|mp3/.test(low);
}

function splitCamelOrUnderscore(name) {
    if (!name) return [];
    const base = String(name)
        .replace(/[_\-]+/g, ' ')
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2');
    return base.split(/\s+/).filter(Boolean);
}

function ngrams(words, maxN = 3) {
    const out = [];
    for (let n = 1; n <= maxN; n++) {
        for (let i = 0; i <= words.length - n; i++) {
            out.push(words.slice(i, i + n).join(' '));
        }
    }
    return out;
}

const WORD_MAP = new Map(Object.entries({
    task: 'gorev',
    tasks: 'gorev',
    assignment: 'atama',
    assignments: 'atama',
    calendar: 'takvim',
    note: 'not',
    notes: 'not',
    dynamic: 'dinamik',
    board: 'board',
    raci: 'raci'
}));
const toStem = (w) => WORD_MAP.get(compact(w)) || compact(w);

const TABLE_ALIASES = {
    taskassignments: ['gorev atama', 'task assignment', 'assignment list'],
    taskitems: ['gorev gorevler', 'gorevler', 'task items', 'task list'],
    notes: ['not', 'note', 'notlar'],
    calendartasks: ['takvim', 'calendar'],
    dynamictabledefinitions: ['dinamik tablo', 'dynamic table'],
    dynamictabledata: ['dinamik tablo veri', 'dynamic table data'],
    uploadedtables: ['hazir tablo', 'hazir tablo yukle', 'uploaded table'],
    uploadedrows: ['hazir tablo satir', 'uploaded rows'],
    dynamicboarditems: ['raci', 'dynamic board', 'board'],
    dynamicboardcomments: ['raci yorum', 'board yorum']
};

let poolPromise = null;
async function getPool() {
    if (!poolPromise) {
        poolPromise = mssql.connect(sqlConfig).catch((err) => {
            poolPromise = null;
            throw err;
        });
    }
    return poolPromise;
}

let SCHEMA = { tables: [], byNorm: new Map(), alias: new Map() };

function buildAltKeysForTable(table) {
    const parts = splitCamelOrUnderscore(table.name).map(toStem).map(normalizeTR);
    const keys = new Set();

    parts.forEach((p) => keys.add(p));
    ngrams(parts, 3).forEach((k) => keys.add(k));
    keys.add(normalizeTR(table.name));
    keys.add(compact(table.name));

    (TABLE_ALIASES[compact(table.name)] || []).forEach((alias) => keys.add(alias));
    return uniq([...keys]).map(compact);
}

async function refreshSchema() {
    const pool = await getPool();
    const tablesRes = await pool.request().query(`
        SELECT TABLE_SCHEMA, TABLE_NAME, TABLE_TYPE
        FROM INFORMATION_SCHEMA.TABLES
        WHERE TABLE_TYPE IN ('BASE TABLE','VIEW')
          AND TABLE_SCHEMA NOT IN ('sys','INFORMATION_SCHEMA')
        ORDER BY TABLE_SCHEMA, TABLE_NAME
    `);

    const tables = [];

    for (const row of tablesRes.recordset) {
        const colsRes = await pool.request()
            .input('schema', mssql.NVarChar, row.TABLE_SCHEMA)
            .input('table', mssql.NVarChar, row.TABLE_NAME)
            .query(`
                SELECT c.COLUMN_NAME, c.DATA_TYPE, c.IS_NULLABLE,
                       COLUMNPROPERTY(OBJECT_ID(CONCAT(c.TABLE_SCHEMA,'.',c.TABLE_NAME)), c.COLUMN_NAME, 'IsIdentity') AS IsIdentity
                FROM INFORMATION_SCHEMA.COLUMNS c
                WHERE c.TABLE_SCHEMA=@schema AND c.TABLE_NAME=@table
                ORDER BY c.ORDINAL_POSITION
            `);

        const columns = colsRes.recordset.map((c) => ({
            name: c.COLUMN_NAME,
            type: c.DATA_TYPE,
            isNullable: c.IS_NULLABLE === 'YES',
            isIdentity: !!c.IsIdentity
        }));

        const idCandidates = columns.filter((c) => /(^id$)|(_id$)|(id$)/i.test(c.name)).map((c) => c.name);

        const table = {
            schema: row.TABLE_SCHEMA,
            name: row.TABLE_NAME,
            type: row.TABLE_TYPE,
            fqName: `[${row.TABLE_SCHEMA}].[${row.TABLE_NAME}]`,
            norm: compact(row.TABLE_NAME),
            parts: splitCamelOrUnderscore(row.TABLE_NAME).map((p) => toStem(p)),
            columns,
            idCandidates,
            altKeys: []
        };

        table.altKeys = buildAltKeysForTable(table);
        tables.push(table);
    }

    SCHEMA.tables = tables;
    SCHEMA.byNorm = new Map(tables.map((t) => [t.norm, t]));

    const alias = new Map();
    tables.forEach((t) => t.altKeys.forEach((k) => alias.set(k, t)));
    SCHEMA.alias = alias;

    return SCHEMA;
}

const bracketIdentifier = (name) => `[${String(name).replace(/]/g, ']]')}]`;

function buildSelectQuery(table, filters = [], limit = 200) {
    const safeLimit = Math.max(1, Math.min(limit || 200, 2000));
    const cols = table.columns.map((c) => bracketIdentifier(c.name)).join(', ');

    const whereParts = [];
    const inputs = {};

    filters.forEach((f, i) => {
        const key = `p${i}`;
        const col = bracketIdentifier(f.col);
        whereParts.push(`${col} = @${key}`);
        inputs[key] = { type: f.type || mssql.NVarChar, value: f.val };
    });

    const where = whereParts.length ? `WHERE ${whereParts.join(' AND ')}` : '';

    return {
        sql: `SELECT TOP (${safeLimit}) ${cols} FROM ${table.fqName} ${where}`,
        inputs
    };
}

async function runSelect(table, filters = [], limit = 200) {
    const { sql, inputs } = buildSelectQuery(table, filters, limit);
    const req = (await getPool()).request();

    Object.keys(inputs).forEach((k) => req.input(k, inputs[k].type, inputs[k].value));
    const rs = await req.query(sql);
    return rs.recordset || [];
}

function getTableByPatterns(patterns = []) {
    for (const p of patterns) {
        const found = SCHEMA.tables.find((t) => p.test(t.name));
        if (found) return found;
    }
    return null;
}

function resolveProfileByTable(table) {
    if (!table) return null;
    for (const key of Object.keys(PROFILE_TABLE_PATTERNS)) {
        if (PROFILE_TABLE_PATTERNS[key].some((r) => r.test(table.name))) return key;
    }
    return null;
}

function pickBestTableFallback(text) {
    const words = normalizeTR(text).split(/\s+/).map(toStem).filter(Boolean);
    const phrases = ngrams(words, 3).map(compact);
    const tokens = new Set(words.map(compact).concat(phrases));

    let best = null;
    let bestScore = -Infinity;

    for (const table of SCHEMA.tables) {
        let score = 0;
        if (tokens.has(table.norm)) score += 8;
        table.altKeys.forEach((k) => { if (tokens.has(k)) score += 5; });

        const partOverlap = table.parts.map(compact).filter((p) => tokens.has(p)).length;
        score += partOverlap;

        if (score > bestScore) {
            best = table;
            bestScore = score;
        }
    }

    return best;
}

function resolveFriendlyTabName(table, profileKey = null) {
    if (profileKey && PROFILE_UI_NAME[profileKey]) return PROFILE_UI_NAME[profileKey];
    const inferred = resolveProfileByTable(table);
    if (inferred && PROFILE_UI_NAME[inferred]) return PROFILE_UI_NAME[inferred];
    return table?.name || 'Sekme';
}

function pickDateColumn(table) {
    const preferred = ['TaskDate', 'CalendarDate', 'Date', 'DueDate', 'ReminderTime', 'AssignedDate', 'CreatedAt'];
    for (const c of preferred) {
        const found = table.columns.find((x) => x.name.toLowerCase() === c.toLowerCase());
        if (found) return found.name;
    }

    const typed = table.columns.find((c) => /(date|datetime|smalldatetime|datetime2|time)/i.test(c.type));
    return typed ? typed.name : null;
}

function orderedIdColumns(table) {
    const idCols = table.columns.filter((c) => /(^id$)|(_id$)|(id$)/i.test(c.name));

    const weight = (col) => {
        let w = 0;
        if (col.isIdentity) w += 100;
        if (/^id$/i.test(col.name)) w += 80;
        if (new RegExp(`^${table.name}id$`, 'i').test(col.name)) w += 60;
        if (/(tableid|parenttaskid|boarditemid|racimatrixid)$/i.test(col.name)) w -= 40;
        return w;
    };

    return idCols.slice().sort((a, b) => weight(b) - weight(a)).map((c) => c.name);
}

async function fetchRowsById(table, idValue, limit = 100) {
    const cols = orderedIdColumns(table);
    if (!cols.length) return { rows: [], matchedColumn: null };

    for (const col of cols) {
        const rows = await runSelect(table, [{ col, val: Number(idValue), type: mssql.Int }], limit);
        if (rows.length) return { rows, matchedColumn: col };
    }

    return { rows: [], matchedColumn: cols[0] || null };
}

async function fetchRowsByCalendarDate(table, dateParts, limit = 300) {
    const dateColumn = pickDateColumn(table);
    if (!dateColumn) throw new Error('Takvim tablosunda tarih alani bulunamadi.');

    const safeLimit = Math.max(1, Math.min(limit || 300, 1000));
    const sql = `
        SELECT TOP (${safeLimit}) *
        FROM ${table.fqName}
        WHERE YEAR(${bracketIdentifier(dateColumn)}) = @y
          AND MONTH(${bracketIdentifier(dateColumn)}) = @m
          AND DAY(${bracketIdentifier(dateColumn)}) = @d
        ORDER BY ${bracketIdentifier(dateColumn)} ASC
    `;

    const req = (await getPool()).request();
    req.input('y', mssql.Int, dateParts.year);
    req.input('m', mssql.Int, dateParts.month);
    req.input('d', mssql.Int, dateParts.day);

    const rs = await req.query(sql);
    return { rows: rs.recordset || [], dateColumn };
}

async function fetchChildRowsByTableId(profileKey, tableId, limit = 500) {
    const childTable = getTableByPatterns(PROFILE_CHILD_TABLE_PATTERNS[profileKey] || []);
    if (!childTable) return [];

    const fkCols = childTable.columns
        .filter((c) => /(tableid|parentid|boarditemid|taskid)$/i.test(c.name))
        .map((c) => c.name);

    const candidates = fkCols.length
        ? fkCols
        : childTable.columns.filter((c) => /(^id$)|(_id$)|(id$)/i.test(c.name)).map((c) => c.name);

    for (const col of uniq(candidates)) {
        const rows = await runSelect(childTable, [{ col, val: Number(tableId), type: mssql.Int }], limit);
        if (rows.length) return rows;
    }

    return [];
}

function toDate(value) {
    if (value === null || value === undefined || value === '') return null;
    const d = value instanceof Date ? value : new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
}

function formatDateTR(value, withTime = true) {
    const d = toDate(value);
    if (!d) return String(value);

    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    if (!withTime) return `${dd}.${mm}.${yyyy}`;

    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${dd}.${mm}.${yyyy} ${hh}:${min}`;
}

function isDateLikeValue(value, key = '') {
    if (value instanceof Date) return true;
    if (typeof value !== 'string') return false;

    const hasDateHint = /(date|time|tarih|saat)/i.test(String(key || ''));
    const isoLike = /^\d{4}-\d{2}-\d{2}(t|\s)?/i.test(value.trim());
    return hasDateHint || isoLike;
}

function formatValue(value, key = '') {
    if (value === null || value === undefined || value === '') return 'Belirtilmedi';
    if (typeof value === 'boolean') return value ? 'Evet' : 'Hayir';
    if (isDateLikeValue(value, key)) return formatDateTR(value, true);
    if (typeof value === 'string') return value.trim() || 'Belirtilmedi';
    if (Array.isArray(value)) return value.map((x) => formatValue(x, key)).join(', ');
    if (typeof value === 'object') {
        try { return JSON.stringify(value); } catch { return String(value); }
    }
    return String(value);
}

function prettifyFieldName(name) {
    return String(name || '')
        .replace(/_/g, ' ')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .trim();
}

function truncateText(text, limit = 160) {
    const s = String(text || '').trim();
    if (s.length <= limit) return s;
    return `${s.slice(0, Math.max(0, limit - 3))}...`;
}

function parseJsonSafely(raw) {
    if (raw === null || raw === undefined || raw === '') return { ok: false, value: null };
    if (typeof raw === 'object') return { ok: true, value: raw };
    if (typeof raw !== 'string') return { ok: false, value: raw };

    try {
        return { ok: true, value: JSON.parse(raw) };
    } catch {
        return { ok: false, value: raw };
    }
}

function flattenObjectsFromRows(rows, jsonField = 'JsonData') {
    const parsed = [];
    let parseErrorCount = 0;

    rows.forEach((row) => {
        const p = parseJsonSafely(row?.[jsonField]);
        if (!p.ok) {
            parseErrorCount += 1;
            return;
        }

        if (Array.isArray(p.value)) {
            p.value.forEach((item) => {
                if (item && typeof item === 'object' && !Array.isArray(item)) parsed.push(item);
            });
            return;
        }

        if (p.value && typeof p.value === 'object') parsed.push(p.value);
    });

    return { parsed, parseErrorCount };
}

function allKeysFromObjects(objects = [], maxKeys = 30) {
    const set = new Set();
    for (const obj of objects) {
        if (!obj || typeof obj !== 'object' || Array.isArray(obj)) continue;
        Object.keys(obj).forEach((k) => set.add(k));
        if (set.size >= maxKeys) break;
    }
    return [...set];
}

function summarizeObjectLine(obj, maxFields = 6) {
    return Object.entries(obj || {})
        .slice(0, maxFields)
        .map(([k, v]) => `${prettifyFieldName(k)}: ${truncateText(formatValue(v, k), 45)}`)
        .join(' | ');
}

function daysUntil(value) {
    const d = toDate(value);
    if (!d) return null;

    const now = new Date();
    const a = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const b = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    return Math.round((b - a) / (24 * 60 * 60 * 1000));
}

function statusDone(status) {
    return /tamam|done|complete|bitti|kapandi/.test(normalizeTR(String(status || '')));
}

function sectionTitle(label, mode) {
    return `${label} | ${mode}`;
}

function buildSummary(profileKey, table, rows, label, extra = {}) {
    if (!rows.length) return `${label} icin kayit bulunamadi.`;

    if (profileKey === PROFILE.CALENDAR) {
        const completed = rows.filter((r) => r.IsCompleted === true || statusDone(r.TaskStatus)).length;
        const open = Math.max(0, rows.length - completed);
        const recurring = rows.filter((r) => r.IsRecurring === true || !!r.RecurrencePattern).length;

        const lines = [sectionTitle(label, 'Ozet')];
        lines.push(`- Toplam kayit: ${rows.length}`);
        lines.push(`- Tamamlanan: ${completed}`);
        lines.push(`- Bekleyen: ${open}`);
        lines.push(`- Tekrarlayan: ${recurring}`);

        const assignees = new Map();
        rows.forEach((r) => {
            const a = String(r.AssignedTo || '').trim();
            if (!a) return;
            assignees.set(a, (assignees.get(a) || 0) + 1);
        });

        if (assignees.size) {
            const top = [...assignees.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
                .map(([n, c]) => `${n} (${c})`).join(', ');
            lines.push(`- Sorumlu dagilimi: ${top}`);
        }

        lines.push('');
        lines.push('Gun ici kayitlar:');
        rows.slice().sort((a, b) => (toDate(a.TaskDate)?.getTime() || 0) - (toDate(b.TaskDate)?.getTime() || 0))
            .slice(0, 10)
            .forEach((r, i) => {
                const hhmm = toDate(r.TaskDate) ? formatDateTR(r.TaskDate, true).split(' ')[1] : '--:--';
                lines.push(`${i + 1}. ${hhmm} | ${formatValue(r.Title, 'Title')} | ${r.IsCompleted ? 'Tamamlandi' : 'Bekliyor'}`);
            });

        if (rows.length > 10) lines.push(`- Not: Ilk 10 kayit gosterildi (toplam ${rows.length}).`);
        return lines.join('\n');
    }

    const row = rows[0];
    const lines = [sectionTitle(label, 'Ozet')];

    if (profileKey === PROFILE.TASK_ASSIGNMENT) {
        lines.push(`- Gorev: ${formatValue(row.TaskContent, 'TaskContent')}`);
        lines.push(`- Durum: ${formatValue(row.TaskStatus, 'TaskStatus')}`);
        lines.push(`- Oncelik: ${formatValue(row.TaskPriority, 'TaskPriority')}`);
        lines.push(`- Atama: ${formatValue(row.AssignedBy)} -> ${formatValue(row.AssignedTo)}`);
        lines.push(`- Son tarih: ${formatValue(row.TaskDueDate, 'TaskDueDate')}`);
        lines.push(`- Takip gerekli: ${row.RequiresFollowUp ? 'Evet' : 'Hayir'}`);
        if (row.RequiresFollowUp) lines.push(`- Takip tarihi: ${formatValue(row.FollowUpDate, 'FollowUpDate')}`);
        return lines.join('\n');
    }

    if (profileKey === PROFILE.TASK_ITEMS) {
        lines.push(`- Baslik: ${formatValue(row.Title, 'Title')}`);
        lines.push(`- Durum: ${row.IsCompleted ? 'Tamamlandi' : 'Devam ediyor'}`);
        lines.push(`- Oncelik: ${formatValue(row.Priority, 'Priority')}`);
        lines.push(`- Son tarih: ${formatValue(row.DueDate, 'DueDate')}`);
        lines.push(`- Atanan: ${formatValue(row.AssignedTo, 'AssignedTo')}`);
        lines.push(`- RACI baglantisi: ${row.IncludeRACI ? 'Var' : 'Yok'}`);
        if (row.Description) lines.push(`- Aciklama: ${truncateText(formatValue(row.Description, 'Description'), 220)}`);
        return lines.join('\n');
    }

    if (profileKey === PROFILE.NOTE) {
        lines.push(`- Baslik: ${formatValue(row.Title, 'Title')}`);
        lines.push(`- Icerik ozeti: ${truncateText(formatValue(row.Content, 'Content'), 220)}`);
        lines.push(`- Kategori: ${formatValue(row.Category, 'Category')}`);
        lines.push(`- Etiketler: ${formatValue(row.Tags, 'Tags')}`);
        lines.push(`- Olusturma: ${formatValue(row.CreatedAt, 'CreatedAt')}`);
        lines.push(`- Guncelleme: ${formatValue(row.UpdatedAt, 'UpdatedAt')}`);
        if (row.VoiceNotePath) lines.push('- Not: Ses dosyasi bagli; icerigi cozumleyemem, sadece dosya bilgisini gosterebilirim.');
        return lines.join('\n');
    }

    if (profileKey === PROFILE.RACI) {
        lines.push(`- Baslik: ${formatValue(row.Title, 'Title')}`);
        lines.push(`- Tarih araligi: ${formatValue(row.StartDate, 'StartDate')} -> ${formatValue(row.EndDate, 'EndDate')}`);
        lines.push(`- Ilerleme: ${formatValue(row.Progress, 'Progress')}%`);
        lines.push(`- Roller: R=${formatValue(row.RoleR)} | A=${formatValue(row.RoleA)} | C=${formatValue(row.RoleC)} | I=${formatValue(row.RoleI)}`);
        lines.push(`- Olusturan: ${formatValue(row.CreatedBy, 'CreatedBy')}`);
        if (row.Notes) lines.push(`- Notlar: ${truncateText(formatValue(row.Notes, 'Notes'), 220)}`);
        return lines.join('\n');
    }

    if (profileKey === PROFILE.DYNAMIC_TABLE || profileKey === PROFILE.UPLOADED_TABLE) {
        const childRows = extra.childRows || [];
        const { parsed, parseErrorCount } = flattenObjectsFromRows(childRows, 'JsonData');
        const cols = allKeysFromObjects(parsed);

        if (profileKey === PROFILE.DYNAMIC_TABLE) {
            lines.push(`- Tablo adi: ${formatValue(row.Name, 'Name')}`);
            lines.push(`- Aciklama: ${formatValue(row.Description, 'Description')}`);
            lines.push(`- Alan tanimi: ${formatValue(row.Fields, 'Fields')}`);
        } else {
            lines.push(`- Yuklenen tablo: ${formatValue(row.TableName, 'TableName')}`);
        }

        lines.push(`- Satir sayisi: ${childRows.length}`);
        if (cols.length) lines.push(`- Kolonlar: ${cols.map((x) => prettifyFieldName(x)).join(', ')}`);

        if (parsed.length) {
            lines.push('');
            lines.push('Ornek satirlar:');
            parsed.slice(0, 3).forEach((obj, i) => lines.push(`${i + 1}. ${summarizeObjectLine(obj, 6)}`));
        }

        if (parseErrorCount > 0) lines.push(`- Not: ${parseErrorCount} satirin JsonData alani parse edilemedi.`);
        return lines.join('\n');
    }

    Object.entries(row).slice(0, 10).forEach(([k, v]) => lines.push(`- ${prettifyFieldName(k)}: ${truncateText(formatValue(v, k), 220)}`));
    return lines.join('\n');
}

function buildComment(profileKey, table, rows, label, extra = {}) {
    if (!rows.length) return `${label} icin kayit bulunamadi.`;

    const lines = [sectionTitle(label, 'Yorum')];

    if (profileKey === PROFILE.CALENDAR) {
        const completed = rows.filter((r) => r.IsCompleted === true || statusDone(r.TaskStatus)).length;
        const open = Math.max(0, rows.length - completed);
        const recurring = rows.filter((r) => r.IsRecurring === true || !!r.RecurrencePattern).length;
        const missingAssignee = rows.filter((r) => !String(r.AssignedTo || '').trim()).length;
        const queryDate = new Date(extra.dateParts.year, extra.dateParts.month - 1, extra.dateParts.day);
        const diff = daysUntil(queryDate);

        if (open > 0 && diff !== null && diff < 0) lines.push(`- Bu gun icin ${open} acik kayit var; gecikmis isler olabilir.`);
        else if (open > completed) lines.push('- Bekleyen kayitlar tamamlananlardan fazla; gunluk yogunluk yuksek.');
        else lines.push('- Tamamlanan/bekleyen dengesi iyi gorunuyor.');

        if (recurring > 0) lines.push(`- ${recurring} kayit tekrarlayan yapida; periyodik kontrol listesi faydali olur.`);
        if (missingAssignee > 0) lines.push(`- ${missingAssignee} kayitta sorumlu kisi belirtilmemis.`);

        const noReminder = rows.filter((r) => r.ReminderTime === null || r.ReminderTime === undefined).length;
        if (noReminder > 0) lines.push(`- ${noReminder} kayitta hatirlatma saati yok.`);

        return lines.join('\n');
    }

    const row = rows[0];

    if (profileKey === PROFILE.TASK_ASSIGNMENT) {
        const done = statusDone(row.TaskStatus) || !!row.CompletedDate;
        const dueIn = daysUntil(row.TaskDueDate);
        if (!done && dueIn !== null && dueIn < 0) lines.push('- Gorevin son tarihi gecmis; gecikme var.');
        if (!done && dueIn !== null && dueIn >= 0 && dueIn <= 2) lines.push('- Son tarih cok yakin; onceliklendirme gerekli.');
        if (/yuksek|high|acil|kritik/.test(normalizeTR(row.TaskPriority || ''))) lines.push('- Oncelik yuksek; sureci yakindan takip etmek iyi olur.');
        if (!row.AssignedTo) lines.push('- Atanan kisi bos; sorumluluk netlestirilmeli.');
        if (row.RequiresFollowUp && !row.FollowUpDate) lines.push('- Takip gerekli ama takip tarihi bos.');
        if (statusDone(row.TaskStatus) && !row.CompletedDate) lines.push('- Durum tamamlandi gorunuyor ancak CompletedDate bos.');
        if (lines.length === 1) lines.push('- Kayitta belirgin risk sinyali gorunmuyor.');
        return lines.join('\n');
    }

    if (profileKey === PROFILE.TASK_ITEMS) {
        const dueIn = daysUntil(row.DueDate);
        if (!row.IsCompleted && dueIn !== null && dueIn < 0) lines.push('- Gorev tamamlanmamis ve son tarih gecmis.');
        if (!row.IsCompleted && dueIn !== null && dueIn >= 0 && dueIn <= 2) lines.push('- Son tarih yakin; zaman planlamasi kritik.');
        if (row.IsCompleted && !row.CompletedAt) lines.push('- Tamamlandi isaretli fakat CompletedAt bos.');
        if (row.IncludeRACI && !row.RACI) lines.push('- IncludeRACI acik fakat RACI alani bos.');
        if (!row.AssignedTo) lines.push('- Atanan kisi belirtilmemis; sahiplik netlestirilebilir.');
        if (lines.length === 1) lines.push('- Gorev kaydi dengeli gorunuyor.');
        return lines.join('\n');
    }

    if (profileKey === PROFILE.NOTE) {
        const content = String(row.Content || '').trim();
        if (!content) lines.push('- Not icerigi bos.');
        else if (content.length < 15) lines.push('- Not icerigi cok kisa; aciklama genisletilebilir.');
        else lines.push('- Not icerigi yeterli uzunlukta.');

        if (!row.Category) lines.push('- Kategori bos; filtreleme icin kategori eklenebilir.');
        if (!row.Tags) lines.push('- Etiketler bos; aramayi kolaylastirmak icin etiket eklenebilir.');
        if (row.VoiceNotePath) lines.push('- Ses dosyasi bagli, ancak ses icerigini cozumleyemem.');
        return lines.join('\n');
    }

    if (profileKey === PROFILE.RACI) {
        const missing = ['RoleR', 'RoleA', 'RoleC', 'RoleI'].filter((k) => !String(row[k] || '').trim());
        const endIn = daysUntil(row.EndDate);
        const progress = Number(row.Progress || 0);

        if (missing.length) lines.push(`- Eksik RACI rolleri var: ${missing.map((x) => x.replace('Role', '')).join(', ')}.`);
        else lines.push('- Tum RACI rolleri doldurulmus gorunuyor.');

        if (endIn !== null && endIn < 0 && progress < 100) lines.push('- Bitis tarihi gecmis ama ilerleme %100 degil.');
        if (endIn !== null && endIn >= 0 && endIn <= 3 && progress < 100) lines.push('- Bitis tarihi yakin ve ilerleme tamamlanmamis.');
        if (!row.VisibleToRoles) lines.push('- Gorunurluk rolleri bos; erisim kapsami netlestirilebilir.');
        return lines.join('\n');
    }

    if (profileKey === PROFILE.DYNAMIC_TABLE || profileKey === PROFILE.UPLOADED_TABLE) {
        const childRows = extra.childRows || [];
        const { parsed, parseErrorCount } = flattenObjectsFromRows(childRows, 'JsonData');
        const cols = allKeysFromObjects(parsed);

        if (!childRows.length) lines.push('- Bu tabloda satir yok.');
        else lines.push(`- Bu tabloda ${childRows.length} satir var.`);

        if (cols.length) lines.push(`- Kolon kapsami: ${cols.map((x) => prettifyFieldName(x)).join(', ')}`);
        if (parseErrorCount > 0) lines.push(`- ${parseErrorCount} satirin JsonData alani parse edilemedi.`);

        if (lines.length === 1) lines.push('- Veri yapisi genel olarak tutarli gorunuyor.');
        return lines.join('\n');
    }

    lines.push('- Kayit alanlari okundu; sekmeye ozel yorum kurali bulunamadi.');
    return lines.join('\n');
}

function buildFull(profileKey, table, rows, label, extra = {}) {
    if (!rows.length) return `${label} icin kayit bulunamadi.`;

    if (profileKey === PROFILE.DYNAMIC_TABLE || profileKey === PROFILE.UPLOADED_TABLE) {
        const parent = rows[0];
        const childRows = extra.childRows || [];
        const lines = [sectionTitle(label, 'Butun Bilgiler')];

        lines.push('');
        lines.push('Ana kayit:');
        Object.entries(parent).forEach(([k, v]) => lines.push(`- ${prettifyFieldName(k)}: ${formatValue(v, k)}`));

        lines.push('');
        lines.push(`Bagli satir sayisi: ${childRows.length}`);

        const safeRows = childRows.slice(0, 100);
        safeRows.forEach((row, i) => {
            lines.push('');
            lines.push(`Satir ${i + 1}:`);
            Object.entries(row).forEach(([k, v]) => {
                if (compact(k) === 'jsondata') return;
                lines.push(`- ${prettifyFieldName(k)}: ${formatValue(v, k)}`);
            });

            const parsed = parseJsonSafely(row.JsonData);
            if (parsed.ok && parsed.value && typeof parsed.value === 'object') {
                lines.push('- JsonData (cozumlenmis):');
                const obj = Array.isArray(parsed.value) ? { items: parsed.value } : parsed.value;
                Object.entries(obj).forEach(([k, v]) => lines.push(`  ${prettifyFieldName(k)}: ${formatValue(v, k)}`));
            } else {
                lines.push(`- JsonData: ${formatValue(row.JsonData, 'JsonData')}`);
            }
        });

        if (childRows.length > safeRows.length) lines.push(`\nNot: Performans icin ilk ${safeRows.length} satir gosterildi.`);
        return lines.join('\n');
    }

    const safeRows = rows.slice(0, 80);
    const lines = [sectionTitle(label, 'Butun Bilgiler'), `Kayit sayisi: ${rows.length}`, ''];

    safeRows.forEach((row, i) => {
        lines.push(`Kayit ${i + 1}:`);

        const knownCols = table.columns.map((c) => c.name);
        knownCols.forEach((c) => lines.push(`- ${prettifyFieldName(c)}: ${formatValue(row[c], c)}`));

        const extras = Object.keys(row).filter((k) => !knownCols.includes(k));
        extras.forEach((k) => lines.push(`- ${prettifyFieldName(k)}: ${formatValue(row[k], k)}`));

        if (profileKey === PROFILE.NOTE && row.VoiceNotePath) {
            lines.push('- Not: Ses dosyasi icerigini cozumleyemem; yalnizca dosya bilgisini aktarabilirim.');
        }

        if (i < safeRows.length - 1) lines.push('');
    });

    if (rows.length > safeRows.length) lines.push(`\nNot: Performans icin ilk ${safeRows.length} kayit gosterildi.`);
    return lines.join('\n');
}

function chooseTableAndProfile(rawText) {
    const explicitProfile = detectProfileFromText(rawText);

    if (explicitProfile) {
        const table = getTableByPatterns(PROFILE_TABLE_PATTERNS[explicitProfile]);
        if (table) return { table, profileKey: explicitProfile };
    }

    const fallback = pickBestTableFallback(rawText);
    if (fallback) return { table: fallback, profileKey: resolveProfileByTable(fallback) };

    return { table: null, profileKey: explicitProfile };
}

app.get('/debug/tables', async (_, res) => {
    try {
        if (!SCHEMA.tables.length) await refreshSchema();

        res.json({
            count: SCHEMA.tables.length,
            items: SCHEMA.tables.map((t) => ({
                table: t.fqName,
                type: t.type,
                idCandidates: t.idCandidates,
                columns: t.columns.map((c) => ({ name: c.name, type: c.type, isIdentity: c.isIdentity }))
            }))
        });
    } catch (e) {
        res.status(500).json({ error: String(e?.message || e) });
    }
});

app.get('/', (_, res) => {
    res.send('ZamanChat server calisiyor.');
});

io.on('connection', (socket) => {
    socket.on('refresh-schema', async (_, cb) => {
        try {
            await refreshSchema();
            cb && cb({ ok: true, tables: SCHEMA.tables.map((t) => t.fqName) });
        } catch (e) {
            cb && cb({ ok: false, error: String(e?.message || e) });
        }
    });

    socket.on('user-message', async (text, cb) => {
        try {
            const raw = String(text || '').trim();
            if (!raw) {
                const msg = 'Bos mesaj gonderemezsin.';
                socket.emit('bot-response', msg);
                return cb && cb({ ok: false, message: msg });
            }

            if (isWriteLike(raw)) {
                socket.emit('bot-response', READ_ONLY_WARNING);
                return cb && cb({ ok: false, reason: 'write_forbidden' });
            }

            if (isVoiceQuery(raw)) {
                socket.emit('bot-response', VOICE_UNAVAILABLE_WARNING);
                return cb && cb({ ok: false, reason: 'voice_unavailable' });
            }

            if (!SCHEMA.tables.length) await refreshSchema();

            const action = detectAction(raw);
            if (!action) {
                socket.emit('bot-response', ACTION_HINT);
                return cb && cb({ ok: false, message: 'unsupported_action' });
            }

            const { table, profileKey } = chooseTableAndProfile(raw);
            if (!table) {
                socket.emit('bot-response', TAB_HINT);
                return cb && cb({ ok: false, reason: 'no_table' });
            }

            const friendlyTab = resolveFriendlyTabName(table, profileKey);

            if (profileKey === PROFILE.CALENDAR) {
                const dateParts = parseDateFromText(raw);
                if (!dateParts) {
                    const msg = 'Takvim sorgusu icin tarih gerekli. Ornek: Takvim de 02.01.2026 gununu ozetle';
                    socket.emit('bot-response', msg);
                    return cb && cb({ ok: false, message: msg });
                }

                const { rows } = await fetchRowsByCalendarDate(table, dateParts, action === 'full' ? 300 : 120);
                if (!rows.length) {
                    const msg = `Takvim icin ${dateParts.label} tarihinde kayit bulunamadi.`;
                    socket.emit('bot-response', msg);
                    return cb && cb({ ok: true, count: 0, table: table.fqName, rows: [] });
                }

                const label = `${friendlyTab} - ${dateParts.label}`;
                const payload = action === 'summary'
                    ? buildSummary(profileKey, table, rows, label, { dateParts })
                    : action === 'comment'
                        ? buildComment(profileKey, table, rows, label, { dateParts })
                        : buildFull(profileKey, table, rows, label, { dateParts });

                socket.emit('bot-response', payload);
                return cb && cb({ ok: true, count: rows.length, table: table.fqName, profile: profileKey });
            }

            const requestedId = extractIdFromText(raw);
            if (requestedId === null || Number.isNaN(requestedId)) {
                const msg = `Bu islem icin ID gerekli. Ornek: ${friendlyTab} de Id:1 olan veriyi ozetle`;
                socket.emit('bot-response', msg);
                return cb && cb({ ok: false, message: msg });
            }

            const { rows } = await fetchRowsById(table, requestedId, action === 'full' ? 100 : 10);
            if (!rows.length) {
                const msg = `${friendlyTab} sekmesinde Id:${requestedId} icin kayit bulunamadi.`;
                socket.emit('bot-response', msg);
                return cb && cb({ ok: true, count: 0, table: table.fqName, rows: [] });
            }

            let childRows = [];
            if (profileKey === PROFILE.DYNAMIC_TABLE || profileKey === PROFILE.UPLOADED_TABLE) {
                childRows = await fetchChildRowsByTableId(profileKey, requestedId, action === 'full' ? 1000 : 300);
            }

            const label = `${friendlyTab} - Id:${requestedId}`;
            const payload = action === 'summary'
                ? buildSummary(profileKey, table, rows, label, { childRows })
                : action === 'comment'
                    ? buildComment(profileKey, table, rows, label, { childRows })
                    : buildFull(profileKey, table, rows, label, { childRows });

            socket.emit('bot-response', payload);
            return cb && cb({ ok: true, count: rows.length, table: table.fqName, profile: profileKey });
        } catch (err) {
            const msg = String(err?.message || err);
            socket.emit('bot-response', `Chatbot hatasi: ${msg}`);
            cb && cb({ ok: false, error: msg });
        }
    });
});

(async () => {
    try {
        await refreshSchema();
        console.log('Veritabani semasi yuklendi. Tablo sayisi:', SCHEMA.tables.length);
    } catch (e) {
        console.error('Sema yuklenemedi:', e);
        process.exit(1);
    }

    server.listen(PORT, () => {
        console.log(`ZamanChat ${PORT} portunda calisiyor.`);
        console.log(`Debug: http://localhost:${PORT}/debug/tables`);
    });
})();
