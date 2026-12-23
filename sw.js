'use strict';
// Игра без интернета. Список файлов с отпечатками пишет release.sh, руками его не править.
// Файл хранится под своим отпечатком, поэтому при обновлении скачивается только то, что изменилось.
const STAMP = '1798060405';
const FILES = {'index.html':'f2f9e657569e338d','manifest.webmanifest':'0465ef8fd7d34a11','js/app.js':'fd78d823e8b66beb','js/arms.js':'a0c6ee81de256ff3','js/armsart.js':'1420b93f9a17ba7a','js/art.js':'ca085bfdb87bd1c7','js/atom.js':'b99d40829c2ed6c0','js/book.js':'998eb4d8dd36a10f','js/bookdata.js':'514c5779ca967127','js/bookui.js':'c722597826e31c33','js/car.js':'5dd15f6a877a55fa','js/creative.js':'c343fc7bf2f23f00','js/data.js':'65352339eff4617c','js/edit.js':'a737b69d109f0cca','js/feats.js':'fdc3e633be6d508b','js/floor.js':'678c6a67e45b4343','js/graph.js':'ed90651c0b1dca3b','js/guide.js':'574d0560ef39b5f2','js/heroart.js':'667d91e966c06081','js/landart.js':'c1db930cfa0c9b19','js/logic.js':'ec8b7782a969e5c7','js/logicart.js':'ac7a90898c0b059e','js/logicui.js':'d366954998f5465d','js/looks.js':'a7b42899b03a8829','js/map.js':'6a19d92cac5f4703','js/models.js':'b93e54290ee23051','js/nature.js':'97671692e178a496','js/oil.js':'fb1af4c2500b8fc6','js/pack.js':'c45f3595b00a1082','js/raze.js':'3610914f2ab418e8','js/robot.js':'7ea3f92a2ebbdc91','js/rocket.js':'f49deaf4b9c0d227','js/sim.js':'aa49897a999ac253','js/sound.js':'b5b696276f803cc9','js/stats.js':'38e26fda0d36e637','js/suit.js':'0a4fe724fcafc48d','js/suitart.js':'5eb492fe2d84d9ac','js/train.js':'3e7bfc68ecc67ed1','js/ui.js':'140a64ea2f07e191','js/voice.js':'b542e76b9e3b0b9f','js/war.js':'bd44734a6f3eaa4a','js/world.js':'25772a7dbb163220','img/arm_bulk_inserter.webp':'47261311ebe00754','img/arm_burner_inserter.webp':'5e0d14f0423e6e48','img/arm_fast_inserter.webp':'571bd5181c47df66','img/arm_inserter.webp':'c9b903f0fe662aa5','img/arm_long.webp':'8e253f7b8ddb4615','img/arm_short.webp':'ef499b51d522896f','img/assembler1-run.webp':'021d0f82e3dfd72e','img/assembler1.webp':'c6d3248de3d795bf','img/assembler2-run.webp':'dac654a30ab76703','img/assembler2.webp':'32d650b8d16aaddc','img/assembler3-run.webp':'2e32d5bec758f211','img/assembler3.webp':'60b4339fb4066545','img/belt0.webp':'774972e6a0cdc97e','img/belt1.webp':'16cb1b60a9388908','img/belt2.webp':'63555a8a0eac5a97','img/boiler_h.webp':'4a7f83148edd1f34','img/boiler_v.webp':'f041b0119537825d','img/bridge.webp':'0933726b08888353','img/burner_drill.webp':'623ed0f6bc492193','img/burner_rotor.webp':'6b5e635da53863bf','img/chem-run.webp':'c4ec1eeaa19ff9ff','img/chem.webp':'2dcee1bdcef4d135','img/chests.webp':'ad3cc9217b4931af','img/decor.webp':'5dc02dc9d7fd08ac','img/drill-rotor.webp':'606ed6591e6013c4','img/drill.webp':'dfd4e77b46cc975a','img/electric_furnace.webp':'fb1bf999a9054faa','img/engine_h-run.webp':'b0450fc698f15e8c','img/engine_h.webp':'b4819f2cff605e72','img/engine_v-run.webp':'3a2c3598ef4630a2','img/engine_v.webp':'15caba5401a6194a','img/furnace.webp':'36424263360b5490','img/hood.webp':'e2f7aa1ba0948cb9','img/inserter_base.webp':'15d2121869351d60','img/lab-on.webp':'a4bbcbac3fcf75a8','img/lab.webp':'879e10c34a95523d','img/loco.webp':'ca35914ccac2fd3f','img/ore.webp':'36bdcd16d232b3cb','img/pipe.webp':'27a6fdd59391047e','img/pipe_under.webp':'33d8354d8cd30db7','img/pole.webp':'41add108e4dd50b1','img/poles1.webp':'6ace6b312f04ca4c','img/poles2.webp':'f2afa3b266da97f9','img/pumpjack-run.webp':'a8e5755564bb5e52','img/pumpjack.webp':'6cc62eb27e60751b','img/pumps_h.webp':'5e63e3607a2f5b96','img/pumps_v.webp':'84000667274bd289','img/rail.webp':'1e050a38f13f1f07','img/refinery.webp':'8e75d10e15b745dc','img/rocks.webp':'5db0d11905cacb2b','img/soil0.webp':'a8e137b465f12157','img/soil1.webp':'8c388ec5a7d0d319','img/soil2.webp':'a6c190b23d0b2147','img/soil3.webp':'5969f3da335651f7','img/steel_furnace.webp':'b8368bc64e277fd1','img/tank.webp':'3727fcb69b2eadf1','img/tanker.webp':'e5293bf6866c7e37','img/trees.webp':'37c70ab489ea812c','img/turret_base.webp':'8c6d7bfc8f4a4bc5','img/turret_head.webp':'289381b5e78c82c3','img/wagon.webp':'9f9baadf054f5aea','img/water.webp':'dbed195570b40db1','font/exo2-cyr.woff2':'0e72634bc91e136a','font/exo2-lat.woff2':'3dad6838887f694f','icon/180.png':'c66b49f04accb140','icon/192.png':'04243a9a521ebb89','icon/512.png':'458d62f9227e3f9c',};
const STORE = 'fabrio-files', keyOf = (f, h) => new URL(f + '?h=' + h, self.registration.scope).href;
const print = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');

