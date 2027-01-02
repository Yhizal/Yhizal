// ── CubeMX koruması ──
// STM32CubeMX kodu yeniden üretince yalnız KENDİ ürettiği USER CODE bloklarının içini korur: blok dışına yazılan silinir, değiştirilen
// üretilmiş satır .ioc'taki ayara döner. Edit ve Write yazmadan önce durdurulur ve doğru bloğa yönlendirilir. Bash/PowerShell'in ne
// yazacağı önceden bilinemez: komutta adı geçen C/C++ dosyaları sonradan karşılaştırılır, dışarı taşan değişiklik modele söylenir.
//
// Hangi dosya CubeMX üretimi? USER CODE bloğu var + üst klasörlerden birinde .ioc var + .mxproject varsa onun listesinde adı geçiyor.
// Ölçüm (ST'nin STM32CubeG0 ve STM32CubeL5 paketlerinden 103 proje): işaretli 859 dosyanın hepsi listede; 9284 bloğun hiçbirine yazmada
// yanlış alarm yok, blok dışına 82.246 eklemenin hepsi yakalandı.
// Sınırlar: komutta adı geçmeyen dosya (yolu betiğin içinde kalan) görülmez; dışarıdan silinen satırın aynısı bir blokta varsa taşıma sayılır.

const ISARET = /\/\*\s*USER CODE (BEGIN|END)\s+(.+?)\s*\*\//;
const C_DOSYA = /\.(?:c|cc|cpp|cxx|h|hh|hpp)$/i;
const UST_KLASOR = 8;   // .ioc en çok bu kadar üst klasörde aranır (ölçülen en derin: 4)
// Açık/kapalı durumu ve "engellendi" sayacı diff-disiplin.mjs ile ortaktır.
const ACIK = { plugin: "diff-disiplin", key: "enabled" }, ENGEL = { plugin: "diff-disiplin", key: "blocked" };
const DEPO = "cubemxKapali";   // korumanın kapatıldığı projeler: { [oturum klasörü]: true }

const lf = m => String(m ?? "").replace(/\r\n?/g, "\n");
const harf = m => m.replace(/\s+/g, "");

// ── Metin işleri (saf) ──

/** Dosyadaki USER CODE blokları: [{ ad, bas, son }], işaret satırlarının 1 tabanlı numaraları. Eşi olmayan işaret blok sayılmaz. */
export function cubeBloklari(metin) {
  const isaret = [], cikan = [];
  lf(metin).split("\n").forEach((s, i) => {
    const m = s.includes("USER CODE") ? ISARET.exec(s) : null;
    if (m) isaret.push({ no: i + 1, bas: m[1] === "BEGIN", ad: m[2] });
  });
  for (let i = 0; i < isaret.length; i++) {
    if (!isaret[i].bas) continue;
    const j = isaret.findIndex((x, k) => k > i && !x.bas && x.ad === isaret[i].ad);
    if (j < 0) continue;
    cikan.push({ ad: isaret[i].ad, bas: isaret[i].no, son: isaret[j].no });
    i = j;
  }
  return cikan;
}
/** Dolu satırlar: dis = blokların dışı (işaret satırları dahil: bozulursa CubeMX bloğu tanımaz), ic = blokların içi. */
function satirlar(metin) {
  const s = lf(metin).split("\n"), icinde = new Uint8Array(s.length + 2), dis = [], ic = [];
  for (const b of cubeBloklari(metin)) icinde.fill(1, b.bas + 1, b.son);
  s.forEach((x, i) => { const m = x.trim(); if (m) (icinde[i + 1] ? ic : dis).push({ no: i + 1, m, h: harf(m) }); });
  return { dis, ic };
}
/** a'da olup b'de olmayan satırlar; aynı satır kaç kez geçiyorsa o kadar eşlenir. */
function haric(a, b) {
  const say = new Map();
  for (const x of b) say.set(x.h, (say.get(x.h) ?? 0) + 1);
  return a.filter(x => { const n = say.get(x.h) ?? 0; if (n) say.set(x.h, n - 1); return !n; });
}
/** İki hal arasında blok DIŞINDA değişen satırlar; değişen yoksa null. Boşluk, girinti ve satır sonu farkı değişiklik sayılmaz; dışarıdan
 *  silinen satır yeni halde bir bloğun içindeyse bu taşımadır, o da sayılmaz. satir: değişikliğin eski dosyadaki yeri. */
