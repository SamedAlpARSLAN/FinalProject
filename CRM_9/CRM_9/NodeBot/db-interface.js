const fs = require("fs");
const path = require("path");

// mock-data.json dosya yolu
const dbFilePath = path.join(__dirname, "mock-data.json");

// Veriyi dosyadan yükle
function loadData() {
    if (!fs.existsSync(dbFilePath)) return [];
    const raw = fs.readFileSync(dbFilePath, "utf8");
    try {
        return JSON.parse(raw);
    } catch (err) {
        console.error("❌ mock-data.json çözümleme hatası:", err);
        return [];
    }
}

// Veriyi dosyaya kaydet
function saveData(data) {
    fs.writeFileSync(dbFilePath, JSON.stringify(data, null, 2), "utf8");
}

// Anahtar kelimeye göre eşleşen veri bul ve rastgele bir yanıt döndür
function findByKeyword(keyword) {
    const data = loadData();
    const lowerKeyword = keyword.toLowerCase();

    const match = data.find(item =>
        item.keywords.some(k => lowerKeyword.includes(k.toLowerCase()))
    );

    if (match && Array.isArray(match.responses) && match.responses.length > 0) {
        const randomIndex = Math.floor(Math.random() * match.responses.length);
        return match.responses[randomIndex]; // ✅ Artık string döner
    }

    return null;
}

module.exports = {
    loadData,
    saveData,
    findByKeyword
};
