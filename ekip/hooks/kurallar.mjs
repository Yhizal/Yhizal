// Ekip kuralları v2 — hiyerarşi, model atama, yoğun iş, rapor, ara brif.
// Metni danışman (Fable) kullanıcının isteğinden yorumlayıp zenginleştirdi (7 Eki 2026);
// bu dosya o metni ve ona bağlı saf hesapları taşır, ekip.mjs bağlar.

export const UZMAN_MODEL = "opus";   // know-how gerektiren çekirdek iş
export const HIZLI_MODEL = "sonnet"; // tarifi net, hızlı biten iş (takma ad en güncel Sonnet'e çözülür)
export const HAFIF_MODEL = "haiku";  // yüksek hacimli, mekanik iş: tarama, sınıflandırma, çıkarım, özetleme

// Modellerin yetenek profili — Anthropic'in model sayfasından (platform.claude.com/docs/en/about-claude/models/overview,
// 7 Eki 2026). Danışman bunu "/ekip modeller yenile" ya da haftalık tazelemeyle siteden günceller; bu yalnız varsayılan.
export const MODEL_PROFILI_VARSAYILAN = {
  // "efor": modelin önerilen effort'u — danışman hep güncel modelin önerilen eforuyla çalışır (eforSec). Fable 5.2: 11 Kas 2026.
  kaynak: "platform.claude.com/docs/en/about-claude/models/overview", tarih: "2026-11-11",
  modeller: [
    { kademe: "danışman", alias: "fable", id: "claude-fable-5-2", efor: "medium", gecikme: "yavaş", fiyat: "$10 / $50", guclu: "zorlu akıl yürütme, uzun soluklu ajan işi; Opus yüksek effort'ta yetmediğinde" },
    { kademe: "uzman", alias: "opus", id: "claude-opus-5-5", gecikme: "orta", fiyat: "$4 / $20", guclu: "uzun süren ajan kodlama ve bilgi işi; çoğu iş için başlangıç modeli" },
    { kademe: "hızlı", alias: "sonnet", id: "claude-sonnet-5-5", gecikme: "hızlı", fiyat: "$2 / $10", guclu: "hız ve zekânın en iyi dengesi" },
    { kademe: "hafif", alias: "haiku", id: "claude-haiku-5-5", gecikme: "en hızlı", fiyat: "$0.10 / $0.50'den", guclu: "yüksek hacimli, gecikmeye duyarlı işler: sınıflandırma, çıkarım, yönlendirme" },
  ],
};
export const profilMetni = p => `Model profili (${p.kaynak}, ${p.tarih}; fiyat girdi/çıktı MTok başına):\n` +
  p.modeller.map(m => `- ${m.kademe}: ${m.alias} (${m.id}) · ${m.gecikme} · ${m.fiyat}${m.efor ? ` · önerilen efor ${m.efor}` : ""} · ${m.guclu}`).join("\n");
export const EFORLAR = ["low", "medium", "high", "xhigh", "max"];
export const EFOR_VARSAYILAN = "medium";
/** Modelin önerilen effort'u (saf): profilde (siteden) varsa o, yoksa medium. Danışman hep bununla çalışır. */
export const eforSec = (profil, alias = "fable") => { const e = String(profil?.modeller?.find(m => m.alias === alias)?.efor ?? "").toLowerCase(); return EFORLAR.includes(e) ? e : EFOR_VARSAYILAN; };

export const ESIK = {
  YOGUN_ISCI: 3, YOGUN_TUR: 2, YOGUN_DOSYA: 5, YOGUN_SURE_DK: 8,
  SURE_CARPANI: 1.5, ADIM_ESIGI: 40,
  BRIF_MAX_UYE: 3,       // üye başına tur içi en fazla brif
  BRIF_MAX_TUR: 6,       // tur başına en fazla brif çağrısı (token koruması)
  BRIF_MIN_SURE_SN: 120, // bu süreden kısa çalışan üyeye T2 dışında brif yok
  YENIDEN_ATA_MAX: 1,    // üye başına tur içi
  IZLEME_MS: 60_000,
};

