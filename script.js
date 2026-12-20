const $ = (selector) => document.querySelector(selector);
const state = { messages: [], chats: [], busy: false, activeId: null };
const STORAGE_KEY = "ilyaai_chats_v1";
const WORKER_KEY = "ilyaai_worker_url";
const DEFAULT_WORKER_URL = "https://steep-wave-d008.tatanatrusenkova185.workers.dev";

const messagesEl = $("#messages");
const welcomeEl = $("#welcome");
const inputEl = $("#promptInput");
const sendButton = $("#sendButton");

function loadChats() {
  try { state.chats = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
  catch { state.chats = []; }
  renderHistory();
}
function saveChats() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.chats.slice(0, 30)));
  renderHistory();
}
function currentChat() {
  return state.chats.find(chat => chat.id === state.activeId);
}
function startNewChat() {
  state.activeId = null;
  state.messages = [];
  messagesEl.innerHTML = "";
  welcomeEl.hidden = false;
  renderHistory();
  inputEl.focus();
}
function renderHistory() {
  const list = $("#historyList");
  list.innerHTML = "";
  if (!state.chats.length) {
    list.innerHTML = '<div class="history-empty">Здесь появятся твои чаты</div>';
    return;
  }
  state.chats.forEach(chat => {
    const button = document.createElement("button");
    button.className = "history-item" + (chat.id === state.activeId ? " active" : "");
    button.textContent = chat.title || "Новый чат";
    button.addEventListener("click", () => openChat(chat.id));
    list.append(button);
  });
}
function openChat(id) {
  const chat = state.chats.find(item => item.id === id);
  if (!chat) return;
  state.activeId = id;
  state.messages = chat.messages || [];
  renderMessages();
  welcomeEl.hidden = state.messages.length > 0;
  renderHistory();
  $("#sidebar").classList.remove("open");
}
function addMessage(role, text) {
  state.messages.push({ role, content: text });
  const chat = currentChat();
  if (chat) chat.messages = state.messages;
  saveChats();
  renderMessages();
}
function renderMessages() {
  messagesEl.innerHTML = "";
  state.messages.forEach(message => {
    const row = document.createElement("div");
    row.className = "message " + (message.role === "user" ? "user" : "assistant");
    if (message.role !== "user") {
      const avatar = document.createElement("div");
      avatar.className = "message-avatar";
      avatar.textContent = "I";
      row.append(avatar);
    }
    const content = document.createElement("div");
    content.className = "message-content";
    content.textContent = message.content;
    row.append(content);
    messagesEl.append(row);
  });
  messagesEl.scrollIntoView({ block: "end", behavior: "smooth" });
}
function setBusy(value) {
  state.busy = value;
  sendButton.disabled = value;
  sendButton.innerHTML = value ? "…" : "<span>➤</span>";
}
function getWorkerUrl() {
  return (localStorage.getItem(WORKER_KEY) || DEFAULT_WORKER_URL).trim().replace(/\/$/, "");
}
function showSettings() {
  $("#workerUrl").value = getWorkerUrl();
  $("#saveStatus").textContent = "";
  $("#settingsModal").hidden = false;
}
async function sendMessage(text) {
  const prompt = text.trim();
  if (!prompt || state.busy) return;
  const endpoint = getWorkerUrl();
  if (!endpoint) {
    showSettings();
    $("#saveStatus").textContent = "Сначала укажи адрес Cloudflare Worker.";
    return;
  }
  welcomeEl.hidden = true;
  if (!state.activeId) {
    state.activeId = String(Date.now());
    state.chats.unshift({ id: state.activeId, title: prompt.slice(0, 36), messages: [] });
  }
  addMessage("user", prompt);
  inputEl.value = "";
  inputEl.style.height = "auto";
  setBusy(true);
  const typingRow = document.createElement("div");
  typingRow.className = "message assistant";
  typingRow.id = "typing";
  typingRow.innerHTML = '<div class="message-avatar">I</div><div class="message-content typing">IlyaAI думает…</div>';
  messagesEl.append(typingRow);
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: state.messages.map(item => ({
          role: item.role,
          content: item.content
        }))
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = data?.error?.message || data?.error || "Не удалось выполнить запрос.";
      throw new Error(typeof detail === "string" ? detail : JSON.stringify(detail));
    }
    const answer = data?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) {
      throw new Error("Модель вернула пустой ответ. Попробуй ещё раз.");
    }
    addMessage("assistant", answer.trim());
  } catch (error) {
    addMessage("assistant", "Не получилось получить ответ: " + error.message + "\nПроверь адрес Worker и его настройки.");
  } finally {
    $("#typing")?.remove();
    setBusy(false);
    inputEl.focus();
  }
}

$("#chatForm").addEventListener("submit", event => {
  event.preventDefault();
  sendMessage(inputEl.value);
});
inputEl.addEventListener("input", () => {
  inputEl.style.height = "auto";
  inputEl.style.height = Math.min(inputEl.scrollHeight, 150) + "px";
});
document.querySelectorAll(".suggestion").forEach(button => {
  button.addEventListener("click", () => sendMessage(button.dataset.prompt || ""));
});
$("#newChat").addEventListener("click", startNewChat);
$("#settingsButton").addEventListener("click", showSettings);
$("#topSettings").addEventListener("click", showSettings);
$("#closeSettings").addEventListener("click", () => { $("#settingsModal").hidden = true; });
$("#saveSettings").addEventListener("click", () => {
  const value = $("#workerUrl").value.trim();
  if (!/^https:\/\/[a-z0-9.-]+\.workers\.dev\/?$/i.test(value)) {
    $("#saveStatus").textContent = "Введи полный адрес вида https://name.workers.dev";
    return;
  }
  localStorage.setItem(WORKER_KEY, value);
  $("#saveStatus").textContent = "Адрес сохранён!";
  setTimeout(() => { $("#settingsModal").hidden = true; }, 650);
});
$("#settingsModal").addEventListener("click", event => {
  if (event.target === $("#settingsModal")) $("#settingsModal").hidden = true;
});
$("#menuButton").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
loadChats();
