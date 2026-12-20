import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { BlockList, isIP } from "node:net";

const blocked = new BlockList();
for (const [address, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24],
  ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16],
  ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24],
  ["224.0.0.0", 3],
]) blocked.addSubnet(address, bits);

export function plainText(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|template|svg)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(amp|quot|apos|nbsp|lt|gt|#39);/g, (_, key) => ({
      amp: "&", quot: '"', apos: "'", nbsp: " ", lt: "<", gt: ">", "#39": "'",
    })[key])
    .replace(/\s+/g, " ").trim();
}

function pageText(html) {
  const rowBreak = "\uE000";
  const cellBreak = "\uE001";
  return plainText(html
    .replace(/<\/t[dh]>\s*<t[dh]\b[^>]*>/gi, cellBreak)
    .replace(/<\/(?:tr|pre|p|h[1-6])>/gi, rowBreak)
    .replace(/(<pre\b[^>]*>)([\s\S]*?)(?=<\/pre>)/gi,
      (_, start, body) => start + body.replace(/\r?\n/g, rowBreak)))
    .split(rowBreak).map(row => row.trim().replaceAll(cellBreak, " | ")).filter(Boolean).join("\n");
}

export function emailText(html) {
  return plainText(html.replace(
    /<a\b[^>]*\bhref\s*=\s*(["'])(https:\/\/[^"'<>\s]+)\1[^>]*>/gi,
    "$& $2 ",
  ));
}

export async function readPage(address, redirects = 0, signal = AbortSignal.timeout(15_000)) {
  const url = new URL(address);
  if (url.protocol !== "https:" || url.port || url.username || url.password ||
      isIP(url.hostname) || !url.hostname.includes(".") || redirects > 3) {
    throw new Error("Unsupported page URL.");
  }
  const { address: ip } = await lookup(url.hostname, { family: 4 });
  if (blocked.check(ip) || signal.aborted) throw new Error("Page address rejected.");

  const response = await new Promise((resolve, reject) => {
    const req = request(url, {
      signal,
      agent: false,
      family: 4,
      lookup: (_name, _options, callback) => callback(null, ip, 4),
      headers: { accept: "text/html, text/plain, application/json" },
    }, resolve);
    req.on("error", reject);
    req.end();
  });

  if ([301, 302, 303, 307, 308].includes(response.statusCode) && response.headers.location) {
    response.destroy();
    return readPage(new URL(response.headers.location, url).href, redirects + 1, signal);
  }
  const type = response.headers["content-type"] ?? "";
  if (response.statusCode !== 200 || !/^(text\/(html|plain)|application\/(xhtml\+xml|json))\b/i.test(type)) {
    response.destroy();
    throw new Error("Unsupported page response.");
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of response) {
    bytes += chunk.length;
    if (bytes > 1_000_000) throw new Error("Page exceeded the size limit.");
    chunks.push(chunk);
  }
  const body = Buffer.concat(chunks).toString("utf8");
  return (/html/i.test(type) ? pageText(body) : body).slice(0, 40_000);
}
