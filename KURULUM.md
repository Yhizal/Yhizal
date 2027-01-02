# yusuf-mods: kurulum

Üç Claude Code modu: **ekip** (ajan ekibi paneli), **diff-disiplin** (yalnız diff + iş tahmini + CubeMX koruması), **kota-cubugu** (kota ve önbellek çubuğu).

## Başka bir bilgisayar (Windows / macOS / Linux)

```bash
claude plugin marketplace add Yhizal/Yhizal
claude plugin install ekip@yusuf-mods
claude plugin install diff-disiplin@yusuf-mods
claude plugin install kota-cubugu@yusuf-mods
```

Kurulumdan sonra Claude Code'u (ya da Desktop'u) yeniden başlat. Güncellemek için:

```bash
claude plugin marketplace update yusuf-mods
claude plugin update ekip@yusuf-mods
claude plugin update diff-disiplin@yusuf-mods
claude plugin update kota-cubugu@yusuf-mods
```

Depo herkese açık olduğu için giriş yapmak gerekmez. Eklentiler kullanıcı hesabına ait ayarlara kurulur; her bilgisayarda bir kez yapılır.

## CubeMX koruması (diff-disiplin)

STM32CubeMX kodu yeniden üretince yalnız kendi ürettiği `USER CODE` bloklarının içini korur: blok dışına yazılan kod silinir, değiştirilen üretilmiş satır `.ioc` ayarına döner. `diff-disiplin` bunu Claude yazarken denetler:

| Claude ne yapıyor | Ne olur |
|---|---|
| Edit ya da Write ile blok dışına yazıyor, üretilmiş satırı değiştiriyor | Yazılmadan durdurulur. Claude'a doğru blok (adı ve satırı) ya da "bunu CubeMX'te değiştir" söylenir |
| Aynısını Bash / PowerShell komutuyla (sed, betik) yapıyor | Önceden durdurulamaz; komut bitince fark edilir ve Claude'a geri alması söylenir |
| Blok içine yazıyor, blok dışında kalmış kodu bloğa taşıyor, boşluk ya da girinti değiştiriyor | Serbest |
| `.ioc`'ta "Keep User Code when re-generating" kapalıyken yazıyor | Bir kez uyarılır: bu ayarla CubeMX blok içini de siler |

- **Ne zaman devrede:** dosyada `USER CODE` blokları, üst klasörlerden birinde `.ioc` varsa ve dosya `.mxproject` listesindeyse (CubeMX'in gerçekten ürettiği dosyalar). Ayar gerekmez; başka projelere etkisi yoktur.
- **Kapat / aç:** `/diffmod cubemx` yalnız o projede ve kalıcıdır. `/diffmod` diff disiplininin tamamını kapatır, koruma da durur.
- **Görmediği durum:** komutta adı geçmeyen dosya (ör. yolu bir Python dosyasının içinde yazılı betik).

## Beceri arama (find-skills)

`ekip` eklentisi, Vercel'in açık kaynak **find-skills** becerisini içinde getirir (`ekip:find-skills`; ayrı kurulum yok). Beceri, açık beceri dizininde (skills.sh) `npx skills find` ile arama yapar.

| Nerede | Nasıl kullanılır | Kim kurar |
|---|---|---|
| Ana sohbet | "React performansı için beceri var mı?" diye sor (ya da `/ekip:find-skills`) | Sen onaylarsan ana oturum kurar |
| Ekip (`/ekip …`) | Hedefe "uygun beceri varsa bul" ekle; danışman ekibe bir `beceri-izci` üyesi koyar | Kimse: izci yalnız arar ve önerir |

Ekip ajanları beceri **kuramaz** (`npx skills add / update / remove / use` engellidir): beceri, ajanın tüm yetkileriyle çalışan üçüncü taraf talimatıdır ve `skills` komutu ajan içinde çalıştığını algılayınca onay sormadan kurar. İzcinin bulduğu adaylar son raporda **Beceri önerileri** bölümünde, inceleme bağlantısı, denetim sonucu ve kurulum komutuyla listelenir. Denetim sütunu skills.sh'teki bağımsız tarayıcıların (Gen, Socket, Snyk, Runlayer, ZeroLeaks) sonucudur ve rapor yazılırken kodla okunur: ✅ hepsi geçti, ⚠️ uyarı var, ⛔ en az biri "fail" ya da HIGH/CRITICAL dedi, ❔ okunamadı ya da kayıt yok. ⛔ olan aday için kurulum komutu yazılmaz; sayfasındaki ayrıntıyı okumadan kurma. Beğendiğini proje klasöründe kendin kur:

```bash
npx skills add <owner/repo@skill> -a claude-code --copy
```

Gerekenler: Node.js 20 ya da üstü (`node --version`) ve skills.sh ile github.com'a internet erişimi. Node 22.20+ ise güncel araç (skills 1.13.1) gelir; Node 20–22.19'da npm kendiliğinden eski sürümü (1.5.18) seçer, arama ve kurulum onda da çalışır. Node 18'de çalışmaz (`SyntaxError … styleText`). Bulut oturumlarında ek olarak ortamın ağ izinlerinde `skills.sh` olmalı (izin eklendikten sonra devreye girmesi bir dakikayı bulabilir); başka ayar gerekmez. Becerinin kaynağı ve güncelleme adımı: `ekip/skills/find-skills/KAYNAK.md`.

## Claude web (claude.ai/code, bulut oturumları)

Bulut oturumları kendi ortamında çalışır; senin yerel ayarlarını görmez. Eklentiyi bir projede kullanmak için o projenin deposuna `.claude/settings.json` ekle:

```json
{
  "extraKnownMarketplaces": {
    "yusuf-mods": { "source": { "source": "github", "repo": "Yhizal/Yhizal" } }
  },
  "enabledPlugins": {
    "ekip@yusuf-mods": true,
    "diff-disiplin@yusuf-mods": true,
    "kota-cubugu@yusuf-mods": true
  }
}
```

Not: paneller ve çubuklar uygulama arayüzü hook'ları kullanır. Web oturumunda hangilerinin çizildiği oraya göre değişir; `ekip` kararları ve `diff-disiplin` kuralı arayüzden bağımsız çalışır.

## Canlı geliştirme (yalnız geliştirme bilgisayarı)

Depoyu klonla ve klasörleri izle; dosya değişince mod yeniden yüklenir, yeniden başlatma gerekmez:

```bash
git clone https://github.com/Yhizal/Yhizal.git yusuf-mods
```

`~/.claude/settings.json` içinde:

```json
{ "env": {
    "CLAUDE_CODE_PLUGIN_DIRS": "/yol/yusuf-mods/ekip;/yol/yusuf-mods/diff-disiplin;/yol/yusuf-mods/kota-cubugu",
    "CLAUDE_CODE_PLUGIN_DIR_WATCH": "1" } }
```

Aynı eklentiyi hem pazar yerinden hem klasörden yükleme: pazar yeri kopyasını `enabledPlugins` içinde `false` yap.
