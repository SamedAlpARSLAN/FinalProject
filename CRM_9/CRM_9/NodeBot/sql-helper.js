const sql = require("mssql");

const config = {
    user: "sa",
    password: "Ss1234.123", // SA hesabınızın şifresi
    server: "LAPTOP-HTD71DAA\\SQLEXPRESS", // SQL Server adı
    database: "CRM_10", // kullanmak istediğiniz veritabanı
    options: {
        encrypt: false,             // Local bağlantı için false
        trustServerCertificate: true
    }
};

// Tüm tablo adlarını listele
async function listAllTableNames() {
    let pool;
    try {
        pool = await sql.connect(config);
        const result = await pool.request().query("SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE'");
        return result.recordset.map(r => r.TABLE_NAME);
    } catch (err) {
        console.error("❌ Tablo listeleme hatası:", err);
        return [];
    } finally {
        if (pool) await pool.close();
    }
}

// Belirli bir tablonun ilk 5 kaydını getir (örnek için)
async function getTopFromTable(tableName) {
    let pool;
    try {
        pool = await sql.connect(config);
        const result = await pool.request().query(`SELECT TOP 5 * FROM [${tableName}]`);
        return result.recordset;
    } catch (err) {
        console.error("❌ SQL sorgu hatası:", err);
        return [];
    } finally {
        if (pool) await pool.close();
    }
}

// Belirli bir tablodan, belirtilen ID'ye sahip kaydı getir
async function getRecordById(tableName, id) {
    let pool;
    try {
        pool = await sql.connect(config);
        const sampleResult = await pool.request().query(`SELECT TOP 1 * FROM [${tableName}]`);
        if (sampleResult.recordset.length === 0) {
            return null;
        }
        const columns = Object.keys(sampleResult.recordset[0]);
        let idColumn = columns.find(col => col.toLowerCase() === tableName.toLowerCase() + "id");
        if (!idColumn) {
            if (tableName.toLowerCase().endsWith("s")) {
                const singularName = tableName.slice(0, -1);
                idColumn = columns.find(col => col.toLowerCase() === singularName.toLowerCase() + "id");
            }
        }
        if (!idColumn) {
            idColumn = columns.find(col => col.toLowerCase().endswith("id")) || columns[0];
        }
        const query = `SELECT * FROM [${tableName}] WHERE [${idColumn}] = @recordId`;
        const result = await pool.request()
            .input('recordId', sql.Int, parseInt(id))
            .query(query);
        return result.recordset.length > 0 ? result.recordset[0] : null;
    } catch (err) {
        console.error("❌ Kayıt getirilemedi:", err);
        return null;
    } finally {
        if (pool) await pool.close();
    }
}

// Belirli bir tablodaki toplam kayıt sayısını getir
async function countTable(tableName) {
    let pool;
    try {
        pool = await sql.connect(config);
        const result = await pool.request().query(`SELECT COUNT(*) as cnt FROM [${tableName}]`);
        return result.recordset[0].cnt;
    } catch (err) {
        console.error("❌ Tablo sayısı alınamadı:", err);
        return 0;
    } finally {
        if (pool) await pool.close();
    }
}

// Takvim görevleri tablosunda (CalendarTasks) belirli bir tarih için kayıtları getir
async function getCalendarTasksByDate(date) {
    let pool;
    try {
        pool = await sql.connect(config);
        const result = await pool.request()
            .input('taskDate', sql.Date, date)
            .query("SELECT * FROM CalendarTasks WHERE CONVERT(date, TaskDate) = @taskDate");
        return result.recordset;
    } catch (err) {
        console.error("❌ Takvim görevi arama hatası:", err);
        return [];
    } finally {
        if (pool) await pool.close();
    }
}

// Görev tablosunda (TaskAssignments) belirli bir içerik metnini arama (başlık, içerik veya notlar içinde)
async function searchTaskByContent(text) {
    let pool;
    try {
        pool = await sql.connect(config);
        const result = await pool.request()
            .input('searchText', sql.NVarChar(200), `%${text}%`)
            .query("SELECT * FROM TaskAssignments WHERE TaskContent LIKE @searchText OR TaskNotes LIKE @searchText OR TaskComments LIKE @searchText OR Title LIKE @searchText");
        return result.recordset.length > 0 ? result.recordset[0] : null;
    } catch (err) {
        console.error("❌ İçerik arama sorgu hatası:", err);
        return null;
    } finally {
        if (pool) await pool.close();
    }
}

// Görevlerle ilgili genel analiz (opsiyonel kullanım)
async function analyzeTaskAssignments() {
    let pool;
    try {
        pool = await sql.connect(config);
        const result = await pool.request().query("SELECT * FROM TaskAssignments");
        const today = new Date();
        const tasks = result.recordset;
        if (tasks.length === 0) return "Görev bulunamadı.";
        let overdue = 0, dueToday = 0, future = 0, noDeadline = 0;
        tasks.forEach(task => {
            if (!task.TaskDueDate) {
                noDeadline++;
                return;
            }
            const due = new Date(task.TaskDueDate);
            const diffDays = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
            if (diffDays < 0) overdue++;
            else if (diffDays === 0) dueToday++;
            else future++;
        });
        return `🧾 Toplam ${tasks.length} görev bulundu.\n📌 Geçmiş: ${overdue}, Bugün: ${dueToday}, Gelecek: ${future}, Belirsiz: ${noDeadline}\n💡 Öneri: Bugünün görevlerini önceliklendir, geciken görevleri gözden geçir.`;
    } catch (err) {
        return `❌ Görev analizi başarısız: ${err.message}`;
    } finally {
        if (pool) await pool.close();
    }
}

module.exports = {
    listAllTableNames,
    getTopFromTable,
    getRecordById,
    searchTaskByContent,
    analyzeTaskAssignments,
    countTable,
    getCalendarTasksByDate
};
