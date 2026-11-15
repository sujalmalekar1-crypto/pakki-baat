const API = window.PAKKI_BAAT_API || "http://127.0.0.1:8000/api/v1";
const HEALTH_URL = window.PAKKI_BAAT_HEALTH || "http://127.0.0.1:8000/health";
const state = { conversationId: null, mediaRecorder: null, chunks: [], recording: false };
const $ = (id) => document.getElementById(id);

function participantId() { return $("role").value === "worker" ? "dev_worker" : "dev_contractor"; }
function headers(json = true) { return json ? { "Content-Type": "application/json", "X-Dev-Participant-Id": participantId() } : { "X-Dev-Participant-Id": participantId() }; }
function showError(error) { $("error").textContent = error; $("error").classList.remove("hidden"); }
function clearError() { $("error").classList.add("hidden"); }
function label(value) { return value.replaceAll("_", " "); }

async function api(path, options = {}) {
  const response = await fetch(`${API}${path}`, options);
  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json") ? await response.json() : await response.blob();
  if (!response.ok) throw new Error(body?.error?.message || `Request failed (${response.status})`);
  return body;
}

async function checkConnection() {
  try {
    const response = await fetch(HEALTH_URL);
    const body = await response.json();
    if (!response.ok || body.status !== "healthy") throw new Error("Backend health check failed");
    $("connection").textContent = "Connected";
    $("connection").classList.add("ready");
  } catch {
    $("connection").textContent = "Not connected";
    $("connection").classList.remove("ready");
  }
}

async function startConversation(event) {
  event.preventDefault(); clearError();
  try {
    const body = {
      worker: { name: $("workerName").value, language: $("workerLanguage").value },
      contractor: { name: $("contractorName").value, language: $("contractorLanguage").value },
    };
    const result = await api("/conversations", { method: "POST", headers: { "Content-Type": "application/json", "X-Dev-Participant-Id": "dev_worker" }, body: JSON.stringify(body) });
    state.conversationId = result.conversation_id;
    $("setup").classList.add("hidden"); $("chat").classList.remove("hidden");
    $("conversationLabel").textContent = `Conversation ${state.conversationId.slice(-8)}`;
    $("participantLabel").textContent = `${result.worker.name} · ${result.contractor.name}`;
    $("connection").textContent = "Connected"; $("connection").classList.add("ready");
    await refreshSummary();
  } catch (error) { showError(error.message); }
}

function appendMessage(message) {
  const empty = $("messages").querySelector(".empty"); if (empty) empty.remove();
  const item = document.createElement("article"); item.className = `message ${message.speaker}`;
  item.innerHTML = `<strong>${message.speaker}</strong><div>${escapeHtml(message.original_text)}</div><div class="translation">${escapeHtml(message.translated_text)}</div><time>${message.timestamp}</time>`;
  $("messages").appendChild(item); $("messages").scrollTop = $("messages").scrollHeight;
}
function escapeHtml(value) { const div = document.createElement("div"); div.textContent = value; return div.innerHTML; }

async function sendText(event) {
  event.preventDefault(); clearError(); const text = $("textInput").value.trim(); if (!text) return;
  try {
    const result = await api(`/conversations/${state.conversationId}/messages`, { method: "POST", headers: headers(), body: JSON.stringify({ original_text: text, language: $("messageLanguage").value, input_type: "text" }) });
    appendMessage(result); $("textInput").value = ""; await refreshSummary();
  } catch (error) { showError(error.message); }
}

async function sendAudio(file) {
  clearError(); const data = new FormData(); data.append("audio", file); data.append("language", $("messageLanguage").value);
  try { const result = await api(`/conversations/${state.conversationId}/voice-messages`, { method: "POST", headers: headers(false), body: data }); appendMessage(result); await refreshSummary(); }
  catch (error) { showError(error.message); }
}

async function recordVoice() {
  clearError();
  if (state.recording) { state.mediaRecorder.stop(); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    state.chunks = []; state.mediaRecorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
    state.mediaRecorder.ondataavailable = (event) => { if (event.data.size) state.chunks.push(event.data); };
    state.mediaRecorder.onstop = () => { stream.getTracks().forEach((track) => track.stop()); sendAudio(new Blob(state.chunks, { type: "audio/webm" })); };
    state.mediaRecorder.start(); state.recording = true; $("recordButton").textContent = "■"; $("recordingStatus").textContent = "Recording… tap again to send";
  } catch (error) { showError("Microphone permission was denied or is unavailable."); }
}

async function refreshSummary() {
  if (!state.conversationId) return;
  try {
    const summary = await api(`/conversations/${state.conversationId}/summary`, { headers: headers(false) });
    renderSummary(summary); $("summaryStatus").textContent = summary.status; $("summaryStatus").className = `pill ${summary.status === "ready" ? "ready" : "conflict"}`;
  } catch (error) { showError(error.message); }
}
function renderSummary(summary) {
  $("summary").innerHTML = Object.entries(summary.details).map(([name, term]) => `<div class="detail"><div class="detail-top"><span class="detail-name">${label(name)}</span><span class="status ${term.status}">${term.status}</span></div><div class="detail-value">${term.value == null ? "Not mentioned" : escapeHtml(JSON.stringify(term.value))}</div>${term.explanation ? `<div class="detail-meta">${escapeHtml(term.explanation)}</div>` : ""}</div>`).join("");
}

$("startButton").addEventListener("click", startConversation); $("messageForm").addEventListener("submit", sendText); $("recordButton").addEventListener("click", recordVoice); $("uploadButton").addEventListener("click", () => $("audioInput").click()); $("refreshButton").addEventListener("click", refreshSummary); $("audioInput").addEventListener("change", (event) => { if (event.target.files[0]) sendAudio(event.target.files[0]); });
checkConnection();
