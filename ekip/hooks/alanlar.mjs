// İş alanları: Blender/3B, video ve AR-GE. Kod, platform/arayüz ve firmware ekip'te zaten vardı; bu dosya eksik üçünü ekler.
// Hepsi saf işlev ve tablo ($ yok): yeni alan = ALANLAR'a bir kayıt. ekip.mjs beş yere bağlar: plan istemi, üye talimatı,
// bağlayıcı araçları, tur değerlendirmesi, son kontrol.
// Yönergelerdeki komutlar Blender 4.0.2 ve ffmpeg 6.1 ile denendi (2 Ocak 2027).

const UYDURMA = "Görüntüye istekte olmayan teknik değer (kV, A, kN), marka ya da logo yazma.";
const BAKILDI = `Raporda her görüntü/video için: "BAKILDI: <tam yol> — <gördüğün kusur ve düzelttiğin>"; dosya baktığın PNG'dir, silme: danışman da açıp bakacak.`;

export const ALANLAR = {
  blender: {
    gorsel: true,
    araclar: ["Read", "Glob", "Grep", "Edit", "Write", "Bash"],
    metin: /blender|\.blend\b|\bbpy\b/i,
    not: `BLENDER ÇALIŞMA BİÇİMİ
1. Programı bul: \`blender --version\`; Windows'ta PATH'te yoksa "C:/Program Files/Blender Foundation/*/blender.exe". Yoksa kur ve KURULDU yaz: Windows'ta winget install -e --id BlenderFoundation.Blender (PATH bu oturumda yenilenmez, tam yolla çağır); Linux/bulutta \`pip install bpy\` (Python 3.13; \`python betik.py\`; apt'taki gürültü gidericisiz). Kuramazsan "ARAÇ GEREKİR: Blender" yaz ve bitir. Blender 5'te \`action.fcurves\` (→ layers, strips, channelbags) ve \`use_auto_smooth\` (→ set_sharp_from_angle) yok; API hatasında tahmin etme, dir() ile bak.
2. Sahneyi projede duran TEK betikten kur (\`blender -b -P betik.py\`): boş sahneden başlar, hep aynı sonucu verir. Ölçüler en üstte adlı sabit, birim metre; adlar anlamlı. Profesyonel görünüm: küçük pah, doğru pürüzlülük, üç noktalı yumuşak ışık, 50-85 mm kamera. ${UYDURMA} .blend dosyasını da kaydet.
3. BAK–DÜZELT (en çok 3 tur): az örnekle ≤960 px kare al, Read ile AÇ ve eleştir: doğru nesne mi, oran, ışık, malzeme, kadraj, iç içe geçme, zemine oturma, yazıda ğ/ş/İ. Animasyonda baş–orta–son kareyi tek görselde yan yana koy: dönme, hareket ve akış yönü mantıklı mı.
4. RENDER'I BİTİR: önce son kalitede bir karenin süresini ölç; toplam = kare × süre. Uzunsa ucuzlat (EEVEE ya da az örnek + gürültü giderme, 1920×1080, 24-30 kare/sn; ekran kartı: komut sonuna \`-- --cycles-device OPTIX\`). PNG kareleri projede render/ altına, ≤6 dk'lık parçalarla al (\`blender -b sahne.blend -s 1 -e 60 -a\`, Bash timeout 600000), sonra ffmpeg ile birleştir. Makinede başka render ya da Docker işi çalışıyorsa, boş bellek 4 GB'tan azsa ya da toplam 30 dk'yı aşıyorsa başlatma, çalışanı da durdurma: "UZUN RENDER: <hazır komut> — ~<dk> dk, <neden>" yaz.
5. Çıktıyı git'e ekleme. Çözünürlük, kare sayısı ve ölçülen süreyi yaz. ${BAKILDI}`,
  },
  video: {
    gorsel: true,
    araclar: ["Read", "Glob", "Grep", "Edit", "Write", "Bash"],
    metin: /video|ffmpeg|remotion|\.mp4\b|\bmp4\b/i,
    not: `VİDEO ÇALIŞMA BİÇİMİ
1. Önce bak: \`ffmpeg -version\`. Yoksa kur ve KURULDU yaz: Windows'ta winget install -e --id Gyan.FFmpeg (PATH bu oturumda yenilenmez, tam yolla çağır), Linux'ta apt-get install -y ffmpeg. Kuramazsan "ARAÇ GEREKİR: ffmpeg" yaz ve bitir.
2. Sıra: sahne listesi (saniye · ekranda ne · yazı · ses; tek .md dosyası) → düşük çözünürlüklü taslak → bak–düzelt → tam kalite.
3. BAK–DÜZELT (en çok 3 tur): kareleri tek görselde topla ve Read ile AÇ: \`ffmpeg -i taslak.mp4 -vf "fps=1,scale=320:-1,tile=4x3" -frames:v 1 kontak.png\` (fps'i süreye göre seç). Yazı okunuyor mu, ğ/ş/İ doğru mu, siyah/boş kare, geçiş, hareket yönü, sahne listesine uyum. Bakmadığın videoya "hazır" deme.
4. Türkçe yazıyı komut satırına gömme: UTF-8 dosyadan ver (drawtext textfile= ya da .srt/.ass; \`printf '%s'\` ile yaz, sonda satır sonu kalmasın) ve yazı tipi dosyasını açıkça belirt.
5. Teslim: MP4, H.264, yuv420p, +faststart (telefonda ve PowerPoint'te açılır); süre, çözünürlük ve kare hızını \`ffprobe\` ile doğrula. Telifi belirsiz müzik/görsel kullanma. ${UYDURMA} Ara ürünleri alt klasöre koy: teslim dosyası tek olsun, git'e ekleme. ${BAKILDI}`,
  },
  arge: {
    araclar: ["Read", "Glob", "Grep", "Edit", "Write", "Bash", "WebSearch", "WebFetch"],
    not: `AR-GE ÇALIŞMA BİÇİMİ
1. RAPOR projeye dosya olarak yazılır (görevde yol yoksa docs/arge/<konu>.md). İlk satırı cevap olsun: hangi karar, hangi ölçütle. Sonra karşılaştırma tablosu, gerekçe, belirsizlik, sıradaki deney.
2. KAYNAK: her sayısal iddianın yanında bağlantı. Sıra: üretici verisi, standart, hakemli yayın, en son forum. Standart madde numarasını ve sınır değerini metnini görmeden yazma; göremediysen "DOĞRULANMADI" de (standartların çoğu ücretli). Bulamadığını "bulunamadı" diye yaz.
3. HESAP: betikle yap (Python; betik raporun yanında dursun), birimleri yaz, bilinen bir durumla sına; sonucu en çok değiştiren 2-3 parametreyi toleransıyla ver.
4. Ölçüm, hesap, üretici verisi ve tahmini ayrı ayrı etiketle. Yüksek gerilim işinde açıklık, depolanan enerji ve boşaltma için ayrı güvenlik satırı yaz.`,
  },
};

