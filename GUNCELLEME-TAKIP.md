# Claude Code güncelleme takibi

Modların (ekip, diff-disiplin, kota-cubugu) hangi Claude Code sürümüne kadar gözden geçirildiğinin kaydı.
Haftalık takip bu dosyadaki "son bakılan sürüm"den sonrasını okur.

- **Son bakılan sürüm:** 2.1.358 (28 Aralık 2026 taraması). Kurulu komut satırı 2.1.356; mod API tanımı 2.1.358 ile yazılmış.
- **Superpowers:** 7.0.2 (3 Kasım 2026), en güncel
- **Diğer eklentiler:** design 1.2.0, cowork-plugin-management 0.2.2 (claude.ai'den eşitleniyor, kendiliğinden güncellenir); next-steps@claude-community 1.0.0
- **Modların alt sınırı:** `engines["claude-code"] >= 2.1.287`. Eski motor bu alanı okumaz, uymayan modülü sessizce yüklemez: **her sürümden önce testleri en eski
  motorda da koş** (ayar klasörü ayrı tutulur): `CLAUDE_CONFIG_DIR=$(mktemp -d) npx -y -p @anthropic-ai/claude-code@2.1.287 claude plugin test ekip` (üç mod için). 2 Ocak 2027'de
  ilk kez koşuldu: ekip 0.46.2 orada hiç yüklenmiyordu, 0.46.3'te düzeltildi. Beklenen: diff-disiplin ve kota-cubugu tam; ekip'te yalnız "beceri denetimini
  skills.sh ucundan" testi düşer (eski motor isteğin `timeoutMs` alanını düşürür, gerisi aynı). Eski motorun iki ek kuralı: `$` alan işlevin adı dosyada bir kez
  tanımlanır (aynı adda yerel değişken de sayılır); `$` import edilen işleve geçirilmez, yalnız aynı dosyadaki işleve.

## Kaynaklar (haftalık takip bunları okur)
- Sürüm notları: `https://raw.githubusercontent.com/anthropics/claude-code/main/CHANGELOG.md` (tarihli hâli: `https://code.claude.com/docs/en/changelog.md`)
- Mod API'si: her modun `.claude-plugin/types/claude-code/index.d.ts` dosyası (Claude Code her güncellemede yeniden yazar; ilk satır sürümü söyler)
- Mod API belgesi: `https://code.claude.com/docs/en/plugins/mods/reference.md`
- Eklenti pazar yerleri: `claude plugin marketplace update` sonra `claude plugin list`
- Eklentiyle gelen üçüncü taraf beceri: `ekip/skills/find-skills/SKILL.md` ← `vercel-labs/skills` (`skills/find-skills/SKILL.md`), alındığı commit `d39719a` (1 Ocak 2027). Haftalık takipte `main` ile karşılaştır; değiştiyse aynen kopyala ve `KAYNAK.md` tablosunu güncelle. `skills` CLI'sinin alt komutları değiştiyse `ekip/hooks/sinir.mjs` → `beceriKurulumuMu` listesine bak (1.13.1 ve Node < 22.20'de gelen 1.5.18'e göre yazıldı; dökümün tamamı `sinir.test.ts` içinde).
- skills.sh denetim ucu (`/api/v1/skills/audit/<owner>%2F<repo>/<skill>`): belgelenmemiş, `skills` CLI kaynağından alındı. Son rapordaki "Denetim" sütunu hep "alınamadı" ya da "kayıt yok" yazıyorsa uç değişmiştir; gerçek yanıtı `curl` ile alıp `ekip.test.ts` denetim testlerini ve `denetimOzeti`ni güncelle (`KAYNAK.md` → Denetim).

- İş alanları (`ekip/hooks/alanlar.mjs`): Blender bağlayıcısı sunucu ya da araç adında "blender" aranarak, Magnific ve Canva `SERVISLER` tablosundaki araç adlarıyla
  tanınır. Bağlayıcı araç adını değiştirirse ilgili üye aracı sessizce alamaz: tabloyu oturumdaki güncel araç adlarıyla karşılaştır.

- Model çağrısına görüntü eklemek (`$.model.complete` içinde `messages`) bulut oturumunda kapalı ("a cloud session takes no messages", 2.1.358'de denendi) ve eski motorlarda yok.
  Görsel denetim bu yüzden ajanla yapılır: danışman PNG'yi kendi açar.

- Blender notu (`alanlar.mjs`) iki sürümde denendi: 4.0.2 ve 5.3.1 (`pip install bpy`, Python 3.13). Yeni ana sürüm çıkınca notun 1. maddesindeki API adlarını yeniden dene.

## Bekleyen fırsatlar (henüz uygulanmadı)
- ekip, KARAR: danışman (Fable) eforu 24 Aralık'ta kendiliğinden `medium` → `high` oldu. Model izcisi overview sayfasındaki "Default effort"
  satırını okuyor; o satır API varsayılanı (`high`), Claude Code'un Fable 5.2 varsayılanı ise `medium` (model-config belgesi). Eforun süreye ve
  kotaya etkisi ölçülmedi. Seçenek: izcinin talimatını Claude Code varsayılanına yönlendirmek ya da `high`ı bilinçli tutmak.
- ekip: `MODEL_PROFILI_VARSAYILAN` eskimiş (Opus/Sonnet 5.5; Fable $10/$50, güncel $8/$40). 28 Aralık'ta denendi, `ekip.test.ts` "sade mod"
  testi sabit `Opus 5\.5` beklediği için kırıldı, geri alındı. Uygulanırken bu beklenti de güncellenmeli; tarih, siteden okunan profilden
  (2026-12-24) yeni yazılmamalı, yoksa onu ezer. Canlı etkisi yok: saklanan profil 5.6 modellerini ve $8/$40'ı zaten içeriyor.
- `$.agent.limits()` ile eşzamanlı ajan sayısını plana yansıtmak (2.1.321–331). 2.1.349'da varsayılan üst sınır 20'den 64'e çıktı
  (4 GB ve altı bellekte 32); ekip sabit bir sayı varsayıyorsa bu uçtan okumak daha doğru olur.
- `$.agent.list()` `idle`/`waiting` durumlarıyla takılı ajan tespiti (2.1.289); şimdiki 8 dk sessizlik tahmini yerine
- Agent aracında `effort` parametresi: işçilere kademeye göre efor (2.1.292)
- `tool.call` (ekip proje sınırı) kancası hata verirse açık kalıyor (fail-open, bilinçli). Kapalı kalması için
  `.catch` ile ret eklemek güvenlik kararı: Yusuf'a sorulacak. `agent.offer`/`agent.spawn` için `.catch` gerekmez
  (hata olursa motor son `next` sonucunu kullanır, iki kez başlatmaz).
- Depo uzak adresi taşınmış: push "moved to https://github.com/Yhizal/Yhizal.git" diyor; `origin` güncellenmeli mi Yusuf'a sorulacak.
- Komut satırı 2.1.356 (sürüm notlarında 2.1.358 var): `npm i -g @anthropic-ai/claude-code` Yusuf'un kararı, acil değil. Testler 2.1.356 motoruyla koşar.
- ekip: `$.model.complete` isteğinde `schema` alanı ile plan/strateji JSON'unu yapılı almak; şimdiki `jsonAl` + "yalnız JSON" yeniden sorma
  yedek kalır. Sonuç alanının biçimi API tanımından okunup canlı motorda denenmeli (2.1.345 tanımında görüldü).
- ekip: `$.model.complete` `from` (2.1.339) ile danışmanın ardışık çağrılarını (plan → yeniden sorma → son rapor) önbellekli önekten
  sürdürmek; token tasarrufu sağlar ama danışman akışını değiştirir, Yusuf'la konuşulacak.
- İzlenecek: modların kodu artık JIT'siz çalışıyor (2.1.339), ağır hesap yavaşlar. ekip 150 ms, diff-disiplin 120 ms sayaçla çiziyor;
  arayüzde takılma görülürse aralıklar büyütülecek. Kurulu 2.1.332 motorunda ölçülemedi.
- ekip: `$.session.waitUntil` ile `claude -p` çıkışında son kontrolün bitmesini beklemek (2.1.333)
- ekip: `$.state.set(..., { lasts: "transcript" })` ile tur/koşu durumunun resume, fork ve sıkıştırmadan sağ çıkması (2.1.333)
- ekip: `$.ui.toast` `key`/`place` ile aynı ajanın bildirimlerini tek satırda yenilemek (2.1.333); panoda `overflowY="scroll"` ve çalışan `Progress` dönen imi (2.1.337)
- ekip: `session.stop` olayında `source`/`via` (2.1.335) ile "kullanıcı mı durdurdu" ayrımı; durdurulan tur için otomatik devamı kesmek
- ekip: iş akışında tek ajanı durdurma (2.1.333) "durdur" brifinde kullanılabilir mi, API'den bakılacak

## 2.1.354 – 2.1.358 sonucu (28 Aralık 2026)
- Kod değişikliği kalmadı; mod sürümleri aynı (ekip 0.44.2, diff-disiplin 0.10.1, kota-cubugu 0.6.3). Varsayılan model profili denendi, geri alındı
  (yukarıda). 2.1.355–2.1.357 notlarında yalnız "hata düzeltmeleri" yazıyor.
- Testler (2.1.356 motoru): `claude plugin test .` 143/143 geçti (ekip 118, diff-disiplin 13, kota-cubugu 12), `claude plugin validate .` üçünde geçti.
- Kod üzerinden denetlendi, değişiklik gerekmedi:
  - Opus 5.6 / Sonnet 5.6 varsayılan (2.1.354): ekip işçileri takma adla (`opus`, `sonnet`) başlatıyor, yeni modele kendiliğinden geçer.
  - `SubagentStop` değişikliğinin geri alınması ve `mcp_tool` kancalarının yeniden denemesi (2.1.354): modlarda bu kancalar yok.
- Yusuf'a iyi gelenler (iş gerektirmez): Windows'ta uzun Bash/PowerShell komutlarının reddi, göreli `Read` yasağında alt ajan Grep/Glob hatası,
  `/usage` Stats'ın 2–3 kat fazla göstermesi, masaüstünde Bash kancası varken diff'in görünmemesi (hepsi 2.1.354);
  Git Bash'te hedefi açık yazılmamış `rm`nin denetlenmesi (2.1.358, kurulu 2.1.356'da yok).
- Bağlayıcılar: Microsoft 365 (SharePoint araçlarıyla) artık bağlı. Kayıtta Sentry, Grafana Cloud ve IronFlock (endüstriyel IoT) bağlı değil; bağlanmadı.
- Eklentiler değişmedi: superpowers 7.0.2, design 1.2.0, cowork 0.2.2, next-steps 1.0.0. Pazar yerleri tazelendi (4), güncellenecek eklenti yok.

## 2.1.347 – 2.1.353 sonucu (21 Aralık 2026)
- kota-cubugu 0.6.3: ıskalama nedeni motorun `promptCache.lastMissCauses` alanından gelir (araçlar değişti, sistem istemi değişti, efor değişti,
  sunucu kaynaklı...); alan yoksa ya da neden tanınmıyorsa eski tahmin kalır. `missNedeni` saf işlevi + testi. Canlı oturumda gözle doğrulanmadı.
- Testler (2.1.346 motoru): `claude plugin test .` 143/143 geçti (ekip 118, diff-disiplin 13, kota-cubugu 12), `claude plugin validate .` üçünde geçti.
- Kod üzerinden denetlendi, değişiklik gerekmedi:
  - `ui.offer` artık istem önerisi üretilmeden önce de çalışıyor (2.1.348): üç modda `ui.offer` kancası yok.
  - `$.mcp.call` `{ asApp: true }` ve `structuredContent` düzeltmesi (2.1.353), `$.config.set` tema düzeltmesi (2.1.353): modlar bu uçları kullanmıyor.
  - Modların yükleme/yeniden yükleme satırları dökümde gösterilmiyor (2.1.347): iş gerektirmez, hata satırları yine görünür.
  - Beceri/komutlarda `$N` tek hane (2.1.347): modlarda `commands/` dosyası yok.
- Yusuf'a iyi gelenler (iş gerektirmez; kurulu 2.1.346'da YOK, masaüstü motorunda var): `claude plugin test` uzun raporda toplamı yitirmiyor (2.1.349),
  Windows'ta `src/*.ts` desenli Glob/Grep ve daha hızlı arama (2.1.352), antivirüs kilidinde döküm kaybı (2.1.352), durdurulan Monitor/`npm run`
  sonrası kalan süreçler (2.1.352), `/cost` danışman sonrası sahte ıskalama (2.1.347), alt ajanların `report*.md` yazamaması (2.1.347),
  durdurulan arka plan işinin yeniden başlaması (2.1.348), iş akışı ajanlarının kota sıfırlanınca baştan başlaması (2.1.352).