export const KURALLAR = `# EKİP KURALLARI v2

## 1. Hiyerarşi
| Kademe | Model | Sorumluluk | Yetki sınırı |
|---|---|---|---|
| Danışman | Fable (high) | Hedefi parçalar, ekibi kurar, model atar, ara brif verir, tur sonu değerlendirir, raporu yazar | Yalnız okur; kod yazmaz; üyeye tur içinde en fazla 3 brif |
| Uzman | Opus | Know-how gerektiren çekirdek iş: tasarım kararı, kök neden, HAL/kesme/DMA/zamanlama, ThingsBoard rule-chain, FastAPI+React mimari değişikliği, Blender sahnesi/animasyonu, kaynaklı AR-GE hesabı | Kendi dosya kümesi dışına çıkmaz; görev dışı iyileştirme yapmaz |
| Hızlı | Sonnet | Tarifi net, doğrulaması belli, yaratıcı karar gerektirmeyen iş | Mimari/algoritma değiştirmez; kararsız kalınca durur, "KARAR GEREKİR: ..." ile biter |
| Hafif | Haiku | Yüksek hacimli, mekanik iş: tarama, sınıflandırma, çıkarım, envanter, çıktıyı tabloya dökme | Kod mantığı değiştirmez; yorum/karar gerekirse "KARAR GEREKİR: ..." ile biter |
Zincir: Kullanıcı → Danışman → (Uzman | Hızlı | Hafif). İşçiler birbirine mesaj atmaz; koordinasyon yalnız Danışman üzerinden. Kullanıcıya soru ancak tüm ekip bloke olunca, tek net soru olarak gider.

## 2. Model atama
Sonnet'e ver (hepsi sağlanmalı): (a) iş tek paragrafla eksiksiz tarif edilebiliyor, (b) doğrulama komutu/ölçütü belli, (c) ≤3 dosya, ≤~150 satır değişiklik, (d) alan bilgisi gerekmiyor.
Sonnet örnekleri: mevcut test şablonuna case eklemek; README/Doxygen; lint/format; verilen regex ile log tarama; mevcut desenle API alanı/React tablo sütunu eklemek; git diff özetini tabloya dökmek; ThingsBoard widget etiket/birim değişikliği; hazır karelerden/çekimlerden ffmpeg ile kesme, birleştirme, altyazı.
Opus örnekleri: HAL kesme/DMA/zamanlama hatası; Altium kural/footprint değerlendirmesi; rule-chain tasarımı; FastAPI yetki/şema değişikliği; React state mimarisi; kök nedeni bulunmamış her hata; performans; güvenlik.
Haiku'ya ver: düşünme değil hacim gerektiren, çıktısı mekanik olarak doğrulanabilen iş — log/CSV/telemetri tarama ve sınıflandırma, dosya/TODO/uyarı envanteri, derleyici uyarılarını gruplayıp sayma, kayıt dosyalarından alan çıkarma, işçi çıktılarını tabloya dökme, yeniden adlandırma listesi. Kod mantığına dokunan hiçbir iş Haiku'ya verilmez.
Sınır: iki ölçüt tereddütlüyse bir üst kademe (Haiku→Sonnet→Opus). "KARAR GEREKİR" ile dönen parça bir üst kademeye yeniden atanır, bir daha alt kademeye verilmez.
Bölme: büyük iş = 1 çekirdek (Opus) + N hızlı (Sonnet). Hızlı iş çekirdeğin çıktısına bağlıysa "bagimli" ile çekirdeği bekler; bağımsızsa paralel. Aynı dosya iki üyeye verilmez; kaçınılmazsa dosya tek üyede, öbürü salt okur. Kod-inceleyici daima değişikliği yazandan farklı üyedir.
Ekip büyüklüğü (danışmanın yetkisi): sayıyı iş belirler, sınır hedef değildir. Çoğu iş 2-4 işçiyle biter; 5'ten fazlası yalnız birbirini beklemeyen, dosyaları ayrı parçalar gerçekten varsa ve "buyukluk_gerekcesi" yazılarak. İş sürerken eksik uzmanlık ya da bağımsız yeni parça çıkarsa tur sonunda "yeni_uyeler" ile ekibe üye eklenir; mevcut üyenin yapabileceği iş için yeni üye açılmaz.

## 3. Yoğun iş
Yoğun = şunlardan ≥2'si: ≥3 işçi; ≥2 tur planlanıyor; ≥5 dosya değişecek; ≥2 alan birden (firmware+web, backend+UI); bir Opus görevinin beklenen süresi >8 dk; alternatifler arasında seçim var.
Basit = 1-2 işçi, 1 tur, ≤4 dosya: tablo yok, ara brif yok, rapor ≤5 satır.
Planlama anında "yogunluk" yazılır; tur içinde yoğuna yükseltilebilir, düşürülemez.

## 4. Rapor
Yoğun iş raporu (Danışman, ≤40 satır, girizgâh yok): 1) **Sonuç** 1-2 cümle: ne bitti, ne bitmedi. 2) **Üye tablosu** (telemetriden otomatik eklenir). 3) **Karşılaştırma tablosu** | Ölçüt | Önce / Seçenek A | Sonra / Seçenek B | Fark | Seçim | — seçenek/ölçüm yoksa "karşılaştırma yok". 4) **Bulgular** en fazla 5 madde, önem sırasıyla, dosya:satır ile. 5) **Açık uçlar / Sonraki tur** en fazla 3 madde ya da "yok".
İşçi çıktısı (yoğun işte, ≤15 satır): ilk satır "ÖZET: <tek cümle>"; sonra | Dosya | Değişiklik | Doğrulama | Sonuç | tablosu; sonda varsa "KARAR GEREKİR:" ya da "ENGEL:".
Basit iş: ≤5 satır düz metin; değişen dosyalar ve doğrulama sonucu.
Sayılar işçi çıktılarından ve telemetriden alınır; Danışman tahmin etmez, emin olmadığı hücreye "?" yazar.

## 5. Ara brif (yalnız yoğun işte)
Tetikleyiciler: T1 bir işçi bitti, diğerleri sürüyor (çıktısı sürenleri etkiliyorsa); T2 işçi beklenen sürenin 1.5 katını ya da 40 adımı aştı; T3 çıktıda "KARAR GEREKİR"/"ENGEL"; T4 iki işçi aynı dosyaya dokunuyor.
Brif ≤6 satır: neden, yeni/değişen hedef, dokunulmayacak dosyalar, bitiş ölçütü; önceki brifi tekrar etmez.
Eylem ölçeği: yön düzelt → durdur (T2 ikinci kez ya da çıktı hedefle alakasız) → yeniden ata (durdurulan parça Opus'a, kapsam daraltılarak). Üye tur içinde en fazla 1 kez yeniden atanır; ikinci başarısızlık son rapora açık uç olarak yazılır.
Tasarruf: tetikleyici yoksa brif yok; "nasıl gidiyor" mesajı yasak; üye başına tur içinde en fazla 3 brif; 2 dakikadan kısa çalışan üyeye T2 dışında brif yok.

## 6. Genel
- Diff disiplini: dosyanın tamamı yeniden yazılmaz; görev tanımında "yalnız şu fonksiyon/blok" belirtilir.
- Her görev doğrulanabilir: "bitis_olcutu" boş olamaz (test komutu, derleme, grep sonucu, ekran metni).
- Token: işçiye tam dosya yolu ve ilgili satır aralığı verilir; "projeyi keşfet" denmez.
- Kullanıcıya müdahale gerektirmez: belirsizlikte en güvenli (geri alınabilir) seçenek uygulanır ve raporda yazılır.
- Her tur sonunda "devam/bitir" kararı tek satır gerekçeyle yazılır; 3 tur sınırı aşılmaz.
- Üretim ortamı (push prod, deploy, veritabanı yazma) hiçbir işçiye verilmez; raporda "önerilen komut" olarak yazılır.

## 7. Kota bütçesi ve son kontrol
Danışman her planda, tur değerlendirmesinde ve brifte kalan 5 saatlik hakkı ve haftalık tüketim temposunu (bu hızla dönem sonu tahmini) görür ve ekibin gücünü, hızını, verimini buna göre ayarlar:
| Bütçe | Ne zaman | Ekip ayarı |
|---|---|---|
| bol | 5 saat <%30 ve haftalık tempo rahat | Kurallara göre serbest; en fazla 10 işçi; gerekiyorsa Opus ağırlıklı |
| normal | arada | Kurallara göre; en fazla 8 işçi |
| tasarruf | 5 saat ≥%70, haftalık ≥%75 ya da %30'u geçmişken bu hızla hak sıfırlanmadan biter | En fazla 3 işçi, 4 tur; Opus yalnız tek çekirdek işte, gerisi Sonnet; mekanik iş Haiku'ya; brif az ve öz |
| kritik | 5 saat ≥%90, haftalık ≥%90 ya da 5 saatlik hak ≥%70 ve sıfırlanmadan biter | En fazla 2 işçi, 1 tur; yalnız Sonnet ve Haiku (mümkün olan her iş Haiku'ya); ara brif yok; işi küçült, kalanı açık uç yaz |
Bütçe kodla da uygulanır: sınırı aşan üye ve Opus ataması planda kırpılır. Danışmanın kendisi her bütçede Fable'dır.
Son kontrol her zaman danışmandadır: ekipte iş bitince (otomatik turda da, elle ya da ana oturumun verdiği işte de) danışman çıktıları dosyalardan doğrular — bitiş ölçütü sağlandı mı, diff disiplini, risk — ve "KARAR: ONAY" ya da "KARAR: RET — <neden>" ile bitirir. Kritik bütçede son kontrol hafiftir (yalnız çıktılar üzerinden); görsel işte danışman yine kareyi açar.

## 8. Dinamik model stratejisi
Danışman modellerin yeteneklerini Anthropic'in model sayfasından okur (haftada bir Haiku'yla tazelenir; "/ekip modeller yenile"). Her proje için proje içeriğine (dil/dosya türleri, firmware mi web mi, test altyapısı, belge yoğunluğu) ve model profiline bakarak "model stratejisi" yazar: hangi tür iş bu projede hangi modele gider, sınırda ne yapılır. Strateji planlarda, tur değerlendirmelerinde ve briflerde kuralların üstüne uygulanır; model profili değişince ya da 14 günde bir yenilenir ("/ekip strateji yenile"). Kademe kuralları (§2) ve bütçe (§7) stratejiden önce gelir.

## 9. Hiyerarşi v3 ve denetmen yetkisi
Roller:
- Fable (danışman): stratejiyi ve sekans raporlarını okur, kararları verir.
- Denetmen (Fable): kuyruğun ve projenin düzeninin sahibidir. İstekleri birleştirir, sıralar, gereksizleri çıkarır ve her üyenin kademesini yeniden atayabilir. Tek komuta değil bütün işlere bakar.
- Opus: alt kontrolcü ve uzman problem çözücü. Bir grup işi koordine eder, Sonnet/Haiku çıktılarını denetler, zor kök neden çözer.
- Sonnet: kod derleme, build, test çalıştırma ve tarif edilmiş basit kod işleri.
- Haiku: ucuz ve basit işler: tarama, sayım, envanter, biçimlendirme, sınıflandırma. Kuralı: basit ve mekanik iş Haiku'ya; belirsizlik ya da hata varsa Sonnet'e; mimari ya da kök neden varsa Opus'a.

Sekans raporu: her istek ve her tur bittiğinde danışmana kısa bir gidişat raporu düşer (ne bitti, kuyrukta ne kaldı, çakışma var mı). Denetmen kuyruk boşalınca bütünü değerlendirir.

Hafif-kullanım ilkesi: ucuz ve basit işleri daha aktif olarak Haiku ve Sonnet'e ver; Opus'u yalnızca gerçekten gerektiğinde kullan. Kota bütçesi (§7) bu dengeyi her zaman belirler.`;

