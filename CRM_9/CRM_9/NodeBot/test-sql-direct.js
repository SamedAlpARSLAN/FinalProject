const sql = require("mssql/msnodesqlv8");

const config = {
    server: "LAPTOP-HTD71DAA\\SQLEXPRESS", // Bilgisayar adın bu şekildeyse doğru
    database: "CRM_10",
    driver: "msnodesqlv8",
    options: {
        trustedConnection: true
    }
};

async function test() {
    try {
        const pool = await sql.connect(config);
        console.log("✅ Bağlantı başarılı.");

        const result = await pool.request().query("SELECT TOP 3 * FROM [EE]");
        console.log("📊 EE tablosu verileri:");
        console.log(result.recordset);
    } catch (err) {
        console.error("❌ HATA:", err.message);
    } finally {
        await sql.close(); // Bağlantıyı kapat
    }
}

test();