- İzlenecek:
  - `MEMORY.md` artık "aynen uyulacak talimat" olarak sunulmuyor (2.1.348); kesin kurallar `CLAUDE.md`'de olmalı. Yayın izni, sürüm günlüğü gibi
    bellekte duran kurallardan hangileri CLAUDE.md'ye taşınacak, Yusuf'un kararı.
  - Auto mod artık `permissions.deny` / `autoMode.soft_deny` kurallarını modele gösteriyor (2.1.353), özyinelemeli silmeyi ask kuralı olsa da durduruyor (2.1.352),
    Git Bash'te ev klasörünü silen `rm` reddediliyor (2.1.348): ekip işçilerinde ret artarsa kayıtlara bakılacak.
  - Pazar yeri güncellemesi klasördeki itilmemiş değişiklikleri siliyordu, artık `~/.claude/plugins/.trash` altına taşıyor (2.1.348); modlar
    `CLAUDE_CODE_PLUGIN_DIRS` ile ayrı klasörden yüklü, etkilenmez.
  - `claude plugin list`: pazar yerinden kurulu eski kopyalar (ekip 0.7.0, diff-disiplin 0.6.0, kota-cubugu 0.4.0 @yusuf-mods) devre dışı duruyor;
    kaldırılsın mı Yusuf'a sorulacak.
