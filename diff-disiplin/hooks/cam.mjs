// Kota bandı: Claude Code uygulamasında (masaüstü, web, VS Code, mobil) yan yana üç göz (5 saat, haftalık, önbellek);
// her gözde küçük etiket, iri değer ve altında ince çubuk. Altında iş tahmini ve diff-only satırı.
// Saf fonksiyonlar; yalnız SVG metni üretir. Zemin şeffaf. Renkler açık ve koyu temada okunur: taban tonlar iki
// zeminde de seçilir, `prefers-color-scheme` tutarsa temaya göre keskinleşir.
// Resim olarak çizilir (isInteractive yok): her yeni metin resmi değiştirir, o yüzden kaynak yalnız görünen
// değer değişince değişsin diye değerler kaba adımlara yuvarlanır.
// kota-cubugu ve diff-disiplin aynı dosyanın birer kopyasını taşır (eklentiler birbirini içe aktaramaz).

export const W = 600;
const FONT = "'Segoe UI Variable Text','Segoe UI',system-ui,sans-serif";
const GOZ = { w: 184, ara: 24, h: 44 }; // üç göz: 3×184 + 2×24 = 600

// Çubuk ve yazı rengi: taban (iki zeminde de seçilir), açık ve koyu tema karşılıkları.
export const TON = { yesil: "#22A559", sari: "#DB8B0B", kirmizi: "#E5484D", mor: "#8B5CF6", mavi: "#0EA5C4", gri: "#8A8A93" };
const TON_ACIK = { yesil: "#15803D", sari: "#B45309", kirmizi: "#DC2626", mor: "#7C3AED", mavi: "#0E7490", gri: "#71717A" };
const TON_KOYU = { yesil: "#4ADE80", sari: "#FBBF24", kirmizi: "#F87171", mor: "#A78BFA", mavi: "#38BDF8", gri: "#A1A1AA" };
const tonlar = t => Object.entries(t).map(([ad, c]) => `.tx-${ad},.fl-${ad}{fill:${c}}`).join("");

// Tema sınıfları: lbl etiket, mut soluk yazı, trk çubuk yolu, im zaman imleci, tx-* tonlu yazı, fl-* tonlu dolgu.
const STIL = `<style>
  .lbl{fill:#85858F;letter-spacing:.5px}.mut{fill:#8E8E98}.trk{fill:#8A8A93;fill-opacity:.24}.im{fill:#8A8A93}
  ${tonlar(TON)}
  @media (prefers-color-scheme: light){.lbl{fill:#6B6B76}.mut{fill:#8A8A94}.trk{fill:#000;fill-opacity:.09}.im{fill:#3F3F46}${tonlar(TON_ACIK)}}
  @media (prefers-color-scheme: dark){.lbl{fill:#A6A6B0}.mut{fill:#8F8F9A}.trk{fill:#FFF;fill-opacity:.13}.im{fill:#E4E4E7}${tonlar(TON_KOYU)}}
</style>`;

const r1 = n => Math.round(n * 2) / 2;
export const kacis = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Kart: şeffaf zemin; uygulamanın kendi bant rengi görünür.
function kart(h, icerik) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" font-family="${FONT}" font-size="12">${STIL}${icerik}</svg>`;
}
const BUYUK = s => String(s ?? "").toLocaleUpperCase("tr");
// Bir göz: üstte küçük etiket ve sağda kısa not, ortada iri değer ile yanında durum yazısı, altta ince çubuk.
// o: { etiket, ust?, deger, degerSinif, yan?: { yazi, sinif }, cubuk, ipucu? }
function goz(i, o) {
  const x = i * (GOZ.w + GOZ.ara);
  const dw = Math.round(String(o.deger ?? "").length * 9.6) + 7;
  return `<g>${o.ipucu ? `<title>${kacis(o.ipucu)}</title>` : ""}
    <text x="${x}" y="10" font-size="10" font-weight="600" class="lbl">${kacis(BUYUK(o.etiket))}</text>
    ${o.ust ? `<text x="${x + GOZ.w}" y="10" font-size="10.5" text-anchor="end" class="mut">${kacis(o.ust)}</text>` : ""}
    <text x="${x}" y="31" font-size="17" font-weight="600" class="${o.degerSinif}">${kacis(o.deger)}</text>
    ${o.yan?.yazi ? `<text x="${x + dw}" y="31" font-size="11.5" class="${o.yan.sinif ?? "mut"}">${kacis(o.yan.yazi)}</text>` : ""}
    ${kapsul({ x, y: 38, w: GOZ.w, h: 4, ...o.cubuk })}</g>`;
}

