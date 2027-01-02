# yusuf-mods: kurulum

Üç Claude Code modu: **ekip** (ajan ekibi paneli), **diff-disiplin** (yalnız diff + iş tahmini), **kota-cubugu** (kota ve önbellek çubuğu).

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

Güncellemeden sonra bilgisayardaki açık oturuma `/reload-plugins` yaz: yeni sürüm o oturumda devreye girer, süren iş (render, sunucu) kapanmaz. "Beklemede" derse `/reload-plugins --force`.

Telefondan bu komut yalnız terminalde açılmış oturumda çalışır. Desktop oturumunda yeni sürüm, o oturum yeniden açılınca ya da aynı klasörde yeni oturum açınca gelir.

Depo herkese açık olduğu için giriş yapmak gerekmez. Eklentiler kullanıcı hesabına ait ayarlara kurulur; her bilgisayarda bir kez yapılır.

## Video, Blender ve AR-GE işleri

Ekip bu üç işi istekten anlar; ayrı komut yok. `/ekip` ile ne istediğini yaz:

| İş | Örnek istek | Bilgisayarda gereken (bir kez) |
|---|---|---|
| 3B model, animasyon | `/ekip mesnet izolatörünün 5 saniyelik dönen animasyonunu Blender ile yap` | `winget install -e --id BlenderFoundation.Blender` |
| Video | `/ekip şu ekran kaydından 60 saniyelik Türkçe altyazılı tanıtım videosu çıkar` | `winget install -e --id Gyan.FFmpeg` |
| AR-GE | `/ekip XLPE ve EPR kablo ek malzemesini karşılaştır, kaynaklı rapor ve hesap ver` | yok |

Kurulumdan sonra Claude'u yeniden başlat: açık pencere yeni programı görmez. Telefondan (bulut oturumunda) çalışırken kurulum gerekmez: ekip Blender'ın resmî `bpy` paketini ve ffmpeg'i kendisi kurar.

- **Kalite denetimi:** üye çıkan kareyi açıp bakar ve en çok üç turda düzeltir; son kontrolde danışman aynı kareye kendi bakar (kota azken de), beğenmezse geri gönderir.
- **Uydurma değer yok:** istemediğin anma değeri (kV, kN), marka ya da logo görüntüye yazılmaz; etikette istiyorsan değeri istekte ver.
- **Uzun render ya da dolu makine:** toplam 30 dakikayı aşacaksa, başka render/Docker işi sürüyorsa ya da boş bellek 4 GB'tan azsa ekip render başlatmaz ve çalışanı durdurmaz; hazır komutu, tahmini süreyi ve nedeni raporda verir.
- **Kredi harcayan servisler:** Magnific ve Canva bağlı olsa da kapalı durur. Kullanmak için isteğe adını yaz: "Magnific ile …".
- **Blender bağlayıcısı şart değil:** ekip Blender'ı komut satırından sürer. Bağlayıcı yalnız *açık duran* Blender penceresinde çalışmak için gerekir (resmî olanı Blender 5.1 ve üstünü ister); bağlıysa araçları kendiliğinden Blender üyesine verilir.
- **Remotion** yalnız projede zaten varsa kullanılır: dört ve daha fazla çalışanı olan şirkette ücretli lisans ister.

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