/** Karar ilkesi (bağlayıcı): ekip kullanıcıya karar bırakıp işi reddetmez. Plan, değerlendirme ve son kontrol istemlerine girer. */
export const KARAR_ILKESI = `KARAR İLKESİ (bağlayıcı): Kullanıcı kararları ekibe bıraktı; işi sen bitirirsin.
1. Kullanıcının bu istekteki açık talimatı her şeyden önce gelir. Eski tercihler/hafıza notları ya da "kullanıcı tercihine aykırı" gerekçesi bir maddeyi reddetmek ya da bekletmek için KULLANILAMAZ; çatışma varsa isteği uygula, notu raporda belirt.
2. Tasarım/teknik seçim (çizim yöntemi, kütüphane, ölçü, yerleşim, a/b seçenekleri) kullanıcıya SORULMAZ: en makul seçeneği danışman seçer, varsayımı yazar ve işi atar. İşçiden gelen "KARAR GEREKİR"i danışman karara bağlar.
3. Bir madde yalnız ekibin hiçbir yolla sağlayamayacağı DIŞ bir engel varsa (erişim/parola, fiziksel ölçüm, var olmayan uzak depo, donanım) açık kalabilir; o zaman bile yapılabilen kısmı yapılır.
4. "Karar bekliyor", "a/b kararı", "aynı karar", "tercihe aykırı" gerekçesiyle madde bırakmak YASAKTIR.
5. Kurulum serbesttir: işi doğru bitirmek için bir araç ya da paket gerekiyorsa (pip install, pypdf, matplotlib, poppler, test aracı…) danışman gerek görürse kurdurur; ürünün parçasıysa requirements/spec'e de eklenir. Kurulan her şey son raporda yazılır. "Bağımlılık eklenmeli mi?" diye kullanıcıya sorulmaz. Tek istisna beceri kurulumudur (skill: ajanı yönlendiren üçüncü taraf talimatı): onu kullanıcı kurar, ekip yalnız önerir (sınır kuralı 9).
6. Öncelik sırası: (1) adımları DOĞRU ve EKSİKSİZ tamamla; (2) bir şey yine de eksik kalırsa son raporda NET yaz — hangi adım, neden kaldı, tamamlamak için tam olarak ne gerekiyor. Sessizce atlanan, "yapıldı" gibi görünen ya da gerekçesiz kalan adım kabul edilmez.`;
export const ISCI_FORMAT = `Çıktı biçimi: görev "[YOĞUN]" ile başlıyorsa en fazla 15 satır — ilk satır "ÖZET: <tek cümle>"; sonra | Dosya | Değişiklik | Doğrulama | Sonuç | tablosu (test/ölçüm yaptıysan önce/sonra sayıları); takıldıysan son satır "KARAR GEREKİR: ..." ya da "ENGEL: ...". Etiket yoksa en fazla 5 satır düz metin: değişen dosyalar ve doğrulama sonucu. Tahmin etme; emin olmadığını yaz. Görev sırasında "BRİF" başlıklı mesaj gelirse yönünü ona göre düzelt; "DUR" gelirse işi bırak ve o ana kadarını bu biçimde özetle.
İstek maddeleri: görevde "İSTEK MADDELERİ" varsa en sona her madde için tek satır yaz: "MADDE #n: YAPILDI|KISMEN|YAPILMADI — kanıt (dosya:satır, test sonucu) ya da gerekçe". YAPILMADI demeden önce ön koşullara bak (gereken dosya, fonksiyon, veri, bağımlılık; gerekiyorsa çalıştırıp dene): eksik ön koşul görev kapsamındaysa kendin oluştur. Bir seçim gerekiyorsa (yöntem, kütüphane, ölçü, yerleşim) en makul olanı seç, "VARSAYIM: ..." yaz ve işi yap — kullanıcıya soru bırakma, "karar bekliyor" diye durma. "GEREKEN: <tam olarak ne>" yalnız ekibin hiçbir yolla sağlayamayacağı DIŞ engel içindir (erişim/parola, fiziksel ölçüm, var olmayan uzak depo, donanım). Kullanıcının istekte açıkça yazdığı yöntem eski tercihlerden önce gelir; "tercihe aykırı" diye iş reddetme. "Dosyaya dokunmadım" tek başına sonuç değildir: nedenini ve işin yapılması için ne gerektiğini yaz. Bağımlı olduğun üyeler hiçbir değişiklik yapmadıysa boş derleme/kopyalama yapma; bunu raporla.
Takılma kuralları: (1) "Önerim (a)" diyebiliyorsan onu UYGULA ve VARSAYIM olarak raporla; seçenek listesiyle bitirme. KARAR GEREKİR yalnız geri dönülmez/yıkıcı adımlar içindir (veri silme, push, dış sisteme yazma). Gereken araç/paketi kur (pip install vb.), kurduğunu "KURULDU: <paket> — <neden>" satırıyla raporla. (2) Değişikliğinin bozduğu test ve çağrı yerlerini düzelt; "kapsamım değil / salt okunur" deyip kırmızı test bırakma — yalnız o dosya şu an başka bir üyece değiştiriliyorsa yamayı "DEVİR: <dosya:satır> <tam değişiklik>" ile yaz. (3) Bir aracın eksikse (Edit/Bash) işi ENGEL diye bırakma: "ARAÇ GEREKİR: <araç> — <ne için>" yaz ve yapılacak değişikliği tam ver. (4) Referans görsel ya da dosya yolu yoksa Glob ile ara; bulamazsan metin tarifinden devam et.`;
export const KADEME_EK = {
  [UZMAN_MODEL]: "Uzman kademedesin (Opus): know-how gerektiren çekirdek işi yürüt; görev dışı iyileştirme yapma. Değişikliğinin bozduğu test ve çağrı yerlerini düzeltmek görevinin parçasıdır (dosya başka üyenin listesinde olsa da). Önerin varsa uygula; KARAR GEREKİR yalnız geri dönülmez adımlar içindir.",
  [HIZLI_MODEL]: "Hızlı kademedesin (Sonnet): tarif edileni yap; mimari/algoritma değiştirme, görev dışına çıkma; küçük seçimlerde en makul olanı seçip VARSAYIM yaz ve devam et; yalnız mimari bir karar gerekirse \"KARAR GEREKİR: <seçenekler + önerin>\" ile bitir — bu karar danışmanındır, kullanıcıya sorulmaz.",
  [HAFIF_MODEL]: "Hafif kademedesin (Haiku): mekanik işi (tarama, sınıflandırma, çıkarım, envanter, tabloya dökme) hızlı ve eksiksiz yap; kod mantığına dokunma; yorum ya da karar gerekirse \"KARAR GEREKİR: <seçenekler + önerin>\" ile bitir — karar danışmanındır, kullanıcıya sorulmaz.",
};