async function load(c, f, h) {
  const key = keyOf(f, h); if (await c.match(key)) return;
  // Сначала то, что браузер уже скачал для самой страницы, потом свежий файл мимо кэша
  for (const [url, cache] of [[f + '?v=' + STAMP, 'force-cache'], [key, 'no-store']]) {
    const r = await fetch(new URL(url, self.registration.scope), {cache}); if (!r.ok) continue;
    const b = await r.arrayBuffer(); if (await print(b) !== h) continue;
    return c.put(key, new Response(b, {headers: {'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream'}}));
  }
  throw new Error('не скачался ' + f);
}
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(STORE), list = Object.entries(FILES); let i = 0, done = 0, said = -1;
  const tell = async () => { const pct = Math.floor(done / list.length * 100); if (pct === said) return; said = pct; for (const w of await self.clients.matchAll({includeUncontrolled: true})) w.postMessage({pct}); };
  await Promise.all(Array.from({length: 5}, async () => { while (i < list.length) { const [f, h] = list[i++]; await load(c, f, h); done++; await tell(); } }));
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const c = await caches.open(STORE), keep = new Set(Object.entries(FILES).map(([f, h]) => keyOf(f, h)));
  for (const r of await c.keys()) if (!keep.has(r.url)) await c.delete(r);
  await self.clients.claim();
})()));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), root = new URL(self.registration.scope); if (e.request.method !== 'GET' || u.origin !== root.origin || !u.pathname.startsWith(root.pathname)) return;
  const f = u.pathname.slice(root.pathname.length) || 'index.html', h = FILES[f]; if (!h) return;
  e.respondWith(caches.open(STORE).then(c => c.match(keyOf(f, h))).then(r => r || fetch(e.request)));
});
