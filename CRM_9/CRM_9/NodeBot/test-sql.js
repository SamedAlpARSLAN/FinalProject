// ✅ test-sql.js — ODBC Driver 17 ile bağlantı (msnodesqlv8 GEREKMİYOR)
const sql = require("mssql");

const config = {
    user: "sa",
    password: "Ss1234.123", // Veya yeni şifre: "Test1234!"
    server: "LAPTOP-HTD71DAA\\SQLEXPRESS",
    database: "CRM_10",
    options: {
        encrypt: false,             // Local bağlantı için false
        trustServerCertificate: true
    }
};

async function testConnection() {
    try {
        const pool = await sql.connect(config);
        console.log("✅ SQL Server bağlantısı başarılı.");

        const result = await pool.request().query(`
            SELECT TABLE_NAME 
            FROM INFORMATION_SCHEMA.TABLES 
            WHERE TABLE_TYPE = 'BASE TABLE'
        `);

        console.log("📋 Veritabanındaki tablolar:");
        result.recordset.forEach((table, index) => {
            console.log(`${index + 1}. ${table.TABLE_NAME}`);
        });

    } catch (err) {
        console.error("❌ Bağlantı veya sorgu hatası:", err.message);
    } finally {
        await sql.close();
    }
}

testConnection();