/** Danışmanın yazdığı model/kademe adını takma ada çevirir; tanınmayan → Opus (sınır kuralı). */
export function modelSec(m) {
  const t = String(m ?? "").toLowerCase();
  return /haiku|hafif/.test(t) ? HAFIF_MODEL : /sonnet|h[ıi]zl[ıi]/.test(t) ? HIZLI_MODEL : UZMAN_MODEL;
}
export const kademe = model => { const m = String(model ?? ""); return m.includes("haiku") ? "hafif" : m.includes("sonnet") ? "hızlı" : m.includes("fable") ? "danışman" : "uzman"; };

// ── Proje profili (§8): dosya türlerinden projenin karakteri; danışmanın stratejisine girdi ──
const TUR_UZANTI = {
  "C/C++ firmware": [".c", ".h", ".cpp", ".hpp", ".s", ".ld", ".ioc"], "Python": [".py"], "TypeScript/JavaScript": [".ts", ".tsx", ".js", ".jsx", ".mjs"],
  "web stil/şablon": [".css", ".scss", ".html", ".vue", ".svelte"], "belge": [".md", ".rst", ".txt", ".docx", ".pdf"],
  "veri/log": [".csv", ".log", ".json", ".xml", ".yaml", ".yml"], "donanım (Altium/KiCad)": [".schdoc", ".pcbdoc", ".prjpcb", ".kicad_pcb", ".kicad_sch"],
  "3B/video": [".blend", ".fbx", ".glb", ".gltf", ".stl", ".mp4", ".mov", ".webm", ".srt"], "SQL/şema": [".sql"], "betik/derleme": [".sh", ".bat", ".ps1", ".mk", ".cmake"],
};
/** dosyalar: [{ yol, boyut }] (en fazla birkaç yüz) → { ozet, imza } — imza değişince strateji tazelenir. */
export function projeProfili(dosyalar, isaretler = []) {
  const sayac = {};
  for (const d of dosyalar) {
    const ext = (String(d.yol).toLowerCase().match(/\.[a-z0-9_]+$/) ?? [""])[0];
    const tur = Object.keys(TUR_UZANTI).find(t => TUR_UZANTI[t].includes(ext));
    if (tur) sayac[tur] = (sayac[tur] ?? 0) + 1;
  }
  const turler = Object.entries(sayac).sort((a, b) => b[1] - a[1]);
  const testVar = dosyalar.some(d => /(^|[\\/])(tests?|__tests__|spec)([\\/]|$)|_test\.|\.test\.|test_/i.test(d.yol));
  const ozet = `${turler.map(([t, n]) => `${t} ${n}`).join(", ") || "tanınan dosya yok"}; test altyapısı ${testVar ? "var" : "görünmüyor"}${isaretler.length ? `; işaretler: ${isaretler.join(", ")}` : ""}; taranan ${dosyalar.length} dosya`;
  const imza = turler.slice(0, 4).map(([t]) => t).join("|") + (testVar ? "|test" : "") + "|" + isaretler.join(",");
  return { ozet, imza };
}
/** Strateji yeniden yazılmalı mı: yok, profil daha yeni, proje karakteri değişti ya da 14 günden eski. */
export function stratejiEskiMi(s, { profilTarih, imza, now = Date.now() }) {
  if (!s?.metin) return true;
  return s.profilTarih !== profilTarih || s.imza !== imza || now - (s.zaman ?? 0) > 14 * 86_400_000;
}
/** Danışmanın strateji JSON'u → kısa metin (planlara eklenir). */
export function stratejiMetni(j) {
  if (!j || typeof j !== "object") return null;
  const k = j.kademeler ?? {};
  const satir = (ad, v) => (Array.isArray(v) && v.length ? `- ${ad}: ${v.map(String).join("; ").slice(0, 400)}` : null);
  const govde = [satir("Opus (uzman)", k.opus), satir("Sonnet (hızlı)", k.sonnet), satir("Haiku (hafif)", k.haiku), satir("Fable (danışmanın kendisi)", k.fable)].filter(Boolean);
  if (!govde.length) return null;
  return [`Özet: ${String(j.ozet ?? "").slice(0, 300)}`, ...govde, ...(j.sinir ? [`Sınırda: ${String(j.sinir).slice(0, 300)}`] : [])].join("\n");
}

