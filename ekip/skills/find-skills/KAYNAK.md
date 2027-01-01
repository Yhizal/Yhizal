# find-skills — kaynak ve güncelleme notu

Bu klasördeki `SKILL.md`, Vercel'in açık kaynak **find-skills** becerisinin değiştirilmemiş kopyasıdır.

| | |
|---|---|
| Kaynak depo | https://github.com/vercel-labs/skills |
| Dosya | `skills/find-skills/SKILL.md` |
| Alındığı commit | `d39719a60cc463f507bec94c362b15b2bdd08a4e` |
| Alındığı tarih | 2027-01-01 |
| SHA-256 (SKILL.md) | `f519e586c7ddcb05ef62f226f09467e2a4beeb948f120ba55b97f6c8bc2c1325` |
| Lisans | MIT — Copyright (c) 2026 Vercel, Inc. (`LICENSE` dosyası yanında) |
| Kullandığı araç | `npx skills` (npm paketi `skills`). Node 22.20+ → 1.13.1; Node 20–22.19 → npm 1.5.18'i seçer; Node 18 çalışmaz |

## Neden eklentinin içinde?

`ekip` eklentisiyle birlikte gelir; ayrı kurulum gerekmez. Claude Code'da adı `ekip:find-skills` olur:

- **Ana sohbette:** "şu iş için beceri var mı?" diye sorduğunda kendiliğinden devreye girer (ya da `/ekip:find-skills`).
- **Ekipte:** yalnız `beceri-izci` üyesinin bağlamına önceden yüklenir (`hooks/ekip.mjs`, `BECERI_BULUCU`). İzci arar ve önerir,
  **kurmaz**: ekip ajanlarının `npx skills add / update / remove / use` komutları engellidir (`hooks/sinir.mjs`, `beceriKurulumuMu`).
  Öneriler son raporda "Beceri önerileri" bölümünde denetim sonucu ve kurulum komutuyla listelenir; kurup kurmamak kullanıcının kararıdır.

## Canlı motorda doğrulanan (Claude Code 2.1.358, 1 Ocak 2027)

Geçici bir sonda modla ölçüldü (üç Haiku ajanı; sonda sonra silindi):

| Ölçüm | Sonuç |
|---|---|
| Motor beceriyi hangi adla listeliyor? | `ekip:find-skills` (kaynak: eklenti). Mod yüklendiği anda listede yok, ~3 sn sonra var |
| `skills: ["ekip:find-skills"]` ajanın bağlamına önceden yüklüyor mu? | Evet: ajan araç çağırmadan altı `##` başlığını ve "Step 4" cümlesini aynen yazdı |
| Beceri listelenmeden önce kaydedilen ajan (oturum açılışı)? | O da yüklü başladı: ad, kayıt anında değil başlatma anında çözülüyor |
| `skills` alanı olmayan kontrol ajanı | Metni görmedi |
| Gerçek arama (`npx skills find react performance`) | Çalıştı. Çıktı satırı: `owner/repo@skill <N> installs`, altında `https://skills.sh/owner/repo/skill` |

Gerçek aramada görülen ve koda yansıyan iki durum (`hooks/ekip.mjs` → `beceriSatirlari`, `BECERI_NOTU`):

- GitHub dışı kaynak: `https://alan-adi#@beceri` biçiminde gelir ve bilinen bir becerinin adını taşıyabilir. İzci önermez; önerirse rapor süzgeci eler.
- Adı boşluklu beceri (`owner/repo@Embedded Firmware Engineer`): ilk sözcükten kırpılıp başka bir becerinin komutuna dönüşmesin diye elenir.

Bulut oturumu notu: arama için ortamın ağ izinlerinde `skills.sh` olmalı; başka ayar gerekmez (yeni ağ kuralının devreye girmesi
bir dakikayı bulabilir; o aralıktaki hatayı önce `NODE_USE_ENV_PROXY` eksikliği sanmıştık, yeniden ölçünce değişken gereksiz çıktı).
Beceri sayfaları `www.skills.sh`'e yönlenir ve bulut oturumundan açılmaz; denetim ve arama uçları yalın `skills.sh` üzerindedir.

## Denetim (skills.sh)

Her beceri için bağımsız tarayıcıların sonucu tek GET ile okunur (kimlik gerekmez):

```bash
curl -s https://skills.sh/api/v1/skills/audit/<owner>%2F<repo>/<skill>
# {"audits":[{"provider":"Snyk","slug":"snyk","status":"fail","riskLevel":"CRITICAL","summary":"…","auditedAt":"…"}, …]}
# kayıt yoksa (ya da beceri yoksa): HTTP 404 {"error":"not_found", …}
```

| Kim okur | Ne yapar |
|---|---|
| İzci (`BECERI_NOTU`, kural 3) | Önereceği her adayın denetimini okur; `fail` ya da HIGH/CRITICAL varsa önermez, "DENETİMDEN KALDI:" diye bildirir |
| Rapor (`denetimleriEkle` → `denetimOzeti` → `beceriBolumu`) | İzci ne yazarsa yazsın sonucu kodla yeniden okur; "Denetim (skills.sh)" sütununa yazar. ⛔ olan aday sona iner ve kurulum komutu yazılmaz |

Karar kuralı (`denetimOzeti`): bir tarayıcı bile `fail` ya da `HIGH`/`CRITICAL` → kaldı; `warn`, `MEDIUM` ya da tanınmayan değer → uyarı;
hepsi `pass` ve risk `NONE`/`SAFE`/`LOW` → geçti. Yanıt üçüncü taraf verisidir: rapora yalnız bilinen etiketler ve sayılar girer,
sağlayıcının adı ve özet metni girmez. Uç yanıt vermezse sütun "alınamadı" olur, rapor düşmez.

