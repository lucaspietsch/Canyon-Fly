const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const root = path.resolve(__dirname, ".."),
  hash = (b) =>
    crypto.createHash("sha256").update(b).digest("hex").slice(0, 16),
  read = (p) => fs.readFileSync(path.join(root, p));
const manifest = JSON.parse(read("manifest.webmanifest"));
for (const icon of manifest.icons) {
  const p = icon.src.split("?")[0];
  icon.src = p + "?v=" + hash(read(p));
}
fs.writeFileSync(
  path.join(root, "manifest.webmanifest"),
  JSON.stringify(manifest, null, 2) + "\n",
);
let html = read("index.html").toString();
for (const asset of [
  "manifest.webmanifest",
  "favicon.ico",
  ...["16", "32", "120", "152", "167", "180"].map(
    (n) => "icones/icone-" + n + ".png",
  ),
]) {
  const re = new RegExp(
    'href="' + asset.replaceAll(".", "\\.") + '(?:\\?[^\"]*)?"',
    "g",
  );
  html = html.replace(re, 'href="' + asset + "?v=" + hash(read(asset)) + '"');
}
fs.writeFileSync(path.join(root, "index.html"), html);
const core = [
  "./",
  "offline.html",
  "manifest.webmanifest",
  "icones/icone-192.png",
  "icones/abertura-canyon.webp",
  ...Array.from(html.matchAll(/(?:href|src)="([^\"]+)"/g), (m) => m[1]).filter(
    (u) =>
      /^(?:jogo\/(?:abertura\.(?:js|css)|pwa\.js)|icones\/icone-|favicon\.ico|manifest\.webmanifest)/.test(
        u,
      ) && !u.includes("master"),
  ),
];
const H = crypto.createHash("sha256");
H.update(html);
H.update(read("jogo/sw-base.js"));
const walk = (dir) => {
  for (const e of fs
    .readdirSync(path.join(root, dir), { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))) {
    const p = dir + "/" + e.name;
    if (e.isDirectory()) walk(p);
    else {
      H.update(p);
      H.update(read(p));
    }
  }
};
for (const d of ["jogo", "icones", "data", "audio", "t3d/dist"]) walk(d);
H.update(read("manifest.webmanifest"));
H.update(read("offline.html"));
H.update(read("favicon.ico"));
const version = H.digest("hex").slice(0, 16);
const sw = read("jogo/sw-base.js")
  .toString()
  .replace("__CANYON_BUILD__", JSON.stringify(version))
  .replace("__CANYON_CORE__", JSON.stringify([...new Set(core)]));
fs.writeFileSync(path.join(root, "sw.js"), sw);
console.log(
  JSON.stringify({
    pwa: version,
    precache: [...new Set(core)].length,
    icons: manifest.icons.length,
  }),
);