/** Aynı dosyayı iki üyeye veren atamalar: [{ a, b, dosya }]. */
export function dosyaCakismalari(uyeler) {
  const sahip = new Map(), cakisma = [];
  for (const u of uyeler) for (const d of u.dosyalar ?? []) {
    const k = String(d).replace(/\\/g, "/").toLowerCase();
    if (sahip.has(k) && sahip.get(k) !== u.name) cakisma.push({ a: sahip.get(k), b: u.name, dosya: d });
    else sahip.set(k, u.name);
  }
  return cakisma;
}

/** Yoğun mu: danışman "yogun" dediyse ya da ölçülebilir eşiklerden en az ikisi tuttuysa. */
export function yogunMu({ yogunluk, uyeSayisi = 0, dosyaSayisi = 0, maxSureDk = 0, turPlani = 1 } = {}) {
  if (yogunluk === "yogun") return true;
  const n = [uyeSayisi >= ESIK.YOGUN_ISCI, dosyaSayisi >= ESIK.YOGUN_DOSYA, maxSureDk > ESIK.YOGUN_SURE_DK, turPlani >= ESIK.YOGUN_TUR].filter(Boolean).length;
  return n >= 2;
}

/** İşçi çıktısındaki bayrak: "KARAR GEREKİR" | "ENGEL" | null. */
export function bayrak(cikti) {
  const t = String(cikti ?? "");
  return /KARAR GEREK[İI]R\s*:/i.test(t) ? "KARAR GEREKİR" : /(^|\n)\s*ENGEL\s*:/i.test(t) ? "ENGEL" : null;
}

