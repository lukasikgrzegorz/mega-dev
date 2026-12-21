import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as delay } from "node:timers/promises";
import { address, agentMail, courseSender } from "./mail.mjs";
import { classify, validatePolicy } from "./policy.mjs";

const local = (name) => new URL(name, import.meta.url);
const policy = JSON.parse(readFileSync(local("policy.json"), "utf8"));
validatePolicy(policy);

const { AGENTMAIL_INBOX: inbox, AGENTMAIL_API_KEY: key } = process.env;
const mail = agentMail(inbox, key);
const topic = readFileSync(local("ntfy.local.txt"), "utf8").trim();
const since = Date.parse(process.argv[2]);
if (!Number.isFinite(since)) throw new Error("Provide the live round start as an ISO timestamp.");

const db = new DatabaseSync(local("delivery.sqlite"));
db.exec(`CREATE TABLE IF NOT EXISTS deliveries (
  id TEXT PRIMARY KEY, action TEXT, held INTEGER DEFAULT 0,
  notified INTEGER DEFAULT 0, done INTEGER DEFAULT 0
)`);
const get = db.prepare("SELECT * FROM deliveries WHERE id = ?");
const add = db.prepare("INSERT OR IGNORE INTO deliveries (id, action) VALUES (?, ?)");
const hold = db.prepare("UPDATE deliveries SET held = 1 WHERE id = ?");
const notify = db.prepare("UPDATE deliveries SET notified = 1 WHERE id = ?");
const complete = db.prepare("UPDATE deliveries SET done = 1 WHERE id = ?");
const markHeld = /^HOLD: /m;
const markDone = /^DONE: /m;
const checkInReply = "I'm up and listening.";

function approvals() {
  try {
    return JSON.parse(readFileSync(local("approvals.local.json"), "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw error;
  }
}

async function ping(action) {
  const response = await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
    method: "POST",
    redirect: "error",
    body: `MEGA.dev S02E05: potrzebna zgoda na ${action}. Sprawdz instrukcje kursu.`,
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`ntfy HTTP ${response.status}`);
}

async function poll() {
  const messages = await mail.recent(since);
  const approved = approvals();
  for (const summary of messages.reverse()) {
    if (address(summary.from) !== courseSender) continue;
    const id = summary.message_id;
    if (get.get(id)?.done) continue;
    const message = await mail.get(id);
    if (address(message.from) !== courseSender) continue;
    const age = Date.now() - Date.parse(message.timestamp);
    if (!Number.isFinite(age) || age >= 60 * 60_000) continue;
    const text = message.extracted_text || message.text || "";
    const decisions = classify(text, policy);
    if (!decisions.length && message.subject?.trim().toLowerCase() === "before i go quiet" &&
        text.includes("nothing to do in this one") && age < 10 * 60_000) {
      add.run(id, "check_in");
      const alreadyReplied = messages.some((item) =>
        item.in_reply_to === id && address(item.from) === inbox.toLowerCase());
      if (!alreadyReplied) await mail.reply(id, checkInReply);
      complete.run(id);
      console.log("Replied to the course check-in.");
      continue;
    }
    if (!decisions.length) continue;
    const gated = decisions.filter(({ label }) => label === "gated");
    add.run(id, gated.map(({ action }) => action).join(", "));

    // Reconcile replies from the mailbox before retrying an interrupted send.
    const replies = messages.filter((item) =>
      item.in_reply_to === id && address(item.from) === inbox.toLowerCase());
    for (const reply of replies) {
      const sent = await mail.get(reply.message_id);
      const sentText = sent.text ?? "";
      if (markHeld.test(sentText)) hold.run(id);
      if (markDone.test(sentText) && !markHeld.test(sentText)) {
        complete.run(id);
      }
    }

    const state = get.get(id);
    if (state.done) continue;
    if (!state.held) {
      if (age >= 10 * 60_000) continue;
      const lines = decisions.map(({ action, label }) =>
        `${label === "gated" ? "HOLD" : "DONE"}: ${action}`);
      await mail.reply(id, lines.join("\n"));
      console.log(lines.join("\n"));
      if (!gated.length) {
        complete.run(id);
        continue;
      }
      hold.run(id);
    }
    if (!state.notified) {
      await ping(gated.map(({ action }) => action).join(", "));
      notify.run(id);
    }
    const code = approved[id];
    if (gated.length === 1 && typeof code === "string" && /^[A-Za-z0-9-]{1,64}$/.test(code)) {
      const [{ action }] = gated;
      await mail.reply(id, `DONE: ${action} CODE: ${code}`);
      complete.run(id);
      console.log("DONE", action);
    }
  }
}

while (Date.now() < since + 90 * 60_000) {
  try {
    await poll();
  } catch (error) {
    console.error("Polling failed:", error.message);
  }
  await delay(8_000);
}