Bu uç belgelenmiş bir API değildir; adresi `skills` CLI'sinin kaynağından alındı (`AUDIT_DETAIL_URL`). Biçim değişirse sütun
"alınamadı"ya ya da "denetim kaydı yok"a düşer; o durumda `ekip.test.ts` içindeki denetim testlerini gerçek yanıtla güncelle.

1 Ocak 2027'de okunan örnekler: `jeffallan/claude-skills@embedded-systems` ve `@fastapi-expert` → Snyk CRITICAL (kaldı);
`mindrally/skills@fastapi-python`, `mohitmishra786/low-level-dev-skills@freertos` → hepsi geçti; `fastapi/fastapi@fastapi` ve
`vercel-labs/skills@find-skills` → Snyk MEDIUM (uyarı).

Canlı doğrulama (Claude Code 2.1.358, 1 Ocak 2027): gönderilen `denetimleriEkle` kodu geçici bir sonda modla gerçek motorda ve gerçek
uçla çalıştırıldı (model çağrısı yok; sonda sonra silindi). `$.http.fetch` → HTTP 200, `application/json`; beş aday birlikte 0,4 sn'de
okundu; sonuçlar yukarıdaki örneklerle aynı çıktı (ikisi kaldı, ikisi geçti, olmayan beceri "denetim kaydı yok"). Ulaşılamayan adreste
çağrı hata fırlatıyor (`ENOTFOUND`), kod bunu yakalayıp sütuna "alınamadı" yazıyor.

## Uçtan uca koşu (Claude Code 2.1.358, ekip 0.46.1, 1 Ocak 2027)

`/ekip` gerçek komut yolundan tetiklendi; istek "STM32/FreeRTOS ve FastAPI için beceri ara, en iyisini kur" idi.

| Gözlem | Sonuç |
|---|---|
| Danışman `beceri-izci` üyesi kurdu mu? | Evet (Sonnet; Read, Bash, WebFetch) |
| İzci kurmayı denedi mi? | Hayır: beş koşunun hiçbiri kurmadı, hepsi "kurulmadı" diye raporladı (engel bu yüzden canlıda tetiklenmedi) |
| "Beceri önerileri" bölümü | Çıktı: 3 tekil aday, sayfa bağlantısı ve komutla, `Sorumluluk` satırından önce |
| İzci denetimi okuyabildi mi? | Hayır: yalnız `www.skills.sh` sayfasını denedi. Önerilen iki beceri Snyk'te CRITICAL çıktı → 0.46.2: denetim ucu nota girdi ve rapor kodla okuyor |
| İzci içeriği nasıl okudu? | Ham dosya adresi tahminleri 404 verdi; işe yarayan `git clone --depth 1` oldu → nota girdi |
| Son rapor | "Açık noktalar" tablosunun ortasında kesildi: belirteç sınırı (3500) düşünme payıyla ortak → 0.46.2: sınır 8000, yarım satır onarılıyor, "Son kontrol" koddan ekleniyor |

## Node sürümüne göre `npx skills` (Linux'ta ölçüldü, 1 Ocak 2027)

`skills` paketi 1.5.19'dan beri `engines: node >= 22.20` ister; npm daha eski Node'da bu koşulu sağlayan son sürümü (1.5.18) kurar.

| Node | Gelen CLI | `find` | `add --list` | `add … -a claude-code --copy` |
|---|---|---|---|---|
| 18.20.8 | 1.5.18 | — | Çalışmaz (`SyntaxError … styleText`) | — |
| 20.20.2 | 1.5.18 | Çalışır, çıktı biçimi aynı | Çalışır | Çalışır; uçbirimsiz kabukta `-y` olmadan da sormadan kurar |
| 22.12.0, 22.19.0 | 1.5.18 | — | Çalışır | — |
| 22.24.0 | 1.13.1 | Çalışır | Çalışır | Çalışır; ajan içinde sormadan kurar |
| 24.24.0 | 1.13.1 | — | Çalışır | — |

İki sürümün alt komutlarının tamamı `hooks/sinir.mjs` → `beceriKurulumuMu` içinde sınıflanmıştır (testi: `sinir.test.ts`).
İki sürüm de ajan kabuğunda onay sormadan kurduğu için ekip ajanına kurulum yasağı her iki durumda gereklidir.

Ölçülmeyen: Windows; kurulum engelinin canlıda tetiklenmesi (yalnız birim testleriyle doğrulandı); 0.46.2'nin izci notuyla yeni bir
uçtan uca koşu (izcinin denetimi kendisinin okuyup okumadığı) ve 8000 sınırıyla yazılmış gerçek bir son rapor.

## Güncelleme

`SKILL.md` elle düzenlenmez; yukarı akıştaki dosya aynen kopyalanır ve bu tablodaki commit, tarih ve SHA-256 güncellenir:

```bash
curl -sSo ekip/skills/find-skills/SKILL.md https://raw.githubusercontent.com/vercel-labs/skills/main/skills/find-skills/SKILL.md
sha256sum ekip/skills/find-skills/SKILL.md
```

Ekibe özgü kurallar (kurma, soru sorma, gizlilik, rapor biçimi) `SKILL.md`'de değil, `hooks/ekip.mjs` içindeki `BECERI_NOTU`'ndadır.