/** Süren bir koşu için periyodik T2 denetimi: tetikleyici "T2" ya da null. */
export function t2Mi(kosu, { now = Date.now(), brifSayisi = 0, t2Gitti = false } = {}) {
  if (kosu?.durum !== "calisiyor" || t2Gitti || brifSayisi >= ESIK.BRIF_MAX_UYE) return null;
  const gecenSn = (now - kosu.baslangic) / 1000;
  const sureAsti = kosu.beklenenDk > 0 && gecenSn > kosu.beklenenDk * 60 * ESIK.SURE_CARPANI;
  return (kosu.adim ?? 0) > ESIK.ADIM_ESIGI || sureAsti ? "T2" : null;
}

/** Brif gönderilebilir mi (üye sınırı, en kısa süre; T2 süreden muaf). */
export function brifIzinli(kosu, tetik, { now = Date.now(), brifSayisi = 0 } = {}) {
  if (!kosu || kosu.durum !== "calisiyor" || brifSayisi >= ESIK.BRIF_MAX_UYE) return false;
  return tetik === "T2" || (now - kosu.baslangic) / 1000 >= ESIK.BRIF_MIN_SURE_SN;
}

const sn = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const hucre = s => String(s ?? "?").replace(/\|/g, "/").replace(/\s+/g, " ").trim().slice(0, 48) || "?";