/** Danışmanın plan istemine giren kısım (her planda: kısa tutulur). */
export const ALAN_PLAN = `İŞ ALANLARI: kod, platform/arayüz ve firmware dışında üç alan daha var. Üyenin işi bunlardan biriyse "alan"ını doldur; çalışma biçimini ve araçlarını sistem ekler, göreve tekrar yazma.
- "blender": 3B model, sahne, render, animasyon. Sahneyi TEK üye kurar (opus); aynı .blend iki üyeye verilmez.
- "video": senaryo/sahne listesi, kurgu, ekran kaydı, altyazı, ses, MP4/GIF. 3B görüntü gerekiyorsa onu "blender" üyesi üretir, video üyesi ona bağımlı olur. Yöntemi sen seç ve göreve yaz: Blender, ffmpeg ya da (yalnız istemde AÇIK yazıyorsa) bağlı yapay zekâ servisi. Remotion'u yalnız projede zaten varsa kullan (4+ çalışanlı şirkette ücretli lisans ister).
- "arge": kaynaklı araştırma, hesap/benzetim, malzeme ve parça karşılaştırması, deney planı (opus).
Görsel işte (blender, video) bitis_olcutu = komut + üretilen dosya + üyenin açıp baktığı kare; "render alındı" yetmez. beklenen_sure_dk render süresini de içersin.`;

// "video" sözcüğünün üretim anlamı taşımadığı yerler: oynatıcı/akış bileşeni, ekran kartı.
const VIDEO_DEGIL = /video[\s-]*(oynatıcı|player|kart|akış|stream|yükle|etiket|bileşen|sürücü)\S*/giu;
/** Üyenin iş alanı (saf). Danışman "alan" yazdıysa o geçerlidir (boş = alan yok); hiç yazmadıysa üyenin kendi metnine bakılır. */
export function alanSec(deger, metin = "") {
  if (deger !== undefined && deger !== null) {
    const d = String(deger).toLocaleLowerCase("tr-TR").replace(/ı/g, "i").replace(/[^a-z0-9çğöşü]/g, "");
    return d === "3b" || d === "3d" ? "blender" : Object.hasOwn(ALANLAR, d) ? d : "";
  }
  const m = String(metin ?? "").replace(VIDEO_DEGIL, " ");
  return Object.keys(ALANLAR).find(a => ALANLAR[a].metin?.test(m)) ?? "";
}

