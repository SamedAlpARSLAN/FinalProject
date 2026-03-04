// Sunucu adresin
const SOCKET_URL = "http://localhost:3001";
const STORAGE_KEY = "crm_chatbot_messages_v2";
const STATE_KEY = "crm_chatbot_state_v2";

const socket = io(SOCKET_URL, { transports: ["websocket", "polling"] });
const container = document.getElementById("chatbot-container");
const messages = document.getElementById("chat-messages");
const input = document.getElementById("chat-input");
const sendBtn = document.getElementById("chat-send");
const clearBtn = document.getElementById("chat-clear");
const minimizeBtn = document.getElementById("chat-minimize");
const launcher = document.getElementById("chat-launcher");

function saveState() {
    const state = {
        isClosed: container.classList.contains("closed"),
        isMinimized: container.classList.contains("minimized")
    };
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

function restoreState() {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return;

    try {
        const state = JSON.parse(raw);
        if (state?.isClosed) container.classList.add("closed");
        if (state?.isMinimized) container.classList.add("minimized");
    } catch {
        localStorage.removeItem(STATE_KEY);
    }

    syncLauncherVisibility();
}

function syncLauncherVisibility() {
    launcher.style.display = container.classList.contains("closed") ? "flex" : "none";
    minimizeBtn.textContent = container.classList.contains("minimized") ? "Genişlet" : "Küçült";
}

function persistMessages() {
    const payload = [...messages.querySelectorAll(".bot, .user")].map(node => ({
        sender: node.classList.contains("user") ? "user" : "bot",
        text: node.textContent || ""
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

function restoreMessages() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
        appendMessage("bot", "👋 Hoş geldiniz! Kullanım: Id vererek özet, yorum ve tüm alanları isteyebilirsiniz.");
        appendMessage("bot", "🔒 Bu chatbot sadece okumaya açıktır: veri ekleme/silme/güncelleme/oluşturma yapamaz.");
        return;
    }


    try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed) || parsed.length === 0) {
            throw new Error("Geçersiz kayıt");
        }

        parsed.forEach(item => {
            if (!item?.sender || typeof item.text !== "string") return;
            appendMessage(item.sender, item.text, false);
        });
    } catch {
        localStorage.removeItem(STORAGE_KEY);
        appendMessage("bot", "👋 Hoş geldiniz! Kullanım: Id vererek özet, yorum ve tüm alanları isteyebilirsiniz.");
    }
}

function appendMessage(sender, text, save = true) {
    const div = document.createElement("div");
    div.className = sender;
    div.textContent = text;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;

    if (save) persistMessages();
}

function sendMessage() {
    if (!input.value.trim()) return;

    const msg = input.value.trim();
    appendMessage("user", msg);

    socket.emit("user-message", msg, (ack) => {
        if (ack && ack.ok === false && ack.message) {
            appendMessage("bot", ack.message);
        }
    });

    input.value = "";
}

input.addEventListener("keypress", (e) => {
    if (e.key === "Enter") sendMessage();
});
sendBtn?.addEventListener("click", sendMessage);


chipButtons.forEach(btn => {
    btn.addEventListener("click", () => {
        const template = btn.getAttribute("data-template");
        if (!template) return;
        input.value = template;
        input.focus();
    });
});

clearBtn?.addEventListener("click", () => {
    messages.innerHTML = "";
    localStorage.removeItem(STORAGE_KEY);
    appendMessage("bot", "Konuşma geçmişi silindi.");
});

minimizeBtn?.addEventListener("click", () => {
    container.classList.toggle("minimized");
    syncLauncherVisibility();
    saveState();
});

launcher?.addEventListener("click", () => {
    container.classList.remove("closed");
    container.classList.remove("minimized");
    syncLauncherVisibility();
    saveState();
});

document.getElementById("chat-close")?.addEventListener("click", () => {
    container.classList.add("closed");
    syncLauncherVisibility();
    saveState();
});

socket.on("connect", () => {
    const items = messages.querySelectorAll(".bot");
    const last = items.length ? items[items.length - 1].textContent : "";
    if (last !== "🔌 Bağlandım.") appendMessage("bot", "🔌 Bağlandım.");
});
socket.on("disconnect", (r) => appendMessage("bot", "⚠️ Bağlantı koptu: " + r));
socket.on("connect_error", (e) => appendMessage("bot", "❌ Bağlanırken hata: " + e.message));
socket.on("bot-response", (msg) => appendMessage("bot", msg));

socket.emit("refresh-schema", null, (res) => {
    if (res?.ok) appendMessage("bot", `📘 Şema yüklendi (${res.tables.length} tablo).`);
});

restoreMessages();
restoreState();
syncLauncherVisibility();