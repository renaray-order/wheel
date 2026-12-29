// 抽籤分帳：離線功能。有網路就拿最新版並順便存一份；沒網路或太慢（4 秒）就用存好的那一份
const CACHE = "party-helper-v1";
const CORE = ["./", "icons/pine.png", "icons/pine.webmanifest"];
self.addEventListener("install", e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, {cache: "reload"})))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("party-helper-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;      // 收據辨識等外部連線照原本的方式走
  const home = new URL("./", self.registration.scope), page = r.mode === "navigate" && (u.pathname === home.pathname || u.pathname === home.pathname + "index.html");   // 隱私說明等其他頁面各存各的，不可以蓋掉主頁
  const key = page ? home.href : u.origin + u.pathname;
  const saved = () => caches.open(CACHE).then(c => c.match(key));
  const net = fetch(r.url, {cache: "no-cache"}).then(async res => {
    if (res.ok) { const copy = res.clone(); await (await caches.open(CACHE)).put(key, copy); }
    return res;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const quick = await Promise.race([net.catch(() => null), new Promise(ok => setTimeout(ok, 4000, null))]);
    if (quick && quick.ok) return quick;
    return (await saved()) || quick || net;
  })());
});