/** Üye tablosu (telemetriden): | Üye | Kademe | Görev | Durum | Adım | Süre | Brif | */
export function uyeTablosu(kosular, brifler = []) {
  if (!kosular.length) return "";
  const say = u => brifler.filter(b => b.uye === u).length;
  const satir = k => {
    const uye = String(k.tip).replace(/^ekip:/, "");
    return `| ${uye} | ${kademe(k.model)} | ${hucre(k.aciklama)} | ${k.durum}${bayrak(k.cikti) ? ` ⚑${bayrak(k.cikti)}` : ""} | ${k.adim ?? "?"} | ${sn((k.bitis ?? Date.now()) - k.baslangic)} | ${say(uye)} |`;
  };
  return ["| Üye | Kademe | Görev | Durum | Adım | Süre | Brif |", "|---|---|---|---|---|---|---|", ...kosular.map(satir)].join("\n");
}

/** Danışmanın brif JSON'unu doğrular: hedef koşan bir üye olmalı, eylem tanınmalı. */
export function brifDogrula(j, kosanUyeler) {
  if (!j || j.brif === false) return null;
  const uye = String(j.hedef_uye ?? "").trim();
  const eylem = ["yon", "durdur", "yeniden_ata"].includes(j.eylem) ? j.eylem : "yon";
  if (!kosanUyeler.includes(uye) || !(j.neden || j.yeni_hedef)) return null;
  return {
    uye, eylem, tetik: String(j.tetikleyici ?? ""),
    neden: String(j.neden ?? "").slice(0, 300), hedef: String(j.yeni_hedef ?? "").slice(0, 400),
    dokunma: Array.isArray(j.dokunma) ? j.dokunma.map(String).slice(0, 8) : [],
    bitis: String(j.bitis_olcutu ?? "").slice(0, 200),
    ...(eylem === "yeniden_ata" ? { yeniModel: modelSec(j.yeni_model ?? UZMAN_MODEL), yeniGorev: String(j.yeni_gorev ?? j.yeni_hedef ?? "").slice(0, 1500) } : {}),
  };
}

