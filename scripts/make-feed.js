/* Builds feed.xml from assets/js/posts.js.
   Run after adding a post:  node scripts/make-feed.js */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const SITE = "https://aawshrittz.github.io";

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, "assets/js/posts.js"), "utf8"), sandbox);
const posts = sandbox.window.POSTS || [];

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));

const items = posts.map(p => `    <item>
      <title>${esc(p.title)}</title>
      <link>${SITE}/#posts</link>
      <guid isPermaLink="false">${esc(p.id)}</guid>
      <pubDate>${new Date(p.date + "T00:00:00Z").toUTCString()}</pubDate>
      <description>${esc(p.excerpt || "")}</description>
    </item>`).join("\n");

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Aawshrit</title>
    <link>${SITE}/</link>
    <description>Notes, stories and small sparks, drawn in ink.</description>
    <language>en</language>
${items}
  </channel>
</rss>
`;

fs.writeFileSync(path.join(root, "feed.xml"), xml);
console.log(`Wrote feed.xml with ${posts.length} post(s).`);