- Yeni, eklenti/bağlayıcı tarafı: MCP sunucularından beceri genel kullanımda (2.1.353), MCP olay aboneliği beta (2.1.349), yerleşik "Claude Platform"
  eklentisi (2.1.349, yalnız terminal). Kurulmadı/bağlanmadı.
- Eklentiler değişmedi: superpowers 7.0.2, design 1.2.0, cowork 0.2.2, next-steps 1.0.0. Pazar yerleri tazelendi (4), güncellenecek eklenti yok.

## 2.1.339 – 2.1.346 sonucu (14 Aralık 2026)
- Kod değişikliği yapılmadı; mod sürümleri aynı (ekip 0.42.2, diff-disiplin 0.8.1, kota-cubugu 0.5.0).
  Üç modda `claude plugin test .` 139/139 geçti (ekip 116, diff-disiplin 12, kota-cubugu 11), `claude plugin validate .` üçünde geçti (2.1.332 motoru).
- Kod üzerinden denetlendi, değişiklik gerekmedi:
  - `$.model.complete` yeni alanlar (`promptMessages`, `tools`, `from`; 2.1.339): ekip'in `{ model, system, prompt, maxTokens, timeoutMs, effort }`
    isteği 2.1.345 tanımında aynen geçerli.
  - Auto mod, beceri/komut/ajan kancalarının onayını yok sayıyor (2.1.345): modlar onay vermiyor (`tool.judge`/`tool.check` yok).
  - Windows Bash ters eğik çizgi değişikliği ve çizgiyi ikileyen `PreToolUse` kancasının reddi (2.1.340–341): modlarda komut yeniden yazan kanca yok.
  - `claude plugin validate` `bin/` notu (2.1.346): modlarda `bin/` yok.