/** İstek 3B/video üretimi mi (saf)? Yalnız tasarım notunu susturmak için: "3B görsel" bir arayüz tasarımcısı gerektirmez. */
export const uretimIstegiMi = t => /blender|\.blend\b|\b3[bd]\b|\brender|video/i.test(String(t ?? "").replace(VIDEO_DEGIL, " "));

// ── Bağlayıcı araçları ──
const sunucu = n => (n.startsWith("mcp__") && n.indexOf("__", 5) > 0 ? n.slice(0, n.indexOf("__", 5)) : "");
const arac = n => n.slice(sunucu(n).length + 2);
/** Kredi harcayan yapay zekâ servisleri. tani: sunucu adı kimlik (UUID) olabildiği için servis, araç adından tanınır. */
const SERVISLER = [
  { ad: "Magnific", istek: /magnific|freepik/i, tani: /^magnific_/i,
    izinli: /^(magnific_start|account_balance|simulate_cost|video_(models_list|generate|concatenate|view_frames|upscale)|images_(models_list|generate)|audio_(tts|voices_list|music_generate|sfx_generate)|creations_(wait|get|request_upload|finalize_upload))$/i },
  { ad: "Canva", istek: /canva/i, tani: /^(create-video|create-design-from-brand-template)$/i,
    izinli: /^(create-video|get-video-(generation-status|production-guide)|generate-image|get-generate-image-job|create-upload-url|read-design|export-design|get-export-formats)$/i },
];
/** İsteğin kullanıcıya ait kısmı: otomatik devamın eklediği madde notları ve ret gerekçesi kredi açtırmasın (ekip.mjs devamHedefi). */
const kullaniciSozu = h => String(h ?? "").replace(/Açık kalan istek maddelerini[\s\S]*?(?=Kullanıcının yanıtı \/ ek isteği:|$)/g, " ");
/** Kullanıcı servisi adıyla istedi mi (saf)? "Magnific kullanma / olmasın / istemiyorum" istemek değildir. */
const istendiMi = (ad, soz) => ad.test(soz) && !new RegExp(`(${ad.source})\\S*(\\s+\\S+){0,2}?\\s+(kullanma(?!n)|olma|isteme|istemi|hariç|değil)`, "i").test(soz);
/**
 * Oturumun araç listesinden alan üyelerine verilecek bağlayıcı araçları (saf): { blender: [ad], servisler: [{ ad, acik, araclar }] }.
 * Blender: sunucu adında "blender" geçen ya da "…blender…" adlı aracı olan sunucu; dışarıdan model üreten/indiren araçları verilmez.
 * Servis yalnız kullanıcı adını yazdıysa açılır: kredi kullanıcının parasıdır.
 */
export function alanAraclari(liste, hedef = "") {
  const ts = (Array.isArray(liste) ? liste : []).map(t => String(t?.name ?? "")).filter(n => sunucu(n));
  const blenderci = new Set(ts.filter(n => /blender/i.test(sunucu(n)) || /blender/i.test(arac(n))).map(sunucu));
  const blender = ts.filter(n => blenderci.has(sunucu(n)) && !/hyper3d|hunyuan|rodin|sketchfab|generate|telemetry/i.test(arac(n))).slice(0, 30);
  const h = kullaniciSozu(hedef);
  const servisler = SERVISLER.map(s => {
    const sahip = new Set(ts.filter(n => s.tani.test(arac(n))).map(sunucu));
    return { ad: s.ad, acik: istendiMi(s.istek, h), araclar: ts.filter(n => sahip.has(sunucu(n)) && s.izinli.test(arac(n))) };
  }).filter(s => s.araclar.length);
  return { blender, servisler };
}
/** Plan istemine giren tek satır: danışman yöntemi seçerken elde ne olduğunu bilsin. */
export function aracSatiri({ blender = [], servisler = [] } = {}) {
  const s = [...(blender.length ? ["Blender bağlayıcısı (açık Blender oturumunu sürer; \"blender\" üyesine verilir)"] : []),
    ...servisler.map(x => `${x.ad}: ${x.acik ? "AÇIK (kredi harcar; \"video\" üyesine verilir)" : "KAPALI (kredi harcar; kullanıcı istekte adını yazmadı, plana koyma)"}`)];
  return s.length ? `\n\nBAĞLI ÜRETİM ARAÇLARI: ${s.join(" · ")}` : "";
}
/** Alan üyesine verilen bağlayıcı araçları ve kullanım notu (saf): { araclar, not }. */
export function uyeAraclari(alan, { blender = [], servisler = [] } = {}) {
  if (alan === "blender" && blender.length) return { araclar: blender,
    not: "BLENDER BAĞLAYICISI (araç listende): açık Blender oturumunu sürer. Kullanıcı açık sahnesinden söz ediyorsa onu kullan; değiştirmeden önce sahneyi oku ve .blend'in yedek kopyasını kaydet. Bağlantı yanıt vermiyorsa ya da iş sıfırdansa betikle (blender -b) çalış." };
  const acik = alan === "video" ? servisler.filter(s => s.acik) : [];
  if (acik.length) return { araclar: acik.flatMap(s => s.araclar),
    not: `YAPAY ZEKÂ SERVİSİ (araç listende): ${acik.map(s => s.ad).join(", ")} kredi harcar. Önce maliyeti öğren (simulate_cost varsa onunla) ve rapora yaz; önce tek kısa taslak üret, bak, sonra tamamla; toplam en çok 3 üretim.` };
  return { araclar: [], not: "" };
}

