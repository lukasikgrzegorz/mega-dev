export const courseSender = "away@mail.mega.dev";

export function address(value) {
  const text = String(value ?? "").trim();
  return (text.match(/<([^<>]+)>$/)?.[1] ?? text).toLowerCase();
}

export function agentMail(inbox, key) {
  if (!/^[^@\s]+@agentmail\.to$/i.test(inbox ?? "") || !key) {
    throw new Error("Missing AgentMail inbox or API key.");
  }
  const base = `https://api.agentmail.to/v0/inboxes/${encodeURIComponent(inbox)}/messages`;

  async function request(path, body) {
    const response = await fetch(base + path, {
      method: body ? "POST" : "GET",
      redirect: "error",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`AgentMail HTTP ${response.status}`);
    return response.json();
  }

  return {
    async recent(since) {
      const after = new Date(since).toISOString();
      const messages = [];
      let pageToken;
      do {
        const query = new URLSearchParams({
          limit: "100", include_unauthenticated: "false", after,
        });
        if (pageToken) query.set("page_token", pageToken);
        const page = await request(`?${query}`);
        messages.push(...page.messages);
        pageToken = page.next_page_token;
      } while (pageToken);
      return messages.filter((message) => Date.parse(message.timestamp) >= since);
    },
    get(id) {
      return request(`/${encodeURIComponent(id)}`);
    },
    reply(id, text) {
      return request(`/${encodeURIComponent(id)}/reply`, {
        text, to: [courseSender], reply_all: false,
      });
    },
  };
}