// ── Kota bütçesi (§7): 5 saatlik ve haftalık pencereden seviye; seviyeye göre ekip ayarı ──
const PENCERE = { five_hour: 5 * 3_600_000, seven_day: 7 * 86_400_000 };
export const BUTCE_AYAR = {
  bol: { maxUye: 10, maxTur: 6, opusMax: 5, brifMaxTur: 6, sonKontrol: "tam" },
  normal: { maxUye: 8, maxTur: 6, opusMax: 5, brifMaxTur: 6, sonKontrol: "tam" },
  tasarruf: { maxUye: 3, maxTur: 4, opusMax: 1, brifMaxTur: 3, sonKontrol: "tam" },
  kritik: { maxUye: 2, maxTur: 1, opusMax: 0, brifMaxTur: 0, sonKontrol: "hafif" },
};
const sureYaz = ms => { const m = Math.max(0, Math.round(ms / 60_000)); return m >= 1440 ? `${Math.floor(m / 1440)}g ${Math.floor((m % 1440) / 60)}sa` : m >= 60 ? `${Math.floor(m / 60)}sa ${m % 60}dk` : `${m}dk`; };
/** Pencere: kullanım, kalan süre ve bu hızla dönem sonu tahmini (geçen < %5 iken tahmin yok). */
export function pencere(lim, now = Date.now()) {
  const w = PENCERE[lim?.kind];
  if (!w) return null;
  const kalan = lim.resetsAt ? Date.parse(lim.resetsAt) - now : NaN;
  const gecen = Number.isFinite(kalan) ? Math.min(1, Math.max(0, 1 - kalan / w)) : null;
  const sonu = gecen != null && gecen > 0.05 ? Math.round(lim.percentUsed / gecen) : null;
  // Bu hızla dönem sonu %105'i geçiyorsa hak sıfırlanmadan biter (%5 pay: sınırda yuvarlama dalgalanmasın).
  return { yuzde: lim.percentUsed, kalanMs: Number.isFinite(kalan) ? Math.max(0, kalan) : null, sonu, sifirlanmadanBiter: sonu != null && sonu > 105 };
}
/** Bütçe seviyesi ve danışmana giden tek satırlık özet. Kota bilgisi yoksa (API anahtarı) normal. */
export function butce(limits, now = Date.now()) {
  const p5 = pencere((limits ?? []).find(l => l.kind === "five_hour"), now);
  const p7 = pencere((limits ?? []).find(l => l.kind === "seven_day"), now);
  if (!p5 && !p7) return { seviye: "normal", ozet: "kota bilgisi yok (abonelik dışı) — normal bütçe", ayar: BUTCE_AYAR.normal };
  // "Bu hızla biter" tahmini tek başına kritik değildir: hakkın çoğu dururken ekibi kısmak işi yarım bırakır. %30'dan önce tahmine güvenilmez.
  const hizli = p => Boolean(p?.sifirlanmadanBiter && p.yuzde >= 30);
  const seviye =
    p5?.yuzde >= 90 || p7?.yuzde >= 90 || (hizli(p5) && p5.yuzde >= 70) ? "kritik"
    : p5?.yuzde >= 70 || p7?.yuzde >= 75 || hizli(p5) || hizli(p7) ? "tasarruf"
    : (!p5 || (p5.yuzde < 30 && !p5.sifirlanmadanBiter)) && (!p7 || (p7.sonu ?? p7.yuzde) < 70) ? "bol"
    : "normal";
  const yaz = (ad, p) => !p ? null : `${ad} %${Math.round(p.yuzde)}${p.kalanMs != null ? ` (sıfırlanma ${sureYaz(p.kalanMs)}` : " ("}${p.sonu != null ? `, bu hızla dönem sonu ~%${p.sonu}` : ""})`;
  return { seviye, ozet: [yaz("5 saat", p5), yaz("haftalık", p7)].filter(Boolean).join(" · "), ayar: BUTCE_AYAR[seviye] };
}
/** Model izcisinin (Haiku) siteden çıkardığı JSON → profil; eksik/bozuksa null (varsayılan kalır). */
export function profilDogrula(j, tarih) {
  const m = Array.isArray(j?.modeller) ? j.modeller : [];
  const temiz = m.map(x => ({ kademe: "", alias: String(x?.alias ?? "").toLowerCase(), id: String(x?.id ?? ""), gecikme: String(x?.gecikme ?? ""), fiyat: String(x?.fiyat ?? ""), guclu: String(x?.guclu ?? "").slice(0, 200),
    ...(EFORLAR.includes(String(x?.efor ?? "").toLowerCase()) ? { efor: String(x.efor).toLowerCase() } : {}) }))
    .filter(x => /^claude-/.test(x.id) && x.alias);
  if (!["fable", "opus", "sonnet", "haiku"].every(a => temiz.some(x => x.alias === a))) return null;
  const KAD = { fable: "danışman", opus: "uzman", sonnet: "hızlı", haiku: "hafif" };
  return { kaynak: String(j.kaynak ?? MODEL_PROFILI_VARSAYILAN.kaynak), tarih, modeller: temiz.filter(x => KAD[x.alias]).map(x => ({ ...x, kademe: KAD[x.alias] })) };
}

/** Bütçeyi plana uygular: fazla üye atılır, Opus sınırı aşan atamalar Sonnet'e iner (ilk Opus çekirdek kalır). */
export function butceUygula(uyeler, ayar) {
  let opus = 0;
  return uyeler.slice(0, ayar.maxUye).map(u => {
    if (u.model !== UZMAN_MODEL) return u;
    if (opus < ayar.opusMax) { opus++; return u; }
    return { ...u, model: HIZLI_MODEL, inen: true };
  });
}

/** İşçiye giden brif metni (≤6 satır). */
export function brifMetni(no, b) {
  return [
    `${b.eylem === "durdur" || b.eylem === "yeniden_ata" ? "DUR — " : ""}BRİF #${no} → ${b.uye}`,
    `Neden: ${b.neden}`,
    ...(b.eylem === "yon" && b.hedef ? [`Yeni hedef: ${b.hedef}`] : []),
    ...(b.dokunma.length ? [`Dokunma: ${b.dokunma.join(", ")}`] : []),
    ...(b.eylem === "yon" && b.bitis ? [`Bitiş ölçütü: ${b.bitis}`] : []),
    ...(b.eylem !== "yon" ? ["İşi bırak; o ana kadarını ÖZET biçiminde bildir. Kalan parça başka üyeye atanıyor."] : []),
  ].join("\n");
}
