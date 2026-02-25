// Sunucu adresin
const SOCKET_URL = "http://localhost:3001";

// Bağlan
const socket = io(SOCKET_URL, { transports: ["websocket", "polling"] });
const input = document.getElementById("chat-input");
const messages = document.getElementById("chat-messages");

// Bağlantı olayları (teşhis için)
socket.on("connect", () => appendMessage("bot", "🔌 Bağlandım."));
socket.on("disconnect", (r) => appendMessage("bot", "⚠️ Bağlantı koptu: " + r));
socket.on("connect_error", (e) => appendMessage("bot", "❌ Bağlanırken hata: " + e.message));

// Sunucudan bot mesajı
socket.on("bot-response", (msg) => appendMessage("bot", msg));

// İlk bağlanınca şemayı yüklet (server otomatik yüklüyor ama garanti olsun)
socket.emit("refresh-schema", null, (res) => {
    if (res?.ok) appendMessage("bot", `📘 Şema yüklendi (${res.tables.length} tablo).`);
});

// Enter ile gönder
input.addEventListener("keypress", (e) => {
    if (e.key === "Enter" && input.value.trim() !== "") {
        const msg = input.value.trim();
        appendMessage("user", msg);

        // ❗ Doğru event adı: user-message
        socket.emit("user-message", msg, (ack) => {
            if (ack && ack.ok === false && ack.message) {
                appendMessage("bot", ack.message);
            }
        });

        input.value = "";
    }
});

// Mesajı ekranda göster
function appendMessage(sender, text) {
    const div = document.createElement("div");
    div.className = sender;
    div.textContent = text;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
}
