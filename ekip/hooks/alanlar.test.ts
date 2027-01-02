// İş alanları: Blender/3B, video ve AR-GE. Saf kurallar + motor üzerinde uçtan uca senaryolar.
import { test, expect, mock } from 'claude-code/testing'
import { ALANLAR, ALAN_PLAN, alanSec, alanAraclari, aracSatiri, kontrolNotu, bakilanKareler, GORSEL_DEGER } from './alanlar.mjs'
import { ROLLER, SABLON_EKIPLER, VARSAYILAN_EKIP, varsayilanTur, spec, planDogrula, sonKontrolPrompt, otoDevamKarari, kosuAlanlari, turAdimi, arayuzUyesiMi, devamHedefi, kararOku } from './ekip.mjs'
import { projeProfili } from './kurallar.mjs'

// ── Saf kurallar ──
test('alanSec: danışmanın yazdığı alan esas; yazmadıysa üyenin kendi metninden; boş yazdıysa alan yok', () => {
  for (const [v, a] of [['blender', 'blender'], ['BLENDER', 'blender'], ['VIDEO', 'video'], ['3B', 'blender'], ['3d', 'blender'], ['video', 'video'], ['Video', 'video'], ['arge', 'arge'], ['AR-GE', 'arge'], ['ar-ge', 'arge'], ['kod', ''], ['', '']] as const)
    expect(alanSec(v, 'x')).toBe(a)
  expect(alanSec('', 'Blender sahnesini kurar')).toBe('')                                // açıkça boş: metne bakılmaz
  expect(alanSec(undefined, 'sahne-kurucu Sahneyi bpy ile kurar')).toBe('blender')
  expect(alanSec(undefined, 'sahne-kurucu trafo.blend dosyasını düzeltir')).toBe('blender')
  expect(alanSec(undefined, 'kurgucu ffmpeg ile sahneleri birleştirir')).toBe('video')
  expect(alanSec(undefined, 'tanitim Ürün tanıtım videosunu üretir')).toBe('video')
  for (const t of ['arayuz Platforma video oynatıcı bileşeni ekler', 'surucu Video kartı sürücü sorununu inceler', 'python-gelistirici Python aracını geliştirir', 'ar-ge-platformu AR-GE Takip Platformu listesini düzeltir', 'arayuz React render hatasını düzeltir', null])
    expect(alanSec(undefined, t as never)).toBe('')
})

test('plan: alanı olan üyeye çalışma biçimi, gereken araçlar ve daha uzun adım sınırı eklenir; alanı olmayan üye aynı kalır', () => {
  const p: any = planDogrula({ ad: 'E', uyeler: [
    { ad: 'sahne', alan: 'blender', model: 'opus', aciklama: 'a', talimat: 't', araclar: ['Write'], gorev: 'İzolatör modelini kur', bitis_olcutu: 'kare' },
    { ad: 'kurgu', alan: 'video', model: 'sonnet', aciklama: 'a', talimat: 't', araclar: [], gorev: 'Sahneleri birleştir', bagimli: 'sahne' },
    { ad: 'kaynak', alan: 'arge', model: 'opus', aciklama: 'a', talimat: 't', gorev: 'Yağ türlerini karşılaştır' },
    { ad: 'api', alan: '', model: 'sonnet', aciklama: 'a', talimat: 't', araclar: ['Read', 'Edit'], gorev: 'Alan ekle' },
  ] })
  const [sahne, kurgu, kaynak, api] = p.uyeler
  for (const t of ['Read', 'Glob', 'Edit', 'Write', 'Bash']) { expect(sahne.tools).toContain(t); expect(kurgu.tools).toContain(t) }
  for (const t of ['Read', 'Write', 'Bash', 'WebSearch', 'WebFetch']) expect(kaynak.tools).toContain(t)
  expect([sahne.alan, kurgu.alan, kaynak.alan, api.alan]).toEqual(['blender', 'video', 'arge', undefined])
  expect([sahne.maxTurns, kurgu.maxTurns, kaynak.maxTurns, api.maxTurns]).toEqual([40, 40, 40, 30])
  expect(sahne.prompt.split(ALANLAR.blender.not).length).toBe(2)                         // tam bir kez
  expect(kurgu.prompt).toContain(ALANLAR.video.not)
  expect(kaynak.prompt).toContain(ALANLAR.arge.not)
  for (const a of Object.values(ALANLAR) as any[]) expect(api.prompt).not.toContain(a.not)
  expect(api.tools).toEqual(['Read', 'Edit'])
  expect(sahne.permissionMode).toBe('acceptEdits')
})