- Yusuf'a iyi gelenler (iş gerektirmez): zamanlanmış görevde alt ajanın bütün görevi üstlenmesi (2.1.345), Sonnet 5.5/Haiku 5.5'te auto mod retleri (2.1.341),
  uykudan uyanınca alt ajan/iş akışı hatası (2.1.345), Monitor başlatan alt ajanın sonuçsuz bitmesi (2.1.346), mod kutularının uyarıları örtmesi (2.1.346),
  PowerShell 5.1'de boruya verilen betiğin ilk komutunu yitirmesi (2.1.346), CRLF dosyada Grep (2.1.346), eklentilerin daha hızlı yüklenmesi (2.1.341).
  Bunların hepsi kurulu 2.1.332 komut satırında YOK; masaüstü uygulamasının kendi motoru (API tanımı 2.1.345) daha yeni.
- İzlenecek: yerel pazar klasöründen yüklenen eklentide düzenleme default/accept-edits modunda soruyor (2.1.339); modlar `CLAUDE_CODE_PLUGIN_DIRS`
  ile yüklü, bu taramada soru çıkmadı. Accept-edits modu her `mv` için soruyor (2.1.340): ekip işçilerinde takılma olursa kayıtlara bakılacak.
- Eklentiler değişmedi: superpowers 7.0.2, design 1.2.0, cowork 0.2.2, next-steps 1.0.0. Pazar yerleri tazelendi (4), güncellenecek eklenti yok.