// İnce düz çubuk: yol, dolgu; isteğe bağlı tahmin gölgesi (aynı tonun açığı) ve zaman imleci (ince çizgi).
// o: { x, y, w, h, oran 0..1, ton, hayalet? 0..1 (tahmin ucu), hayaletTon?, imlec? 0..1 }
export function kapsul(o) {
  const { x, y, w, h, ton } = o;
  const R = h / 2;
  const fw = o.oran > 0 ? Math.max(h, r1(Math.min(1, o.oran) * w)) : 0;
  const hw = o.hayalet != null ? r1(Math.min(1, o.hayalet) * w) : 0;
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${R}" class="trk"/>`;
  if (hw > fw + 2) s += `<rect x="${x}" y="${y}" width="${hw}" height="${h}" rx="${R}" class="fl-${o.hayaletTon ?? ton}" opacity=".3"/>`;
  if (fw > 0) s += `<rect x="${x}" y="${y}" width="${fw}" height="${h}" rx="${R}" class="fl-${ton}"/>`;
  if (o.imlec != null) {
    const cx = r1(x + Math.min(1, Math.max(0, o.imlec)) * w);
    s += `<rect x="${cx - .75}" y="${y - 2.5}" width="1.5" height="${h + 5}" rx=".75" class="im"/>`;
  }
  return s;
}

// ── Kota kartı ──
// satirlar: [{ kind, cip, etiket, yuzde, ton, imlec, hayalet, hayaletTon, sifirlanma, durum:{yazi,ton}, ipucu, nabiz }]
// onbellek: null | { sicak, ton, ttl, oran, saniye, kalan, ozet } | { sicak:false, yazi, ozet }
export function kotaKarti(satirlar, onbellek = null) {
  let govde = satirlar.map((r, i) => goz(i, {
    etiket: r.etiket, ipucu: r.ipucu, ust: `↻ ${r.sifirlanma}`,
    deger: `${Math.round(r.yuzde)}%`, degerSinif: `tx-${r.ton}`,
    yan: r.durum && { yazi: r.durum.yazi, sinif: `tx-${r.durum.ton}` },
    cubuk: { oran: r.yuzde / 100, ton: r.ton, hayalet: r.hayalet, hayaletTon: r.hayaletTon, imlec: r.imlec },
  })).join("");
  if (onbellek) {
    const o = onbellek;
    govde += goz(satirlar.length, o.sicak
      ? { etiket: "Önbellek", ipucu: o.ozet, ust: String(o.kisa ?? "").split(" · ")[0], deger: o.kalan.replace(/ kaldı$/, ""), degerSinif: `tx-${o.ton}`,
          yan: { yazi: "kaldı" }, cubuk: { oran: o.oran, ton: o.ton } }
      : { etiket: "Önbellek", ipucu: o.ozet, deger: "soğuk", degerSinif: "tx-kirmizi",
          yan: { yazi: o.kisa ?? o.yazi }, cubuk: { oran: 0, ton: "kirmizi" } });
  }
  return kart(GOZ.h, govde);
}

// ── İş kartı (diff-disiplin): üstte tahmin çubuğu (iş sürerken), altta diff-only durumu ──
// is: null | { oran, ton, yuzde, kalan, kalanTon, detay }
// durum: { acik, prompt, edit, engel }
export function isKarti(is, durum) {
  let govde = "", y0 = 8; // üstteki kota bandından ayıran boşluk
  if (is) {
    govde += `<g>${is.ipucu ? `<title>${kacis(is.ipucu)}</title>` : ""}
      <text x="0" y="${y0 + 10}" font-size="10" font-weight="600" class="lbl">TAHMİN</text>
      <text x="56" y="${y0 + 10}" font-size="10.5" class="mut">${kacis(is.detay)}</text>
      <text x="${W}" y="${y0 + 10}" font-size="11.5" text-anchor="end" class="tx-${is.kalanTon}">${kacis(is.kalan)}</text>
      ${kapsul({ x: 0, y: y0 + 18, w: W - 44, h: 4, oran: is.oran, ton: is.ton })}
      <text x="${W}" y="${y0 + 24}" font-size="12" font-weight="600" text-anchor="end" class="tx-${is.ton}">${is.yuzde}%</text></g>`;
    y0 += 34;
  }
  // diff-only satırı: durum hapı, sayaçlar, sağda komut.
  const ton = durum.acik ? "yesil" : "gri", ad = durum.acik ? "diff-only" : "diff kapalı", hw = durum.acik ? 62 : 70;
  const parca = durum.sistemde ? `kural sistemde · ${durum.prompt} düzeltme isteği · ${durum.edit} edit` : `${durum.prompt} prompt'a eklendi · ${durum.edit} edit`;
  govde += `<g><rect x="0" y="${y0}" width="${hw}" height="18" rx="9" class="fl-${ton}" opacity=".16"/>
    <text x="${hw / 2}" y="${y0 + 13}" font-size="10.5" font-weight="600" text-anchor="middle" class="tx-${ton}">${ad}</text>
    <text x="${hw + 10}" y="${y0 + 13}" font-size="11.5" class="mut">${kacis(parca)}${durum.engel ? `<tspan class="tx-sari"> · ${durum.engel} Write engellendi</tspan>` : ""}</text>
    <text x="${W}" y="${y0 + 13}" text-anchor="end" font-size="11" class="mut" font-family="ui-monospace,Consolas,monospace">/diffmod</text></g>`;
  return kart(y0 + 20, govde);
}