test('çalışma biçimleri: bak–düzelt kanıtı, render süresi ve kaynak kuralı yazılı; kısa', () => {
  for (const a of ['blender', 'video'] as const) {
    expect(ALANLAR[a].gorsel).toBe(true)
    expect(ALANLAR[a].not).toMatch(/Read ile AÇ/)
    expect(ALANLAR[a].not).toMatch(/BAKILDI: <tam yol>[\s\S]*silme/)                         // son kontrolde danışman aynı kareyi açar
  }
  expect(ALANLAR.blender.not).toMatch(/blender -b -P/)
  expect(ALANLAR.blender.not).toMatch(/timeout 600000/)                                   // araç çağrısı öntanımlı 2 dk'da kesilir
  expect(ALANLAR.blender.not).toMatch(/UZUN RENDER:/)
  // kullanıcının dizüstünde film çizimi ve Docker aynı belleği paylaşıyor (boş 89 MB): ekip üstüne render açmamalı, çalışanı da durdurmamalı
  expect(ALANLAR.blender.not).toMatch(/başka render[^.]*Docker[^.]*boş bellek[^.]*başlatma[^.]*durdurma[\s\S]*UZUN RENDER:[^"]*<neden>/)
  expect(ALANLAR.blender.not).toMatch(/pip install bpy/)                                  // bulut/Linux: apt'taki 4.0.2 gürültü gidericisiz, pip'teki güncel ve gidericili (denendi)
  expect(ALANLAR.blender.not).toMatch(/channelbags[\s\S]*set_sharp_from_angle/)            // Blender 5.x'te kalkan iki API (5.3.1'de denendi)
  for (const a of ['blender', 'video'] as const) expect(ALANLAR[a].not).toMatch(/istekte olmayan teknik değer/)   // canlı koşuda üye etikete uydurma "36 kV 8 kN" yazdı
  expect(ALANLAR.video.not).toMatch(/yuv420p/)
  expect(ALANLAR.video.not).toMatch(/printf '%s'/)                                        // sondaki satır sonunu truncate ile kesmeye kalkmasın: güvenlik sınırı durdurur
  expect(ALANLAR.arge.gorsel).toBeFalsy()
  expect(ALANLAR.arge.not).toMatch(/DOĞRULANMADI/)
  for (const a of Object.values(ALANLAR) as any[]) expect(a.not.length).toBeLessThan(2000)   // her üyede sistem talimatına girer: token
  expect(ALAN_PLAN.length).toBeLessThan(1500)
  for (const a of Object.keys(ALANLAR)) expect(ALAN_PLAN).toContain(`"${a}"`)
})

test('hazır roller ve ekipler: üç alan rolü aynı çalışma biçimini taşır; iç işaret ajan tanımına sızmaz', () => {
  for (const [rol, alan] of [['blender-uzmani', 'blender'], ['video-uretici', 'video'], ['arge-arastirmaci', 'arge']] as const) {
    expect((ROLLER as any)[rol].alan).toBe(alan)
    const s: any = spec(rol)
    expect(s.prompt).toContain((ALANLAR as any)[alan].not)
    expect(s.alan).toBeUndefined()
    expect(s.maxTurns).toBe(40)
  }
  const ekip = (ad: string) => (SABLON_EKIPLER as any[]).find(x => x.ad === ad)
  expect(ekip('Video ve 3B ekibi').uyeler).toEqual(['danisman', 'blender-uzmani', 'video-uretici', 'hizli-isci', 'hafif-isci'])
  expect(ekip('AR-GE ekibi').uyeler).toContain('arge-arastirmaci')
  for (const ad of Object.values(VARSAYILAN_EKIP)) expect(ekip(ad as string)).toBeDefined()
})

test('proje türü: .blend ya da Remotion projesinde video/3B ekibi; firmware ve yazılım eskisi gibi', () => {
  expect(varsayilanTur(['trafo.blend', 'dokular', 'README.md'])).toBe('video')
  expect(varsayilanTur(['remotion.config.ts', 'package.json'])).toBe('video')
  expect(varsayilanTur(['Kart.ioc', 'kutu.blend'])).toBe('firmware')
  expect(varsayilanTur(['backend', 'frontend', 'package.json'])).toBe('yazilim')
  expect(varsayilanTur([])).toBe('yazilim')
  expect(projeProfili([{ yol: 'trafo.blend' }, { yol: 'cikti/tanitim.mp4' }]).ozet).toMatch(/3B\/video 2/)
})

const ad = (o: string, ...x: string[]) => x.map(n => ({ name: `mcp__${o}__${n}`, description: '', mcp: true }))
const MAGNIFIC = ad('737da3e9-1111', 'magnific_start', 'simulate_cost', 'video_generate', 'video_models_list', 'creations_wait', 'trash_purge', 'projects_share', 'audio_tts')
const CANVA = ad('claude_ai_Canva', 'create-video', 'get-video-generation-status', 'export-design', 'comment-on-design', 'create-design-from-brand-template')

test('alan araçları: Blender bağlayıcısı sunucu adından ya da araç adından tanınır; kredi harcayan üreticileri verilmez', () => {
  const resmi = ad('Blender', 'execute_blender_code', 'execute_blender_code_for_cli', 'get_blendfile_summary_datablocks')
  expect(alanAraclari([{ name: 'Read' }, ...resmi], 'izolatör modelle').blender).toEqual(resmi.map(x => x.name))
  const kimlikli = ad('26ae5d07-0000', 'get_scene_info', 'execute_blender_code', 'get_viewport_screenshot', 'generate_hyper3d_model_via_text', 'download_sketchfab_model', 'import_generated_asset_hunyuan')
  expect(alanAraclari(kimlikli, 'x').blender).toEqual(kimlikli.slice(0, 3).map(x => x.name))
  expect(alanAraclari([{ name: 'Read' }, ...CANVA], 'x').blender).toEqual([])
  expect(alanAraclari(undefined, 'x')).toEqual({ blender: [], servisler: [] })
})

test('alan araçları: Magnific/Canva kredi harcar — yalnız kullanıcı adını yazarsa açılır; silen/paylaşan araç hiç verilmez', () => {
  const liste = [...MAGNIFIC, ...CANVA]
  const acik = (h: string) => alanAraclari(liste, h).servisler.map((s: any) => `${s.ad}:${s.acik}`)
  expect(acik('30 saniyelik ürün tanıtım videosu üret')).toEqual(['Magnific:false', 'Canva:false'])
  expect(acik('Magnific ile tanıtım videosu üret')).toEqual(['Magnific:true', 'Canva:false'])
  expect(acik('Canva videosu hazırla')).toEqual(['Magnific:false', 'Canva:true'])
  expect(acik('yapay zekâ ile desteklenen modülün tanıtım videosu')).toEqual(['Magnific:false', 'Canva:false'])
  for (const h of ['Magnific kullanma, Blender ile yap', "Magnific'i hiç kullanmadan video üret", 'video üret, Magnific olmasın', 'Magnific istemiyorum'])
    expect(acik(h)[0]).toBe('Magnific:false')
  expect(acik('video için Magnific kullanmanı istiyorum')[0]).toBe('Magnific:true')
  const m: any = alanAraclari(liste, 'magnific').servisler[0]
  const adlar = m.araclar.map((n: string) => n.split('__').pop())
  expect(adlar).toEqual(['magnific_start', 'simulate_cost', 'video_generate', 'video_models_list', 'creations_wait', 'audio_tts'])
})

test('kredi: otomatik devamda ret gerekçesi ya da madde notu servisi açtırmaz; kullanıcının kendi sözü açtırır', () => {
  const acik = (is: any, ek = '') => alanAraclari(MAGNIFIC, devamHedefi(is, ek)).servisler[0].acik
  const is = { baslik: 'Tanıtım', hedef: '10 saniyelik tanıtım videosu', maddeler: [{ no: 1, metin: 'video', durum: 'kismen', not: 'Magnific kapalıydı' }], ret: 'Magnific ile daha iyi olurdu' }
  expect(acik(is)).toBe(false)
  expect(acik({ ...is, hedef: devamHedefi(is) })).toBe(false)                                // devamın devamı
  expect(acik(is, 'Magnific ile sürdür')).toBe(true)
  expect(acik({ ...is, hedef: 'Magnific ile 10 saniyelik tanıtım videosu' })).toBe(true)
})

test('plan satırı: bağlı araçlar ve kapalı servisler tek satırda; hiçbiri yoksa satır yok', () => {
  expect(aracSatiri({ blender: [], servisler: [] })).toBe('')
  const s = aracSatiri(alanAraclari([...ad('Blender', 'execute_blender_code'), ...MAGNIFIC, ...CANVA], 'Canva ile video'))
  expect(s).toMatch(/BAĞLI ÜRETİM ARAÇLARI:.*Blender/)
  expect(s).toMatch(/Canva: AÇIK/)
  expect(s).toMatch(/Magnific: KAPALI/)
  expect(s.split('\n').filter(Boolean).length).toBe(1)
})

test('son kontrol: görsel işte danışman kareyi açıp bakmadan onay veremez; hafif kontrolde bakamadığını yazar; AR-GE işinde kaynak denetlenir', () => {
  expect(kontrolNotu([])).toBe('')
  const g = kontrolNotu(['blender'])
  expect(g).toMatch(/GÖRSEL KONTROL/); expect(g).toMatch(/Read ile AÇ/); expect(g).toMatch(/ONAY verme/)
  const h = kontrolNotu(['video'], { hafif: true })
  expect(h).toMatch(/görsel kontrol yapılmadı/); expect(h).not.toMatch(/ONAY verme/)
  expect(kontrolNotu(['arge'])).toMatch(/KAYNAK KONTROLÜ/)
  const temel = { baslik: 'x', kosular: [], maddeler: [] } as any
  expect(sonKontrolPrompt(temel)).not.toMatch(/GÖRSEL KONTROL|KAYNAK KONTROLÜ/)
  expect(sonKontrolPrompt({ ...temel, alanlar: ['blender', 'arge'] })).toMatch(/GÖRSEL KONTROL[\s\S]*KAYNAK KONTROLÜ[\s\S]*Son satır zorunlu/)
  expect(GORSEL_DEGER).toMatch(/BAKILDI/)
  const ekip = { ozel: { sahne: { alan: 'blender' }, api: {} } }
  expect(kosuAlanlari(ekip as any, [{ tip: 'ekip:sahne' }, { tip: 'ekip:api' }, { tip: 'ekip:video-uretici' }, { tip: 'ekip:sahne' }, { tip: 'ekip:yok' }] as any)).toEqual(['blender', 'video'])
})

test('bakılan kareler: üye raporundaki yollar okunur; "D/…" kısaltması açılır, Windows yolu ve boşluklu ad çalışır, video ve yineleme atlanır', () => {
  const sahne = 'ÖZET: hazır. D=/is/deneme\nBAKILDI: D/kareler/k_0001.png ve D/kareler/k_0013.png — kadrajda, alt boşluk düzeltildi.\nBAKILDI: D/kontrol.png — 49. karede etiket arkada.'
  const kurgu = '| Dosya (D = /is/deneme) | Sonuç |\nBAKILDI: D/kontrol_t35.png — yazı tam; D/kontrol_t35.png yeniden bakıldı. tanitim.mp4 oynatılmadı.\nBAKILDI: D/kontak.png — boş kare yok.'
  // son üyenin baktığı kareler önce: teslim edilen iş odur
  expect(bakilanKareler([sahne, kurgu])).toEqual(['/is/deneme/kontrol_t35.png', '/is/deneme/kontak.png', '/is/deneme/kareler/k_0001.png'])
  expect(bakilanKareler([sahne, kurgu], 2)).toHaveLength(2)
  expect(bakilanKareler(['BAKILDI: `C:\\Users\\Ali Can\\is\\kontak.png` — tamam.'])).toEqual(['C:\\Users\\Ali Can\\is\\kontak.png'])
  expect(bakilanKareler(['BAKILDI: C:\\Users\\Ali Can\\is\\kare 1.PNG — tamam.'])).toEqual(['C:\\Users\\Ali Can\\is\\kare 1.PNG'])
  expect(bakilanKareler(['BAKILDI: render/kare.png — tamam.'])).toEqual(['render/kare.png'])
  // yalnız BAKILDI satırları: raporda geçen her dosya danışmana gönderilmez
  expect(bakilanKareler(['Girdi: /is/gizli.png\nBAKILDI: çıktı.mp4 — izlenmedi', undefined as any])).toEqual([])
})

test('son kontrol: üyenin baktığı kareler tam yoluyla danışmana yazılır; kota kritikse yalnız onlara bakar', () => {
  const g = kontrolNotu(['blender'], { kareler: ['/is/a.png', '/is/b.png'] })
  expect(g).toMatch(/Read ile AÇ \(üyenin baktıkları: \/is\/a\.png, \/is\/b\.png\)/); expect(g).not.toMatch(/Kota dolmak üzere/)
  expect(kontrolNotu(['blender'], { kareler: ['/is/a.png'], dar: true })).toMatch(/Read ile AÇ[\s\S]*Kota dolmak üzere: yalnız görüntüye bak/)
  expect(kontrolNotu(['arge'], { kareler: ['/is/a.png'], dar: true })).not.toMatch(/GÖRSEL|a\.png|Kota/)
})

test('otomatik devam: çok uzun render ya da kurulamayan program için boşuna yeni tur açılmaz', () => {
  const is = (not: string) => ({ maddeler: [{ no: 1, metin: 'animasyon', durum: 'kismen', not }] })
  expect(otoDevamKarari(is('UZUN RENDER: blender -b s.blend -a — ~180 dk')).devam).toBe(false)
  expect(otoDevamKarari(is('ARAÇ GEREKİR: Blender, kurulum reddedildi')).devam).toBe(false)
  expect(otoDevamKarari(is('ışık zayıf, kadraj dar')).devam).toBe(true)
})

test('çok uzun render: kareler yokken kurgu üyesi başlatılmaz', () => {
  const tur: any = { no: 1, durum: 'calisiyor', yogun: false, bekleyen: [{ uye: 'kurgu', gorev: 'birleştir', bagimli: 'sahne' }] }
  const k: any = { id: 'a1', tip: 'ekip:sahne', tur: 1, durum: 'bitti', cikti: 'ÖZET: sahne hazır\nUZUN RENDER: blender -b sahne.blend -a — ~180 dk' }
  const a: any = turAdimi(tur, [k], k, 'sahne')
  expect(a.acilan).toEqual([])
  expect(a.ertelenen[0].neden).toMatch(/UZUN RENDER: blender -b sahne\.blend -a/)
})

test('alan üyesi tasarımcı sayılmaz: Skill/Artifact, Figma ve frontend-design yükü binmez', () => {
  const p: any = planDogrula({ uyeler: [{ ad: 'tanitim', alan: 'video', model: 'opus', aciklama: 'Arayüz tanıtım videosu: renk, görsel düzen', araclar: ['Read', 'Skill', 'Artifact'], gorev: 'Dashboard ekran kaydından video' }] })
  const u = p.uyeler[0]
  expect(u.tools).not.toContain('Skill'); expect(u.tools).not.toContain('Artifact')
  expect(u.arayuz).toBeUndefined()
  expect(arayuzUyesiMi(u.name, u)).toBe(false)
})

// ── Motor üzerinde ──
const bekle = async (f: () => boolean) => { for (let i = 0; i < 150 && !f(); i++) await new Promise(r => setTimeout(r, 20)) }   // sabit süre yük altında yetmiyor
function kur($: any, on: any, { araclar = [] as any[], plan, kok = [] as string[], deger, kota, kontrol = () => 'Tamam.\nKARAR: ONAY' }: { araclar?: any[]; plan?: any; kok?: string[]; deger?: any; kota?: any[]; kontrol?: (istem: string) => string } = {}) {
  mock.clock(on); mock.store(on, { izciDeneme: Date.now() })
  const kayit: any[] = [], istem: any[] = [], baslayan: any[] = [], bildirim: string[] = [], sohbet: string[] = [], rapor: string[] = [], yazilan: string[] = [], listelenen: string[] = []
  let anaModel = false   // eklentinin kendi başlattığı ajanın kimliğini test düzeneği vermez: kimlik ana modelin başlatmasından gelir
  on('prompt.submit', (_$: unknown, e: any) => (rapor.push(String(e.text)), { text: e.text }) as never)
  on('fs.write', (_$: unknown, e: any) => (yazilan.push(String(e.path)), { value: undefined }) as never)
  on('ui.toast', (_$: unknown, e: any) => (bildirim.push(String(e.text)), { value: undefined }) as never)
  on('ui.log', (_$: unknown, e: any) => (sohbet.push(String(e.text ?? e.message ?? JSON.stringify(e))), { value: undefined }) as never)
  on('ui.open', () => ({ value: { isPlaced: true } }) as never)
  on('turn.complete', () => ({ text: '' }) as never)
  if (kota) on('session.usage', () => ({ value: { startedAt: 0, rateLimits: kota } }) as never)
  on('session.start', (_$: unknown, e: any) => e as never)
  on('command.register', () => ({ value: undefined }) as never)
  on('command.list', () => ({ value: [] }) as never)
  on('tool.list', () => ({ value: araclar }) as never)
  on('fs.list', (_$: unknown, e: any) => (listelenen.push(String(e.path)), { value: kok.map(name => ({ name, kind: 'file' })) }) as never)
  on('agent.register', (_$: unknown, e: any) => (kayit.push(e), { value: { agent: `ekip:${e.name}` } }) as never)
  on('agent.spawn', (_$: unknown, e: any) => (baslayan.push({ uye: e.subagent_type ?? e.subagentType, prompt: String(e.prompt) }), anaModel ? { model: 'opus', agentId: 'a1' } : { deny: 'no verdict' }) as never)
  on('model.complete', (_$: unknown, e: any) => {
    istem.push(e)
    const s = String(e.system), p = String(e.prompt)
    const text = /model kullanım stratejisi/.test(s) ? JSON.stringify({ ozet: 'x', kademeler: { opus: ['a'] } })
      : /SON KONTROL/.test(p) ? kontrol(p)
      : /ekip kurucu danışmansın/.test(s) ? JSON.stringify(plan)
      : /çıktılarını değerlendir/.test(s) ? JSON.stringify(deger ?? { degerlendirme: 'ok', bitti: true, sonraki: [], maddeler: [] }) : 'ok'
    return { value: { isAnswered: true, usage: {}, text } } as never
  })
  return {
    kayit, istem, baslayan, sohbet, rapor, yazilan, listelenen,
    son: (n: string) => kayit.filter(k => k.name === n).at(-1),
    ac: () => $.session.start({ cwd: '/proje', surface: 'terminal', isInteractive: true } as never),
    ekip: async (args: string) => { bildirim.length = 0; await $.command.run({ command: 'ekip', args, origin: 'user' } as never); await bekle(() => bildirim.some(x => /görev atadı/.test(x))) },
    bitir: async (uye: string, answer: string) => {
      anaModel = true; await $.agent.spawn({ prompt: 'x', subagentType: uye } as never); anaModel = false
      await $.turn.complete({ agentId: 'a1', answer, durationMs: 60_000, isAborted: false, turnId: 't', reason: 'answer' } as never)
    },
    planIstemi: () => istem.find(e => /ekip kurucu danışmansın/.test(String(e.system))),
  }
}
const SAHNE_PLANI = { ad: 'Sahne', amac: 'izolatör', uyeler: [
  { ad: 'sahne', alan: 'blender', model: 'opus', araclar: ['Write'], gorev: 'İzolatör sahnesini kur', bitis_olcutu: 'kare' },
  { ad: 'kurgu', alan: 'video', model: 'sonnet', araclar: ['Bash'], gorev: 'Kareleri birleştir', bagimli: 'sahne' },
  { ad: 'belge', alan: '', model: 'sonnet', araclar: ['Read'], gorev: 'Kısa not yaz' },
] }
const BLENDER = ad('Blender', 'execute_blender_code', 'get_blendfile_summary_datablocks')

test('senaryo: danışman iş alanlarını ve bağlı araçları görür; Blender araçları yalnız Blender üyesine, çalışma biçimi alan üyelerine gider', async ($, on) => {
  const t = kur($, on, { araclar: [{ name: 'Read' }, ...BLENDER, ...MAGNIFIC], plan: SAHNE_PLANI })
  await t.ac(); await t.ekip('izolatörün 5 saniyelik dönen animasyonunu yap')
  const p = t.planIstemi()
  expect(String(p.system)).toContain(ALAN_PLAN)
  expect(String(p.system)).toMatch(/"alan":"blender\|video\|arge ya da boş"/)
  expect(String(p.system)).toMatch(/video üretimi, Blender/)                              // danışman kullanıcının asıl işlerini bilir
  expect(String(p.prompt)).toMatch(/BAĞLI ÜRETİM ARAÇLARI:.*Blender.*Magnific: KAPALI/)
  expect(t.son('sahne').tools).toEqual(expect.arrayContaining([...BLENDER.map(x => x.name), 'Bash', 'Read']))
  expect(t.son('sahne').prompt).toMatch(/açık Blender oturumu/)
  expect(t.son('kurgu').tools.some((x: string) => x.startsWith('mcp__'))).toBe(false)     // Magnific kapalı, Blender aracı da yok
  await bekle(() => t.sohbet.some(x => /Ekip kuruldu/.test(x)))
  expect(t.sohbet.find(x => /Ekip kuruldu/.test(x))).toMatch(/Magnific bağlı ama kapalı \(kredi harcar\)/)   // kullanıcı nasıl açacağını sohbette görür
  expect(t.son('kurgu').prompt).toContain(ALANLAR.video.not)
  expect(t.son('belge').tools).toEqual(['Read'])
  expect([...new Set(t.baslayan.map(e => e.uye))]).toEqual(['ekip:sahne', 'ekip:belge'])  // kurgu sahneyi bekler (reddedilen başlatma bir kez yinelenir)
})

test('senaryo: "3B görsel" isteği plana tasarımcı dayatmaz; ekran arayüzü de isteniyorsa dayatma kalır', async ($, on) => {
  const t = kur($, on, { plan: SAHNE_PLANI })
  await t.ac()
  await t.ekip('izolatörün 3B görselini render al, renkleri düzelt')
  expect(String(t.planIstemi().prompt)).not.toMatch(/TASARIM İŞİ/)
  t.istem.length = 0
  await t.ekip('dashboard arayüzünü yenile ve tanıtım videosu yap')
  await bekle(() => Boolean(t.planIstemi()))
  expect(String(t.planIstemi().prompt)).toMatch(/TASARIM İŞİ/)
})

test('senaryo: istekte adı geçen servis video üyesine açılır, önce maliyet kuralıyla', async ($, on) => {
  const t = kur($, on, { araclar: [...MAGNIFIC, ...CANVA], plan: SAHNE_PLANI })
  await t.ac(); await t.ekip('Magnific ile 10 saniyelik tanıtım videosu üret')
  const k = t.son('kurgu')
  expect(k.tools).toContain('mcp__737da3e9-1111__video_generate')
  expect(k.tools.some((x: string) => /Canva|trash_purge|projects_share/.test(x))).toBe(false)
  expect(k.prompt).toMatch(/kredi[\s\S]*maliyet/)
  expect(t.son('sahne').tools.some((x: string) => x.startsWith('mcp__'))).toBe(false)
})

test('senaryo: görsel işte tur değerlendirmesi bakılmamış çıktıyı bitmiş saymaz, son kontrol kareye bakar', async ($, on) => {
  const t = kur($, on, { plan: { ad: 'Kare', amac: 'x', uyeler: [{ ad: 'sahne', alan: 'blender', model: 'opus', araclar: ['Bash'], gorev: 'Kare al', bitis_olcutu: 'png' }] } })
  await t.ac(); await t.ekip('bir kare render al')
  await t.bitir('ekip:sahne', 'ÖZET: kare render alındı, render/kare.png dosyasına yazıldı, 960x540.')
  const deger = () => t.istem.find(e => /çıktılarını değerlendir/.test(String(e.system)))
  const kontrol = () => t.baslayan.find(e => e.uye === 'ekip:danisman')
  const hafif = () => t.istem.find(e => /SON KONTROL/.test(String(e.prompt)))
  await bekle(() => Boolean(deger() && kontrol() && hafif()))
  expect(String(deger().prompt)).toContain(GORSEL_DEGER)
  expect(kontrol().prompt).toMatch(/SON KONTROL[\s\S]*GÖRSEL KONTROL \(zorunlu\)/)
  expect(String(hafif().prompt)).toMatch(/görsel kontrol yapılmadı/)                      // danışman dosya açamadığında bunu yazar
})

const KARE_PLANI = { ad: 'Kare', amac: 'x', uyeler: [{ ad: 'sahne', alan: 'blender', model: 'opus', araclar: ['Bash'], gorev: 'Kare al', bitis_olcutu: 'png' }] }
const KRITIK = [{ kind: 'five_hour', percentUsed: 93, resetsAt: new Date(Date.now() + 3_600_000).toISOString() }]

test('senaryo: kota kritikken de görsel işi danışman ajanı denetler ve kareyi kendi açar; kapsamı daralır', async ($, on) => {
  const t = kur($, on, { plan: KARE_PLANI, kota: KRITIK })
  await t.ac(); await t.ekip('bir kare render al')
  await t.bitir('ekip:sahne', 'ÖZET: kare hazır. D=/is\nBAKILDI: D/kontak.png — boş kare yok.\nBAKILDI: render/kare.png — tamam.')
  const kontrol = () => t.baslayan.find(e => e.uye === 'ekip:danisman')
  await bekle(() => Boolean(kontrol()))
  // kısaltma açılır; göreli yol proje kökünden verilir (oturumun o anki klasöründen değil)
  expect(kontrol().prompt).toMatch(/Read ile AÇ \(üyenin baktıkları: \/is\/kontak\.png, \/proje\/render\/kare\.png\)[\s\S]*Kota dolmak üzere/)
})

test('senaryo: kota kritikken görsel olmayan işte danışman ajanı açılmaz, tek çağrılık hafif kontrol yapılır', async ($, on) => {
  const t = kur($, on, { plan: { ad: 'Kod', amac: 'x', uyeler: [{ ad: 'kodcu', model: 'sonnet', araclar: ['Edit'], gorev: 'a.c düzelt', bitis_olcutu: 'make' }] }, kota: KRITIK })
  await t.ac(); await t.ekip('a.c dosyasını düzelt')
  await t.bitir('ekip:kodcu', 'ÖZET: a.c düzeltildi, make geçti; iki satır değişti, başka dosyaya dokunulmadı.')
  await bekle(() => t.istem.some(e => /SON KONTROL/.test(String(e.prompt))))
  expect(t.istem.filter(e => /SON KONTROL/.test(String(e.prompt)))).toHaveLength(1)
  expect(t.baslayan.some(e => e.uye === 'ekip:danisman')).toBe(false)
})

test('karar satırı: kalın yazılsa da okunur, birden çoksa sonuncusu geçerlidir; "KARAR GEREKİR" karar sayılmaz', () => {
  expect(kararOku('Tablo\n**KARAR:** ONAY')).toEqual({ durum: 'onay', neden: '' })
  expect(kararOku('**KARAR: RET — yazı okunmuyor**')).toEqual({ durum: 'ret', neden: 'yazı okunmuyor' })
  expect(kararOku('`KARAR: ONAY`').durum).toBe('onay')
  expect(kararOku('Önceki KARAR: RET — gren nedeniydi, giderilmiş.\nKARAR: ONAY').durum).toBe('onay')
  expect(kararOku('KARAR GEREKİR: ONAY mı RET mi').durum).toBe('hata')
})

test('senaryo: kontrol cevabı karar satırı olmadan biterse iş belirsiz kalmaz — karar tek satır olarak yeniden istenir ve rapora geçer', async ($, on) => {
  const t = kur($, on, { plan: KARE_PLANI, kontrol: p => /karar satırı olmadan bitti/.test(p) ? 'KARAR: RET — yazı okunmuyor' : '| Kontrol | Sonuç |\n| kare | yar' })
  await t.ac(); await t.ekip('bir kare render al')
  await t.bitir('ekip:sahne', 'ÖZET: kare render alındı, render/kare.png dosyasına yazıldı, 960x540.')
  await bekle(() => t.rapor.some(x => /Ekip sonucu/.test(x)))
  const son = t.rapor.find(x => /Ekip sonucu/.test(x))!
  expect(son).toMatch(/RET — yazı okunmuyor/); expect(son).not.toMatch(/karar satırı yok/)
  expect(t.istem.filter(e => /karar satırı olmadan bitti/.test(String(e.prompt)))).toHaveLength(1)   // bir kez sorulur
})

test('senaryo: oturumda klasör değişse de son rapor proje köküne yazılır', async ($, on) => {
  const t = kur($, on, { plan: KARE_PLANI })
  await t.ac(); await t.ekip('bir kare render al')
  await t.bitir('ekip:sahne', 'ÖZET: kare hazır.\nBAKILDI: render/kare.png — boş değil.')
  await bekle(() => t.yazilan.length > 0)
  expect(t.yazilan).toHaveLength(1); expect(t.yazilan[0]).toMatch(/^\/proje\/\.claude\/ekip-raporlari\/.+\.md$/)
})

test('senaryo: .blend olan klasörde açılan oturumda video/3B ekibi hazır gelir', async ($, on) => {
  const t = kur($, on, { kok: ['trafo.blend', 'notlar.md'] })
  await t.ac()
  expect(t.kayit.map(k => k.name)).toEqual(expect.arrayContaining(['danisman', 'blender-uzmani', 'video-uretici']))
  expect(t.son('blender-uzmani').prompt).toContain(ALANLAR.blender.not)
  expect([...new Set(t.listelenen)]).toEqual(['/proje'])                                  // oturumun o anki klasörü değil, proje kökü taranır
})