## 2.1.333 – 2.1.337 sonucu (7 Aralık 2026)
- kota-cubugu 0.5.0: önbellek geri sayımı motorun `promptCache` ölçümünü (gerçek bitiş anı ve 5dk/1sa süresi) kullanır;
  alan yoksa (2.1.332 ve öncesi) eski tahmin aynen çalışır. `cacheDuzelt` saf işlevi + testi. Canlı motorda (2.1.333+) gözle doğrulanmadı.
- Kod üzerinden denetlendi, değişiklik gerekmedi:
  - `session.state` / `session.load` olayları `*` ve `session.*` dinleyenlere de gider (2.1.333): üç modda böyle kanca yok.
  - `/compact` çıktısı `compaction` kapısından gelir (2.1.333): modlar kapıya göre eşleştirmiyor.
  - `session.start` iki kez duyulabilir (2.1.334): üç modun kancası sayaçları iptal edip yeniden kuruyor, tekrar çalışmaya dayanıklı.
  - `$.agent.spawn` `cwd` artık uygulanıyor (2.1.333): ekip `cwd` göndermiyor.
  - `next.origin` yeni alanlar (2.1.333): testler origin'i birebir karşılaştırmıyor.
- Yusuf'a iyi gelenler (iş gerektirmez): mod düğmelerinde kaybolan tıklama (2.1.337), tam ekranda ikinci tıklama gereği (2.1.336),
  mod çizen oturumda `/export` takılması (2.1.334), Windows Git Bash'te uzun komutun kesilmesi (2.1.335–337), Code Mode düzeltmeleri (2.1.334).
- İzlenecek: auto mod daha çok Bash/PowerShell komutunu denetliyor (2.1.336); ekip işçilerinde ret artarsa kayıtlar incelenecek.
- Eklentiler değişmedi: superpowers 7.0.2, design 1.2.0, cowork 0.2.2, next-steps 1.0.0. Pazar yerleri tazelendi (4), güncellenecek eklenti yok.

## 30 Kasım 2026 taraması (yeni sürüm yok)
- Claude Code 2.1.332 hâlâ en güncel; eklentiler güncel (superpowers 7.0.2, design 1.2.0, cowork 0.2.2, next-steps 1.0.0).
- ekip 0.40.0: son kontrol sonucu `$.ui.notify` ile masaüstü bildirimi olarak da gider.
  Not: `$.ui.notify?.()` biçimi doğrulayıcıdan geçmez (`$` her zaman doğrudan çağrılmalı); try/catch ile sarıldı.

## 2.1.331 – 2.1.332 sonucu (25 Kasım 2026)
- ekip 0.36.0: tasarım üyelerine oturuma bağlı Figma okuma/aktarma araçları ve Claude Design (DesignSync) veriliyor (`tasarimAraclari`, `$.tool.list()`).
- İzin denetimi ("no verdict") sorunu: 9–25 Kasım kayıtlarında eklentinin doğrudan başlattığı 36 ekip ajanı var, ana modele devir 0.
  2.1.321 sonrası görülmedi; `tool.judge` kancası EKLENMEDİ, devir mekanizması yedek olarak duruyor.
- Resmi "önerilen efor" yok; Fable 5.2 / Opus 5.5 / Sonnet 5.5 / Haiku 5.5 varsayılanı `medium` (model-config belgesi). Danışman medium'da.

## 2.1.307 – 2.1.330 sonucu (23 Kasım 2026)
- ekip: kota hatasında (2.1.327, `error: "rate_limit"` / 429) danışman Opus'a geçmiyor.
- Üç mod: `engines["claude-code"]` alanı (2.1.323).
- Değişmesi gerekmeyenler: `turn.step` takma ad düzeltmesi (2.1.309), modların `$.tool.call`
  izin istemsiz (2.1.321), `$.session.usage()` artık mod model çağrılarını da sayıyor (2.1.325).
- Belirsiz, izlenecek: Code Mode açıkken diff-disiplin'in Write engeli betik içi yazmaları yakalıyor mu.
