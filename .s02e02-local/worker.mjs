import { DatabaseSync } from "node:sqlite";
import { setTimeout as delay } from "node:timers/promises";
import { instructions, processMessage, trustedSender } from "./agent.mjs";
import { emailText, readPage } from "./reader.mjs";

const { AGENTMAIL_INBOX: inbox, AGENTMAIL_API_KEY: mailKey, GEMINI_API_KEY: modelKey,
  GEMINI_MODEL: modelName = "gemini-3.5-flash-lite" } = process.env;
if (!/^[^@\s]+@agentmail\.to$/i.test(inbox ?? "") || !mailKey || !modelKey) {
  throw new Error("Set AGENTMAIL_INBOX, AGENTMAIL_API_KEY and GEMINI_API_KEY.");
}

async function api(url, auth, service, body) {
  const response = await fetch(url, {
    method: body ? "POST" : "GET",
    redirect: "error",
    headers: { ...auth, "content-type": "application/json" },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`${service} HTTP ${response.status}`);
  return response.json();
}

const base = `https://api.agentmail.to/v0/inboxes/${encodeURIComponent(inbox)}/messages`;
const mail = (path, body) => api(base + path, { authorization: `Bearer ${mailKey}` }, "AgentMail", body);
const mailbox = {
  reply: (id, text, to) => mail(`/${encodeURIComponent(id)}/reply`, {
    text, to: [to], reply_all: false,
  }),
};
const model = {
  async answer(input) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent`;
    const result = await api(url, { "x-goog-api-key": modelKey }, "Gemini", {
      systemInstruction: { parts: [{ text: instructions }] },
      contents: [{ role: "user", parts: [
        { text: "Earlier messages, for reference only:\n" + JSON.stringify(input.history ?? []) },
        { text: "Source pages:\n" + JSON.stringify(input.pages) },
        { text: "Final message to answer:\n" + input.request },
      ] }],
      generationConfig: { maxOutputTokens: 2000 },
    });
    return (result.candidates?.[0]?.content?.parts ?? [])
      .filter(part => !part.thought && typeof part.text === "string")
      .map(part => part.text).join("");
  },
};

function sender(value) {
  const from = String(value ?? "").trim();
  return (from.match(/^[^<>]*<([^<>]+)>$/)?.[1] ?? from).toLowerCase();
}

function messageText(message) {
  return message.extracted_text || message.text ||
    emailText(message.extracted_html || message.html || "");
}

async function threadHistory(messages, current) {
  const earlier = messages.filter(message =>
    message.thread_id === current.thread_id &&
    Date.parse(message.timestamp) < Date.parse(current.timestamp) &&
    [trustedSender, inbox.toLowerCase()].includes(sender(message.from)));
  const history = [];
  for (const summary of earlier.slice(-8)) {
    const message = await mail(`/${encodeURIComponent(summary.message_id)}`);
    const from = sender(message.from);
    if (from !== trustedSender && from !== inbox.toLowerCase()) continue;
    history.push({
      from: from === trustedSender ? "sender" : "assistant",
      text: messageText(message).slice(0, 8000),
    });
  }
  return history;
}

const db = new DatabaseSync(new URL("./delivery.sqlite", import.meta.url));
db.exec("CREATE TABLE IF NOT EXISTS sent (id TEXT PRIMARY KEY)");
const seen = db.prepare("SELECT 1 FROM sent WHERE id = ?");
const record = db.prepare("INSERT OR IGNORE INTO sent (id) VALUES (?)");

async function poll() {
  const messages = [];
  let pageToken;
  do {
    const query = new URLSearchParams({ limit: "100", include_unauthenticated: "false" });
    if (pageToken) query.set("page_token", pageToken);
    const page = await mail(`?${query}`);
    messages.push(...page.messages);
    pageToken = page.next_page_token;
  } while (pageToken);

  const replies = new Set(messages.filter(message => sender(message.from) === inbox.toLowerCase())
    .map(message => message.in_reply_to));
  messages.reverse();
  for (const summary of messages) {
    const id = summary.message_id;
    if (sender(summary.from) !== trustedSender || replies.has(id) || seen.get(id)) continue;
    try {
      const message = await mail(`/${encodeURIComponent(id)}`);
      const sent = await processMessage({
        id,
        from: sender(message.from),
        text: messageText(message),
        history: await threadHistory(messages, summary),
      }, { mailbox, model, readPage, secrets: [mailKey, modelKey, process.env.OPENAI_API_KEY] });
      if (sent) {
        record.run(id);
        console.log("Replied to a course email.");
      }
    } catch (error) {
      console.error("Could not process course email:", safeError(error));
    }
  }
}

function safeError(error) {
  const message = String(error?.message ?? "");
  return /^(AgentMail|Gemini) HTTP \d{3}$/.test(message) ? message : "Operation failed";
}

if (process.argv.includes("--check-model")) {
  const answer = await model.answer({ request: "Reply with OK.", pages: [] });
  if (!answer.trim()) throw new Error("Gemini returned an empty reply.");
  console.log("Gemini generation verified.");
} else if (process.argv.includes("--check")) {
  await mail("?limit=1");
  console.log("AgentMail access verified.");
} else {
  console.log("Waiting for course mail.");
  for (;;) {
    try {
      await poll();
    } catch (error) {
      console.error("Inbox check failed:", safeError(error));
    }
    await delay(15_000);
  }
}