export function disFark(eski, yeni) {
  const A = satirlar(eski).dis, { dis: B, ic } = satirlar(yeni);
  if (A.map(x => x.h).join("") === B.map(x => x.h).join("")) return null;
  let p = 0, s = 0;   // baştan ve sondan ortak satırlar
  while (p < A.length && p < B.length && A[p].h === B[p].h) p++;
  while (s < A.length - p && s < B.length - p && A[A.length - 1 - s].h === B[B.length - 1 - s].h) s++;
  const a = A.slice(p, A.length - s), b = B.slice(p, B.length - s);
  let eksi = haric(a, b), arti = haric(b, a);
  if (!eksi.length && !arti.length) { eksi = a; arti = b; }   // yalnız sıra değişmiş
  eksi = haric(eksi, ic);
  if (!eksi.length && !arti.length) return null;
  return { eklenen: arti.map(x => x.m), silinen: eksi.map(x => x.m), satir: eksi.length ? eksi[0].no : p ? A[p - 1].no + 1 : 1, blokEkliyor: arti.some(x => ISARET.exec(x.m)?.[1] === "BEGIN") };
}
/** simdi → yeni değişikliği yalnız bir bozulmayı geri mi alıyor? once: bozulmadan önceki hal. Ona göre yeni bir fark eklemiyorsa evet. */
export function geriAlma(once, simdi, yeni) {
  const f1 = once === undefined ? null : disFark(once, simdi), f2 = f1 && disFark(once, yeni);
  const h = l => l.map(m => ({ h: harf(m) }));
  return !!f1 && (!f2 || !(haric(h(f2.eklenen), h(f1.eklenen)).length || haric(h(f2.silinen), h(f1.silinen)).length));
}
/** Edit'in sonucu. Eşleşme yoksa ya da belirsizse null: düzenleme uygulanamaz, hatayı aracın kendisi söyler. */
export function duzenle(metin, { old_string, new_string, replace_all } = {}) {
  const m = lf(metin), e = lf(old_string), y = lf(new_string);
  const n = e ? m.split(e).length - 1 : 0;
  return n === 1 || (n > 1 && replace_all) ? m.split(e).join(y) : null;
}
/** Satırın içinde olduğu işlevin { satırı; dosya düzeyindeyse -1. CubeMX işlev gövdesini hep sütun 0'daki { ve } arasına yazar. */
function islev(s, no) {
  for (let i = no - 2; i >= 0; i--) { if (s[i][0] === "{") return i; if (s[i][0] === "}") return -1; }
  return -1;
}
/** Satırla aynı işlevdeki (ya da dosya düzeyindeki) bloklar. İşlevde yürütme sırası belirleyicidir: sonraki (bu satırdan sonra çalışır) ve
 *  onceki; dosya düzeyinde yakin. Hepsi en yakından uzağa. Header bloğu açıklama içindir, önerilmez. */
export function blokOner(metin, satir) {
  const s = lf(metin).split("\n"), yer = islev(s, satir), uzak = b => Math.max(b.bas - satir, satir - b.son, 0);
  const yakin = cubeBloklari(metin).filter(b => b.ad !== "Header" && islev(s, b.bas) === yer).sort((a, b) => uzak(a) - uzak(b));
  return { islevde: yer >= 0, yakin, sonraki: yakin.filter(b => b.bas >= satir), onceki: yakin.filter(b => b.bas < satir) };
}
/** .mxproject'e göre CubeMX'in ürettiği dosya adları (küçük harf). Bölüm yoksa ya da boşsa null. Çift çekirdek ve TrustZone
 *  projelerinde bölüm adı önek alır: [CortexM33NS:PreviousGenFiles]. */
export function uretilenler(metin) {
  const ad = new Set();
  let icinde = false;
  for (const s of lf(metin).split("\n")) {
    if (s[0] === "[") { icinde = /^\[(?:[^\]]*:)?PreviousGenFiles\]/.test(s); continue; }
    const m = icinde && /^(?:Header|Source)Files(?:#\d+)?=(.*)$/.exec(s);
    for (const p of m ? m[1].split(";") : []) { const a = p.trim().split(/[\\/]/).pop().toLowerCase(); if (a) ad.add(a); }
  }
  return ad.size ? ad : null;
}
/** Komutta adı geçen C/C++ dosyası adayları, tekrarsız. Tırnak içi hem bütün (boşluklu yol) hem parça parça (bash -c "…") okunur.
 *  Önce bölünür, sonra parçaya bakılır: tek kalıpla arama, komuta gömülü uzun base64'te karesel zamana çıkıyordu. */