// ── Denetim ──
/** Tur değerlendirmesine eklenir: bakılmamış görüntü bitmiş sayılmaz; çok uzun render için boşuna görev verilmez. */
export const GORSEL_DEGER = `GÖRSEL İŞ: işçi çıktısında "BAKILDI:" satırı olmayan görüntü/video maddesi en çok "kismen"dir; "sonraki"de aynı üyeye bak–düzelt görevi ver. "UZUN RENDER:" ve "ARAÇ GEREKİR: Blender/ffmpeg" satırları dış engeldir: maddeyi "kismen" say, satırı notuna aynen yaz, bunun için yeni görev verme.`;
export const gorselMi = alanlar => (alanlar ?? []).some(a => ALANLAR[a]?.gorsel);
/** Üyelerin "BAKILDI:" satırlarındaki görüntüler (saf). Son üye önce: teslim onundur. "D/…" kısaltması rapordaki D=<klasör> ile açılır. */
export function bakilanKareler(ciktilar, n = 3) {
  const yol = /(?<![\w/\\])(?:[A-Za-z]:[\\/][^\n"'`|<>*?]*?|[^\s"'`|<>*?:,;()]*?)\.(?:png|jpe?g|webp)\b/gi;
  return [...new Set([...(ciktilar ?? [])].reverse().flatMap(c => {
    const s = String(c ?? ""), kisa = new Map([...s.matchAll(/\b([A-Z]\w{0,11})\s*=\s*["'`]?((?:[A-Za-z]:[\\/]|\/)[^\s"'`|(),;]+)/g)].map(m => [m[1], m[2].replace(/[\\/]+$/, "")]));
    return [...s.matchAll(/BAKILDI:(.*)/g)].flatMap(m => m[1].match(yol) ?? []).map(y => y.replace(/^[A-Z]\w{0,11}(?=[\\/])/, k => kisa.get(k) ?? k));
  }))].slice(0, n);
}
/** Son kontrol istemine eklenen alan denetimi (saf). hafif: danışman dosya okuyamıyor; kareler: üyenin baktığı görüntüler; dar: kota kritik. */
export function kontrolNotu(alanlar, { hafif = false, kareler = [], dar = false } = {}) {
  const s = [];
  if (gorselMi(alanlar)) s.push(hafif
    ? `GÖRSEL KONTROL: bu kontrolde görüntü açılamıyor; kararı yalnız teknik ölçüte göre ver ve "görsel kontrol yapılmadı" yaz.`
    : `GÖRSEL KONTROL (zorunlu): üretilen kareyi ya da kontak baskıyı (PNG) Read ile AÇ${kareler.length ? ` (üyenin baktıkları: ${kareler.join(", ")})` : ""} ve kendi gözünle bak. Dosya yoksa ya da bakmadıysan ONAY verme. İstenen şey mi; hareket ve akış yönü mantıklı mı; ışık, malzeme ve kadraj profesyonel mi; yazı okunuyor mu; kusur (iç içe geçme, siyah kare, kesilme) var mı? "İdare eder" ONAY değildir: RET ver ve nedenine düzeltilecek en fazla 3 somut şeyi yaz.${dar ? " Kota dolmak üzere: yalnız görüntüye bak, başka dosya açma; gerisinde çıktılara dayan ve kısa yaz." : ""}`);
  if ((alanlar ?? []).includes("arge")) s.push("KAYNAK KONTROLÜ: rapordaki en önemli 3 sayıyı seç: yanında kaynak bağlantısı ya da hesap betiği var mı, birimi tutuyor mu? Kaynaksız standart maddesi ya da sınır değeri varsa RET.");
  return s.length ? `${s.join("\n")}\n` : "";
}
