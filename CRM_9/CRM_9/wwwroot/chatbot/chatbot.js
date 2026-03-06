const SOCKET_URL = "http://localhost:3001";
const STORAGE_KEY = "crm_chatbot_messages_v3";
const STATE_KEY = "crm_chatbot_state_v3";

const INTRO_MESSAGE = `Merhaba! Ben ZamanChat.
Yapabildigim islemler:
1) Sekme adini yaz
2) Islemi yaz: ozetle, yorumla, butun bilgilerini yaz
3) ID yaz (Takvim icin tarih yaz)

Ornekler:
- Gorev Atama da Id:5 olan veriyi ozetle
- Gorev Atama da Id:5 olan veriyi yorumla
- Gorev Atama da Id:5 olan verinin butun bilgilerini yaz
- Takvim de 03.02.2026 gununu ozetle

Not:
- Veri ekleme, silme ve guncelleme islemi yapamam.
- Ses kaydi icerigini cozumleyemem; yalnizca dosya bilgisini aktarabilirim.`;

const container = document.getElementById("chatbot-container");
const messages = document.getElementById("chat-messages");
const input = document.getElementById("chat-input");
const sendBtn = document.getElementById("chat-send");
const clearBtn = document.getElementById("chat-clear");
const minimizeBtn = document.getElementById("chat-minimize");
const expandBtn = document.getElementById("chat-expand");
const closeBtn = document.getElementById("chat-close");
const launcher = document.getElementById("chat-launcher");
const statusLabel = document.getElementById("chat-status");
const chipButtons = Array.from(document.querySelectorAll(".chat-chip"));

if (!container || !messages || !input || !sendBtn || !clearBtn || !minimizeBtn || !expandBtn || !closeBtn || !launcher || !statusLabel) {
    console.error("Chatbot bilesenleri bulunamadi.");
} else {
    let history = loadHistory();

    const socket = io(SOCKET_URL, {
        transports: ["websocket", "polling"],
        reconnection: true,
        reconnectionAttempts: Infinity,
        timeout: 10000
    });

    restoreState();
    ensureIntroInHistory();
    renderHistory();
    syncUI();
    wireEvents();

    socket.on("connect", () => {
        setStatus("Cevrimici", "status-online");
        socket.emit("refresh-schema", null, () => { });
    });

    socket.on("disconnect", () => {
        setStatus("Baglanti yok", "status-offline");
    });

    socket.on("connect_error", (err) => {
        setStatus("Baglanti hatasi", "status-offline");
        console.warn("Chatbot baglanti hatasi:", err?.message || err);
    });

    socket.on("bot-response", (msg) => {
        appendMessage("bot", String(msg || ""), { persist: true });
    });

    function wireEvents() {
        sendBtn.addEventListener("click", sendMessage);

        input.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });

        chipButtons.forEach((btn) => {
            btn.addEventListener("click", () => {
                input.value = btn.getAttribute("data-template") || "";
                input.focus();
            });
        });

        clearBtn.addEventListener("click", () => {
            const approved = window.confirm("Konusma gecmisini silmek istedigine emin misin?");
            if (!approved) return;

            history = [{ sender: "bot", text: INTRO_MESSAGE }];
            saveHistory();
            messages.innerHTML = "";
            renderHistory();
            appendMessage("bot", "Konusma gecmisi silindi.", { persist: false });
        });

        minimizeBtn.addEventListener("click", () => {
            container.classList.toggle("minimized");
            if (container.classList.contains("minimized")) container.classList.remove("expanded");
            syncUI();
            saveState();
        });

        expandBtn.addEventListener("click", () => {
            container.classList.toggle("expanded");
            if (container.classList.contains("expanded")) container.classList.remove("minimized");
            syncUI();
            saveState();
        });

        closeBtn.addEventListener("click", () => {
            container.classList.add("closed");
            container.classList.remove("minimized");
            syncUI();
            saveState();
        });

        launcher.addEventListener("click", () => {
            container.classList.remove("closed");
            container.classList.remove("minimized");
            syncUI();
            saveState();
            input.focus();
        });
    }

    function sendMessage() {
        const text = input.value.trim();
        if (!text) return;

        appendMessage("user", text, { persist: true });
        input.value = "";

        if (!socket.connected) {
            appendMessage("bot", "Chatbot servisine baglanilamadi. NodeBot acik olmali.", { persist: true });
            return;
        }

        socket.emit("user-message", text, (ack) => {
            if (!ack || ack.ok !== false || !ack.message) return;

            const technicalCodes = new Set(["unsupported_action", "table_not_found"]);
            if (technicalCodes.has(String(ack.message))) return;

            const last = history[history.length - 1];
            if (last?.sender === "bot" && last.text === ack.message) return;

            appendMessage("bot", String(ack.message), { persist: true });
        });
    }

    function appendMessage(sender, text, options = {}) {
        const { persist = true, cssClass = "" } = options;
        const bubble = document.createElement("div");
        bubble.className = `${sender} ${cssClass}`.trim();
        bubble.textContent = text;
        messages.appendChild(bubble);
        messages.scrollTop = messages.scrollHeight;

        if (persist) {
            history.push({ sender, text });
            saveHistory();
        }
    }

    function renderHistory() {
        history.forEach((item) => {
            if (!item || typeof item.text !== "string") return;
            const cssClass = item.sender === "bot" && item.text === INTRO_MESSAGE ? "chat-intro" : "";
            appendMessage(item.sender === "user" ? "user" : "bot", item.text, { persist: false, cssClass });
        });
    }

    function ensureIntroInHistory() {
        const hasCurrentIntro = history.some((x) => x?.sender === "bot" && x?.text === INTRO_MESSAGE);
        if (hasCurrentIntro) return;

        history = history.filter((x) => !(x?.sender === "bot" && typeof x?.text === "string" && x.text.includes("Merhaba! Ben ZamanChat")));
        history.unshift({ sender: "bot", text: INTRO_MESSAGE });
        saveHistory();
    }

    function loadHistory() {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];

        try {
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) return [];
            return parsed.filter((x) => (x?.sender === "user" || x?.sender === "bot") && typeof x?.text === "string");
        } catch {
            localStorage.removeItem(STORAGE_KEY);
            return [];
        }
    }

    function saveHistory() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    }

    function restoreState() {
        const raw = localStorage.getItem(STATE_KEY);
        if (!raw) return;

        try {
            const state = JSON.parse(raw);
            container.classList.toggle("closed", !!state?.isClosed);
            container.classList.toggle("minimized", !!state?.isMinimized);
            container.classList.toggle("expanded", !!state?.isExpanded);
        } catch {
            localStorage.removeItem(STATE_KEY);
        }
    }

    function saveState() {
        const state = {
            isClosed: container.classList.contains("closed"),
            isMinimized: container.classList.contains("minimized"),
            isExpanded: container.classList.contains("expanded")
        };
        localStorage.setItem(STATE_KEY, JSON.stringify(state));
    }

    function syncUI() {
        const isClosed = container.classList.contains("closed");
        launcher.style.display = isClosed ? "flex" : "none";
        minimizeBtn.textContent = container.classList.contains("minimized") ? "Ac" : "Kucult";
        expandBtn.textContent = container.classList.contains("expanded") ? "Daralt" : "Buyut";
    }

    function setStatus(text, cls) {
        statusLabel.textContent = text;
        statusLabel.classList.remove("status-online", "status-offline");
        if (cls) statusLabel.classList.add(cls);
    }
}