export function cDosyalari(komut) {
  const k = String(komut ?? "");
  const tirnakli = [...k.matchAll(/"([^"\n]+)"|'([^'\n]+)'/g)].map(m => m[1] ?? m[2]).filter(x => C_DOSYA.test(x));
  const parca = k.split(/[\s"'`=<>|;&(),]+/).filter(x => C_DOSYA.test(x));
  return [...new Set([...tirnakli, ...parca])].slice(0, 12);
}

// ── Yollar ve dosyalar ──
const ustKlasor = p => p.replace(/[\\/]+[^\\/]*$/, "");
const mutlakMi = p => /^(?:[a-z]:)?[\\/]/i.test(p);
const birlestir = (kok, p) => (mutlakMi(p) ? p : `${kok}/${p}`);
/** Git Bash yolu (/c/Proje) Windows'ta C:/Proje'dir; ikisi de denenir. */
const acilim = p => (/^\/[a-z]\//i.test(p) ? [p, `${p[1].toUpperCase()}:${p.slice(2)}`] : [p]);
/** Aynı dosyanın farklı yazılışlarını (\ ve /, büyük/küçük harf, ./ ve ../) tek anahtara indirir (saf). */
export function yolAnahtari(p) {
  const y = [];
  for (const s of String(p ?? "").replace(/\\/g, "/").toLowerCase().split("/")) { if (s === "..") y.pop(); else if (s !== "." && (s || !y.length)) y.push(s); }
  return y.join("/");
}
// Motor kuralı: $ alan yardımcılar "function" bildirimi olmalı (import edilen dosyada ok işlevi kabul edilmez).
async function oku($, yol) { try { return await $.fs.read(yol); } catch { return null; } }

/** Dosyanın bağlı olduğu CubeMX projesi: { ioc, iocYol }; proje yoksa ya da dosyayı CubeMX üretmemişse null. */
async function projeBul($, dosya) {
  const ad = dosya.split(/[\\/]/).pop().toLowerCase();
  for (let i = 0, k = ustKlasor(dosya); i < UST_KLASOR && k && !/^[a-z]:$/i.test(k); i++, k = ustKlasor(k)) {
    let l = [];
    try { l = await $.fs.list(k); } catch {}
    const ioc = l.find(x => x.kind !== "dir" && /\.ioc$/i.test(x.name));
    if (!ioc) continue;
    const liste = l.some(x => x.name === ".mxproject") ? uretilenler(await oku($, `${k}/.mxproject`)) : null;
    return liste && !liste.has(ad) ? null : { ioc: ioc.name, iocYol: `${k}/${ioc.name}` };
  }
  return null;
}
/** Korunacak dosya mı? { yol, ad, eski, proje } ya da null. Önce dosyanın kendisine bakılır: işaretsiz dosyada klasör aranmaz. */
async function korunan($, yol, yeniMi) {
  const eski = !C_DOSYA.test(yol) || yeniMi(yol) ? null : await oku($, yol);
  if (!eski?.includes("USER CODE BEGIN") || !cubeBloklari(eski).length) return null;
  const proje = await projeBul($, yol);
  return proje && { yol, ad: yol.split(/[\\/]/).pop(), eski, proje };
}

// ── Aç/kapa: seçim oturumun başladığı klasöre bağlıdır (Claude "cd" yapınca değişmez) ve diskte saklanır ──
let baslangic = "";
export const cubeProje = klasor => { baslangic = String(klasor ?? ""); };
async function projeAnahtari($) { return yolAnahtari(baslangic || (await $.session.cwd())); }
async function acikMi($) {
  const { value: acik = true } = await $.state.get(ACIK);
  if (!acik) return false;
  try { return (await $.store.get(DEPO))?.[await projeAnahtari($)] !== true; } catch { return true; }
}
/** Korumayı bu projede açar/kapatır; yeni durumu döner (true: açık). */
async function cubeDegistir($) {
  const k = { ...((await $.store.get(DEPO)) ?? {}) }, proje = await projeAnahtari($), acik = k[proje] === true;
  if (acik) delete k[proje]; else k[proje] = true;
  await $.store.set(DEPO, k);
  return acik;
}

// ── Modele giden metinler: her biri bağlama girer, kısa tutulur ──
const kis = t => (t.length > 90 ? `${t.slice(0, 89)}…` : t);
const sirala = l => l.slice(0, 2).map(x => `"${kis(x)}"`).join(", ") + (l.length > 2 ? ` (+${l.length - 2} satır)` : "");
const blokYazi = b => `"${b.ad}" (satır ${b.bas}–${b.son})`;
/** Yeni kodun yazılacağı yer. */
function yerYazi({ islevde, yakin, sonraki, onceki }) {
  if (!yakin.length) return `${islevde ? "Bu işlevde" : "Bu dosyada kod için"} USER CODE bloğu yok: çağıran işlevdeki bir bloğa ya da kendi dosyana yaz`;
  if (!islevde) return `en yakın blok ${yakin.slice(0, 3).map(blokYazi).join(", ")}`;
  return [sonraki[0] && `sonraki blok ${blokYazi(sonraki[0])}`, onceki[0] && `önceki blok ${blokYazi(onceki[0])}`].filter(Boolean).join(", ");
}
/** f: disFark sonucu. sonradan: değişiklik çoktan yazıldı (komutla), durdurulmadı. */
function mesaj({ ad, eski, proje }, f, sonradan) {
  const o = blokOner(eski, f.satir), yer = yerYazi(o);
  const p = [`[diff-disiplin] CubeMX koruması: ${ad} dosyasını CubeMX üretiyor (${proje.ioc}); USER CODE bloklarının dışına yazılan, yeniden üretimde silinir.`];
  if (!f.silinen.length) p.push(`Blok dışına ${sonradan ? "yazılan" : "eklenen"} (satır ${f.satir}): ${sirala(f.eklenen)}.`, `${o.yakin.length ? "Bloğun içine yaz: " : ""}${yer}.`);
  else {
    p.push(f.eklenen.length ? `Değişen üretilmiş satır (${f.satir}): ${sirala(f.silinen)} → ${sirala(f.eklenen)}.` : `Silinen satır (${f.satir}): ${sirala(f.silinen)}.`,
      `CubeMX onu ${proje.ioc} ayarlarına göre yeniden yazar: kalıcı değişiklik CubeMX'te yapılır, kullanıcıya bildir (alt ajansan raporuna yaz).`);
    if (!f.eklenen.length) p.push(`Elle yazılmış satırsa önce bloğa ekle, sonra buradan sil: ${yer}.`);
    // Üretilen ayar ancak kendisinden sonra çalışan kodla ezilir; önceki bloğa yazılanı üretilen satır geri çevirir.
    else if (o.sonraki.length && o.islevde) p.push(`Kodla ezmek yeterliyse sonraki bloğa yaz: ${blokYazi(o.sonraki[0])}; ayarı uygulayan init çağrısı ondan önceyse orada yinele.`);
    else if (o.islevde) p.push("Kodla ezmek yeterliyse bu işlev çağrıldıktan sonraki bir bloğa yaz.");
  }
  if (f.blokEkliyor) p.push("Kendi USER CODE bloğunu ekleme ya da adını değiştirme: CubeMX yalnız kendi ürettiği blokları korur.");
  p.push(sonradan ? "Şimdi bu değişikliği geri al ve doğru yere yaz." : "(Kullanıcı bu projede korumayı istemiyorsa: /diffmod cubemx)");
  return p.join(" ");
}
const notEkle = (r, notlar) => (notlar.length ? { ...r, context: [...(r.context ?? []), ...notlar] } : r);
function bildir($, metin) { try { $.ui.toast(metin); } catch {} }

// ── Araç çağrıları ──
// Git ile geri alma ve dal değiştirme üretilmiş kodu bilerek değiştirir: uyarı üretmez.
const GIT = /\bgit\s+(?:-\S+\s+(?:[^\s-]\S*\s+)?)*(?:checkout|restore|reset|stash|switch|pull|merge|rebase|revert|cherry-pick)\b/;
const CD = /(?:^|[;&|\n]\s*)cd\s+(?:"([^"\n]+)"|'([^'\n]+)'|([^\s;&|]+))/;
const uyarilan = new Set();   // "Keep User Code" uyarısı verilen .ioc'lar
const bozulan = new Map();    // komutun blok dışını bozduğu dosyalar → bozulmadan önceki metin: geri almak serbesttir

/** Yazma bittikten sonra: korunan dosyaların blok dışı değiştiyse modele söylenir (geri alma modele bırakılır). */
async function sonradanBak($, dosyalar, r) {
  if (r.deny !== undefined) return r;
  const notlar = [];
  for (const d of dosyalar) {
    const yeni = await oku($, d.yol), f = yeni === null ? null : disFark(d.eski, yeni);
    const k = yolAnahtari(d.yol), once = bozulan.get(k);
    if (!f || geriAlma(once, d.eski, yeni)) continue;
    if (once === undefined || !disFark(once, d.eski)) bozulan.set(k, d.eski);
    notlar.push(mesaj(d, f, true));
    bildir($, `⚠ CubeMX: ${d.ad} dosyasında USER CODE dışı değişti`);
  }
  return notEkle(r, notlar);
}
async function keepKapali($, { ioc, iocYol }) {
  if (uyarilan.has(iocYol) || !/^ProjectManager\.KeepUserCode=false\s*$/m.test((await oku($, iocYol)) ?? "")) return [];
  uyarilan.add(iocYol);
  bildir($, `⚠ ${ioc}: "Keep User Code" kapalı; CubeMX blok içindeki kodu da siler`);
  return [`[diff-disiplin] DİKKAT: ${ioc} içinde "Keep User Code when re-generating" kapalı; CubeMX yeniden üretimde blok içindeki kodu da siler. Kullanıcıya bildir: CubeMX → Project Manager → Code Generator'da açsın.`];
}
/** Edit ve Write: sonuç önceden hesaplanır, blok dışı değişecekse hiç yazılmaz. sonHal(eski): dosyanın yeni hali ya da null. */
async function yazmadanBak($, e, next, sonHal, yeniMi) {
  const d = (await acikMi($)) ? await korunan($, birlestir(await $.session.cwd(), String(e.file_path ?? "")), yeniMi) : null;
  if (!d) return next(e);
  const yeni = sonHal(d.eski), f = yeni === null ? null : disFark(d.eski, yeni);
  if (f && !geriAlma(bozulan.get(yolAnahtari(d.yol)), d.eski, yeni)) {
    const { value: n = 0 } = await $.state.get(ENGEL);
    await $.state.set(ENGEL, n + 1);
    bildir($, `⛔ CubeMX koruması: ${d.ad} dosyasında USER CODE dışına yazma durduruldu`);
    return { deny: mesaj(d, f, false) };
  }
  const r = await next(e);
  if (r.deny !== undefined || r.isError) return r;
  return yeni === null ? sonradanBak($, [d], r) : notEkle(r, await keepKapali($, d.proje));
}
/** Bash ve PowerShell: komutta adı geçen dosyaların önceki hali saklanır, komuttan sonra karşılaştırılır. */
async function komuttanSonraBak($, e, next, yeniMi) {
  const adlar = GIT.test(e.command) ? [] : cDosyalari(e.command);
  if (!adlar.length || !(await acikMi($))) return next(e);
  const cwd = await $.session.cwd(), cd = CD.exec(e.command), klasor = cd && (cd[1] ?? cd[2] ?? cd[3]);
  const kokler = [...(klasor ? acilim(klasor).map(k => birlestir(cwd, k)) : []), cwd], dosyalar = new Map();
  for (const ad of adlar) {
    for (const yol of mutlakMi(ad) ? acilim(ad) : kokler.map(k => `${k}/${ad}`)) {
      const k = yolAnahtari(yol), d = dosyalar.get(k) ?? (await korunan($, yol, yeniMi));
      if (d) { dosyalar.set(k, d); break; }
    }
  }
  const r = await next(e);
  return dosyalar.size ? sonradanBak($, [...dosyalar.values()], r) : r;
}

/** "/diffmod cubemx" mi? */
export const cubeKomutuMu = args => /^\s*cubemx\s*$/i.test(args ?? "");

/** Kancaları kaydeder. yeniMi(yol): dosya bu oturumda sıfırdan mı oluşturuldu (o zaman CubeMX üretimi değildir). */
export function cubeKaydet(on, yeniMi) {
  on("tool.call", { tool: "Edit" }, ($, e, next) => yazmadanBak($, e, next, eski => duzenle(eski, e), yeniMi));
  on("tool.call", { tool: "Write" }, ($, e, next) => yazmadanBak($, e, next, () => String(e.content ?? ""), yeniMi));
  on("tool.call", { tool: ["Bash", "PowerShell"] }, ($, e, next) => komuttanSonraBak($, e, next, yeniMi));
  on("command.run", { command: "diffmod" }, async ($, e, next) => {
    if (!cubeKomutuMu(e.args)) return next(e);
    return { text: (await cubeDegistir($)) ? "CubeMX koruması bu projede AÇIK" : "CubeMX koruması bu projede KAPALI: USER CODE bloklarının dışına yazma artık durdurulmaz (yeniden aç: /diffmod cubemx)" };
  });
}
