import { test, expect, mock } from 'claude-code/testing'
import * as C from './cubemx.mjs'

const { cubeBloklari, disFark, duzenle, blokOner, uretilenler, cDosyalari, yolAnahtari } = C as any

// CubeMX'in main.c düzeninin küçük örneği: işaret adları ve işlev yerleşimi gerçek dosyalardaki gibi.
const MAIN = `/* USER CODE BEGIN Header */
/* deneme projesi */
/* USER CODE END Header */
/* Includes ------------------------------------------------------------------*/
#include "main.h"

/* USER CODE BEGIN Includes */

/* USER CODE END Includes */

UART_HandleTypeDef huart2;

/* USER CODE BEGIN PV */
uint8_t rx;
/* USER CODE END PV */

void SystemClock_Config(void);
/* USER CODE BEGIN PFP */

/* USER CODE END PFP */

/* USER CODE BEGIN 0 */

/* USER CODE END 0 */

int main(void)
{
  /* USER CODE BEGIN 1 */

  /* USER CODE END 1 */

  HAL_Init();

  /* USER CODE BEGIN SysInit */

  /* USER CODE END SysInit */

  MX_USART2_UART_Init();
  /* USER CODE BEGIN 2 */

  /* USER CODE END 2 */

  /* USER CODE BEGIN WHILE */
  while (1)
  {
    /* USER CODE END WHILE */

    /* USER CODE BEGIN 3 */
  }
  /* USER CODE END 3 */
}

void SystemClock_Config(void)
{
  RCC_OscInitTypeDef osc = {0};
}

static void MX_USART2_UART_Init(void)
{
  /* USER CODE BEGIN USART2_Init 0 */

  /* USER CODE END USART2_Init 0 */
  huart2.Instance = USART2;
  huart2.Init.BaudRate = 115200;
  /* USER CODE BEGIN USART2_Init 2 */

  /* USER CODE END USART2_Init 2 */
}

/* USER CODE BEGIN 4 */

/* USER CODE END 4 */
`
const satirNo = (parca: string, metin = MAIN) => metin.split('\n').findIndex(s => s.includes(parca)) + 1
const DIS = { old_string: '  MX_USART2_UART_Init();\n', new_string: '  MX_USART2_UART_Init();\n  HAL_UART_Receive_IT(&huart2, &rx, 1);\n' }
const IC = { old_string: '  /* USER CODE BEGIN 2 */\n', new_string: '  /* USER CODE BEGIN 2 */\n  HAL_UART_Receive_IT(&huart2, &rx, 1);\n' }
const BAUD = { old_string: 'BaudRate = 115200;', new_string: 'BaudRate = 9600;' }

test('bloklar: ad (boşluklu da), satır aralığı; CRLF aynı sonucu verir', () => {
  const b = cubeBloklari(MAIN)
  expect(b.map((x: any) => x.ad)).toEqual(['Header', 'Includes', 'PV', 'PFP', '0', '1', 'SysInit', '2', 'WHILE', '3', 'USART2_Init 0', 'USART2_Init 2', '4'])
  const iki = b.find((x: any) => x.ad === '2')
  expect([iki.bas, iki.son]).toEqual([satirNo('BEGIN 2 '), satirNo('END 2 ')])
  expect(cubeBloklari(MAIN.replace(/\n/g, '\r\n'))).toEqual(b)
  expect(cubeBloklari('int x;\n')).toEqual([])
})

test('bloklar: ST dosyalarında görülen bozuk işaretler (sahipsiz END, tekrarlanan BEGIN, kapanmayan BEGIN) uydurma blok üretmez', () => {
  expect(cubeBloklari('/* USER CODE END 1 */\nint x;\n')).toEqual([])
  expect(cubeBloklari('/* USER CODE BEGIN 1 */\nint x;\n')).toEqual([])
  expect(cubeBloklari('/* USER CODE BEGIN 3 */\na\n/* USER CODE END WHILE */\n/* USER CODE BEGIN 3 */\n/* USER CODE END 3 */\n')).toEqual([{ ad: '3', bas: 1, son: 5 }])
  // kapanmayan blok sonrakileri yutmaz
  expect(cubeBloklari('/* USER CODE BEGIN A */\n/* USER CODE BEGIN B */\nx\n/* USER CODE END B */\n')).toEqual([{ ad: 'B', bas: 2, son: 4 }])
})

test('blok içi değişiklik, boşluk ve satır sonu farkı "dış değişiklik" sayılmaz', () => {
  expect(disFark(MAIN, MAIN)).toBe(null)
  expect(disFark(MAIN, duzenle(MAIN, IC))).toBe(null)
  expect(disFark(MAIN, MAIN.replace('uint8_t rx;\n', ''))).toBe(null)                        // blok içinden silme
  expect(disFark(MAIN, MAIN.replace(/\n/g, '\r\n'))).toBe(null)
  expect(disFark(MAIN, MAIN.replace('  HAL_Init();\n\n', '\tHAL_Init();\n\n\n'))).toBe(null)   // girinti ve boş satır: kaybolsa da zararı yok
  expect(disFark(MAIN, MAIN.replace('  /* USER CODE END 2 */', '  foo();\n/* USER CODE END 2 */'))).toBe(null)
  expect(disFark(MAIN, MAIN.replace('  while (1)\n', '  while (1)   // ana döngü\n'))).toBe(null)   // while satırı WHILE bloğunun içinde
  // clang-format uzun satırı bölerse: harfler aynı
  expect(disFark('f(a, b);\n/* USER CODE BEGIN 0 */\n/* USER CODE END 0 */\n', 'f(a,\n  b);\n/* USER CODE BEGIN 0 */\n/* USER CODE END 0 */\n')).toBe(null)
})

test('blok dışına ekleme, üretilen satırı değiştirme/silme, işaret bozma ve kendi bloğunu ekleme yakalanır', () => {
  const ek = disFark(MAIN, duzenle(MAIN, DIS))
  expect(ek).toEqual({ eklenen: ['HAL_UART_Receive_IT(&huart2, &rx, 1);'], silinen: [], satir: satirNo('MX_USART2_UART_Init();') + 1, blokEkliyor: false })
  const deg = disFark(MAIN, duzenle(MAIN, BAUD))
  expect(deg).toEqual({ eklenen: ['huart2.Init.BaudRate = 9600;'], silinen: ['huart2.Init.BaudRate = 115200;'], satir: satirNo('BaudRate'), blokEkliyor: false })
  expect(disFark(MAIN, MAIN.replace('  HAL_Init();\n', ''))).toMatchObject({ eklenen: [], silinen: ['HAL_Init();'], satir: satirNo('HAL_Init();') })
  expect(disFark(MAIN, MAIN.replace('  /* USER CODE END 2 */\n', ''))).not.toBe(null)           // END silinince blok kaybolur
  expect(disFark(MAIN, MAIN.replace('USER CODE BEGIN PV', 'USER CODE BEGIN Degiskenler'))).not.toBe(null)
  expect(disFark(MAIN, MAIN.replace('  HAL_Init();\n', '  HAL_Init();\n  /* USER CODE BEGIN Benim */\n  foo();\n  /* USER CODE END Benim */\n'))).toMatchObject({ blokEkliyor: true, silinen: [] })
  expect(disFark(MAIN, MAIN.replace('#include "main.h"\n', '#include "main.h"\n#include "pid.h"\n'))).toMatchObject({ eklenen: ['#include "pid.h"'] })
  expect(disFark(MAIN, `#define X 1\n${MAIN}`)).toMatchObject({ eklenen: ['#define X 1'], satir: 1 })
  // Yalnız sıra değişmiş: üretilen çağrıların sırası da CubeMX'indir
  expect(disFark(MAIN, MAIN.replace('  huart2.Instance = USART2;\n  huart2.Init.BaudRate = 115200;\n', '  huart2.Init.BaudRate = 115200;\n  huart2.Instance = USART2;\n'))).toMatchObject({ satir: satirNo('huart2.Instance') })
  // Dağınık değişiklik (replace_all): aradaki değişmeyen satırlar listeye girmez
  const cok = disFark(MAIN, duzenle(MAIN, { old_string: 'huart2', new_string: 'huart3', replace_all: true }))
  expect(cok.silinen).toEqual(['UART_HandleTypeDef huart2;', 'huart2.Instance = USART2;', 'huart2.Init.BaudRate = 115200;'])
})

test('blok dışında kalmış satırı bloğa taşımak değişiklik sayılmaz; bloğa konmadan silmek sayılır', () => {
  const eski = MAIN.replace('  HAL_Init();\n', '  HAL_Init();\n  motor_hazirla(3);\n')   // kullanıcının blok dışına yazdığı eski kod
  const bloga = eski.replace('  /* USER CODE BEGIN SysInit */\n', '  /* USER CODE BEGIN SysInit */\n  motor_hazirla( 3 );\n')
  const son = bloga.replace('  motor_hazirla(3);\n', '')
  expect([disFark(eski, bloga), disFark(bloga, son), disFark(eski, son)]).toEqual([null, null, null])
  expect(disFark(eski, eski.replace('  motor_hazirla(3);\n', ''))).toMatchObject({ silinen: ['motor_hazirla(3);'], eklenen: [] })
  // Taşıma bahanesiyle dışarıya ekleme geçmez
  expect(disFark(bloga, son.replace('  HAL_Init();\n', '  HAL_Init();\n  foo();\n'))).toMatchObject({ eklenen: ['foo();'], silinen: [] })
})

test('düzenleme benzetimi Edit ile aynı sonucu verir; uygulanamayan düzenleme null (hatayı araç söyler)', () => {
  expect(duzenle('a b a', { old_string: 'b', new_string: 'c' })).toBe('a c a')
  expect(duzenle('a b a', { old_string: 'a', new_string: 'c', replace_all: true })).toBe('c b c')
  expect(duzenle('a b a', { old_string: 'a', new_string: 'c' })).toBe(null)              // birden çok eşleşme
  expect(duzenle('a', { old_string: 'yok', new_string: 'c' })).toBe(null)
  expect(duzenle('a', { old_string: '', new_string: 'c' })).toBe(null)
  expect(duzenle('x = 1;', { old_string: '1', new_string: "$& $1 $'" })).toBe("x = $& $1 $';")   // $ kalıpları yorumlanmaz
  expect(duzenle('a\r\nb\r\n', { old_string: 'a\nb', new_string: 'a\nc' })).toBe('a\nc\n')       // Windows satır sonu
})

test('blok önerisi: işlev içinde yürütme sırasına göre (sonraki, önceki), dosya düzeyinde yakınlığa göre', () => {
  const ad = (n: number) => { const o = blokOner(MAIN, n), a = (l: any[]) => l.map(b => b.ad); return { islevde: o.islevde, sonraki: a(o.sonraki), onceki: a(o.onceki), yakin: a(o.yakin).slice(0, 2) } }
  expect(ad(satirNo('MX_USART2_UART_Init();') + 1)).toMatchObject({ islevde: true, sonraki: ['2', 'WHILE', '3'], onceki: ['SysInit', '1'] })
  expect(ad(satirNo('BaudRate'))).toMatchObject({ islevde: true, sonraki: ['USART2_Init 2'], onceki: ['USART2_Init 0'] })
  expect(ad(satirNo('RCC_OscInitTypeDef'))).toMatchObject({ islevde: true, sonraki: [], onceki: [] })          // SystemClock_Config: blok yok
  expect(ad(satirNo('#include "main.h"') + 1)).toMatchObject({ islevde: false, yakin: ['Includes', 'PV'] })     // Header önerilmez
  expect(ad(satirNo('int main(void)'))).toMatchObject({ islevde: false, yakin: ['0', 'PFP'] })
  expect(ad(MAIN.split('\n').lastIndexOf('void SystemClock_Config(void)') + 1).yakin[0]).toBe('4')              // iki işlev arası: dosya düzeyi
})

test('.mxproject: CubeMX\'in ürettiği dosyalar üç biçimden de okunur; bölüm yoksa null', () => {
  const klasik = '[PreviousLibFiles]\nLibFiles=Drivers\\x\\hal_tim.h;\n\n[PreviousGenFiles]\nHeaderPath=..\\Inc\nHeaderFiles=stm32g0xx_it.h;main.h;\nSourcePath=..\\Src\nSourceFiles=stm32g0xx_it.c;main.c;\n'
  expect([...uretilenler(klasik)].sort()).toEqual(['main.c', 'main.h', 'stm32g0xx_it.c', 'stm32g0xx_it.h'])
  const yeni = '[PreviousGenFiles]\r\nAdvancedFolderStructure=true\r\nHeaderFileListSize=1\r\nHeaderFiles#0=..\\Core\\Inc\\Main.h\r\nHeaderFiles=;\r\nSourceFiles#0=..\\FATFS\\App\\app_fatfs.c\r\nSourcePath#0=..\\Core\\Src\r\n'
  expect([...uretilenler(yeni)].sort()).toEqual(['app_fatfs.c', 'main.h'])
  const cokBaglam = '[CortexM33S:PreviousGenFiles]\nSourceFiles=secure_nsc.c;\n[CortexM33NS:PreviousGenFiles]\nSourceFiles=app_freertos.c;\n[CortexM33NS:PreviousLibFiles]\nLibFiles=a.c;\n[PreviousGenFiles]\nSourceFiles=main.c;\n'
  expect([...uretilenler(cokBaglam)].sort()).toEqual(['app_freertos.c', 'main.c', 'secure_nsc.c'])
  for (const bos of ['', '[PreviousLibFiles]\nLibFiles=a.h;\n', '[PreviousGenFiles]\nHeaderFiles=;\n', null]) expect(uretilenler(bos)).toBe(null)
})

test('yol anahtarı: aynı dosyanın farklı yazılışları tek anahtardır', () => {
  for (const y of ['C:\\P\\Core\\Src\\Main.c', 'c:/p/./Core/Src/main.c', 'C:/P/Core/Inc/../Src//main.c']) expect(yolAnahtari(y)).toBe('c:/p/core/src/main.c')
  expect(yolAnahtari('/p/Core/')).toBe('/p/core')
  expect(yolAnahtari(undefined)).toBe('')
})

test('komuttaki C/C++ dosyaları: tırnaklı ve boşluklu yol, tekrarsız; başka uzantı alınmaz', () => {
  expect(cDosyalari(`sed -i 's/115200/9600/' Core/Src/main.c && grep -n x Core/Src/main.c Core/Inc/main.h`)).toEqual(['Core/Src/main.c', 'Core/Inc/main.h'])
  expect(cDosyalari(`python3 - <<'EOF'\np = "C:/Projeler Takip/Core/Src/usart.c"\nEOF`)).toEqual(['C:/Projeler Takip/Core/Src/usart.c', 'Takip/Core/Src/usart.c'])   // adaylar: olmayan dosya sonra elenir
  expect(cDosyalari(`powershell -Command "(Get-Content Core\\Src\\main.c) -replace '1','2' | Set-Content Core\\Src\\main.c"`)).toContain('Core\\Src\\main.c')
  expect(cDosyalari('sed -i s/a/b/ TouchGFX/gui/model.cpp; cat a.cfg b.css c.html d.o')).toEqual(['TouchGFX/gui/model.cpp'])
  expect(cDosyalari('ls -la')).toEqual([])
  // Boşluksuz uzun metin oturumu dondurmamalı: tek kalıpla arama, içinde ".c…" geçen böyle bir metinde karesel zamana çıkıyordu (60 bin harf ~1,8 sn)
  const uzun = `${'QUJD'.repeat(15_000)}.cx`, t = Date.now()
  expect(cDosyalari(`echo ${uzun} > x && sed -i s/a/b/ "${uzun}" Src/main.c`)).toEqual(['Src/main.c'])
  expect(Date.now() - t).toBeLessThan(500)
  expect(cDosyalari(undefined)).toEqual([])
})

// ── Motor içi senaryolar: bellekte küçük bir CubeMX projesi; Edit/Write/Bash vekilleri dosyayı gerçekten değiştirir. ──
const MX = '[PreviousGenFiles]\nHeaderPath=..\\Core\\Inc\nHeaderFiles=main.h;\nSourceFiles=main.c;usart.c;\n'
const IOC = 'ProjectManager.CoupleFile=false\nProjectManager.KeepUserCode=true\n'
function kur($: any, on: any, dosyalar: Record<string, string>, { cwd = '/p' as string | (() => string), depo = {} as Record<string, unknown>, bash = (_d: Map<string, string>, _k: string) => {}, edit = null as null | ((d: Map<string, string>) => unknown) } = {}) {
  const d = new Map(Object.entries(dosyalar)), calisan: string[] = [], toast: string[] = []
  // Test motoru Linux'ta C:\… yolunu göreli sayıp önüne kendi klasörünü ekler: o ön ek atılır.
  const duz = (p: string) => p.replace(/^.*\/(?=[a-z]:[\\/])/i, '').replace(/\\/g, '/').replace(/\/+$/, '')
  const simdi = () => (typeof cwd === 'function' ? cwd() : cwd)
  const bul = (p: string) => [...d.keys()].find(k => yolAnahtari(duz(k)) === yolAnahtari(duz(/^([a-z]:|[\\/])/i.test(p) ? p : `${simdi()}/${p}`)))
  mock.store(on, depo)
  on('session.cwd', () => ({ value: simdi() }) as never)
  on('prompt.submit', (_$: unknown, e: unknown) => e as never)
  on('command.run', () => ({ text: '' }) as never)
  on('ui.toast', (_$: unknown, e: any) => (toast.push(String(e.text ?? e.message ?? JSON.stringify(e))), { value: undefined }) as never)
  on('fs.exists', (_$: unknown, e: any) => ({ value: !!bul(e.path) }) as never)
  on('fs.read', (_$: unknown, e: any) => { const k = bul(e.path); if (!k) throw new Error(`ENOENT: ${e.path}`); return { value: d.get(k) } as never })
  on('fs.list', (_$: unknown, e: any) => {
    const kok = duz(String(e.path ?? simdi())), ad = new Map<string, string>()
    for (const k of d.keys()) if (duz(k).startsWith(`${kok}/`)) { const p = duz(k).slice(kok.length + 1).split('/'); ad.set(p[0], p.length > 1 ? 'dir' : 'file') }
    if (!ad.size) throw new Error(`ENOENT: ${e.path}`)
    return { value: [...ad].map(([name, kind]) => ({ name, kind, size: 1, mtimeMs: 0, isLink: false })) } as never
  })
  on('tool.call', (_$: unknown, e: any) => {
    calisan.push(e.tool)
    if (e.tool === 'Bash' || e.tool === 'PowerShell') { bash(d, e.command); return { result: { stdout: '', stderr: '', interrupted: false } } as never }
    const k = bul(e.file_path) ?? e.file_path
    if (edit) { const r: any = edit(d); return (r?.deny ? r : { result: 'tamam' }) as never }
    if (e.tool === 'Write') d.set(k, e.content)
    else d.set(k, e.replace_all ? d.get(k)!.split(e.old_string).join(e.new_string) : d.get(k)!.replace(e.old_string, () => e.new_string))
    return { result: 'tamam' } as never
  })
  const cagir = async (girdi: Record<string, unknown>) => { const r: any = await $.tool.call(girdi as never); return { ...r, ret: String(r.deny ?? (r.isError ? r.text : '') ?? ''), not: (r.context ?? []).join('\n') } }
  return { d, calisan, toast, cagir, edit: (x: object, file_path = '/p/Core/Src/main.c', ek: object = {}) => cagir({ tool: 'Edit', file_path, ...x, ...ek }) }
}
const P = { '/p/Deneme.ioc': IOC, '/p/.mxproject': MX, '/p/Core/Src/main.c': MAIN }

test('senaryo: blok dışına ekleme durdurulur; mesaj satırı, doğru bloğu ve kapatma yolunu söyler, dosya değişmez', async ($, on) => {
  const { d, calisan, toast, edit } = kur($, on, P)
  const r = await edit(DIS)
  expect(calisan).toEqual([])
  expect(d.get('/p/Core/Src/main.c')).toBe(MAIN)
  expect(r.ret).toMatch(/CubeMX/)
  expect(r.ret).toContain('main.c')
  expect(r.ret).toContain('Deneme.ioc')
  expect(r.ret).toContain('HAL_UART_Receive_IT(&huart2, &rx, 1);')
  expect(r.ret).toContain(`sonraki blok "2" (satır ${satirNo('BEGIN 2 ')}–${satirNo('END 2 ')}), önceki blok "SysInit"`)
  expect(r.ret).toContain('/diffmod cubemx')
  expect(r.ret.length).toBeLessThan(700)   // her ret bağlama girer: kısa kalmalı
  expect(toast.join('\n')).toMatch(/main\.c/)
})

test('senaryo: durdurulan Edit de Write de bantta "yazma engellendi" diye sayılır (terminal ve uygulama)', async ($, on) => {
  const { edit, cagir } = kur($, on, P)
  on('ui.render', { component: 'AbovePrompt' }, ($: any, e: any) => $.ui.resolve(e).Box({ children: [] }))   // eski motorun test kiti altta bir çizim ister
  await edit(DIS)
  await cagir({ tool: 'Write', file_path: '/p/Core/Src/main.c', content: 'x' })
  for (const [surface, type] of [['terminal', 'Text'], ['desktop', 'Svg']]) {
    const ui = await $.ui.mount({ plugin: 'diff-disiplin', surface, component: 'AbovePrompt', props: { bodyColumns: 100 } } as never)
    expect(JSON.stringify(await ui.findAll({ type } as never))).toContain('2 yazma engellendi')
    await ui.unmount()
  }
})

test('senaryo: blok içine yazma engelsiz ve notsuz geçer', async ($, on) => {
  const { d, calisan, toast, edit } = kur($, on, P)
  const r = await edit(IC)
  expect([r.ret, r.not, calisan, toast]).toEqual(['', '', ['Edit'], []])
  expect(d.get('/p/Core/Src/main.c')).toContain('BEGIN 2 */\n  HAL_UART_Receive_IT')
})

test('senaryo: üretilen satırı değiştirme durdurulur ve .ioc\'a yönlendirilir (alt ajanda da)', async ($, on) => {
  const { calisan, edit } = kur($, on, P)
  for (const ek of [{}, { agentId: 'a1' }]) {
    const r = await edit(BAUD, '/p/Core/Src/main.c', ek)
    expect(r.ret).toContain('huart2.Init.BaudRate = 115200;')
    expect(r.ret).toMatch(/Deneme\.ioc/)
    expect(r.ret).toMatch(/CubeMX'te/)
    expect(r.ret).toContain('"USART2_Init 2"')
  }
  expect(calisan).toEqual([])
})

test('senaryo: üretilen ayarı kodla ezme önerisi yalnız o satırdan SONRA çalışan bloğu gösterir', async ($, on) => {
  const { edit } = kur($, on, P)
  const a = await edit({ old_string: 'huart2.Instance = USART2;', new_string: 'huart2.Instance = USART1;' })
  expect(a.ret).toMatch(/Kodla ezmek yeterliyse sonraki bloğa yaz: "USART2_Init 2"/)
  expect(a.ret).not.toContain('USART2_Init 0')                                            // en yakını bu, ama üretilen satır onu ezer
  const b = await edit({ old_string: 'osc = {0};', new_string: 'osc = {1};' })
  expect(b.ret).toMatch(/Kodla ezmek yeterliyse bu işlev çağrıldıktan sonraki bir bloğa yaz/)
  const c = await edit({ old_string: 'UART_HandleTypeDef huart2;', new_string: 'UART_HandleTypeDef huart3;' })
  expect(c.ret).toMatch(/CubeMX'te/)
  expect(c.ret).not.toMatch(/Kodla ezmek/)                                                // dosya düzeyindeki tanım kodla ezilmez
})

test('senaryo: silinen satırda, elle yazılmışsa önce bloğa taşıma yolu söylenir', async ($, on) => {
  const { edit } = kur($, on, P)
  const r = await edit({ old_string: '  HAL_Init();\n', new_string: '' })
  expect(r.ret).toMatch(/Silinen satır \(\d+\): "HAL_Init\(\);"/)
  expect(r.ret).toMatch(/Elle yazılmış satırsa önce bloğa ekle, sonra buradan sil: sonraki blok "SysInit"/)
})

test('senaryo: işlevde blok yoksa bunu söyler; kendi USER CODE bloğunu ekleme ayrıca uyarılır', async ($, on) => {
  const { edit } = kur($, on, P)
  const a = await edit({ old_string: '  RCC_OscInitTypeDef osc = {0};\n', new_string: '  RCC_OscInitTypeDef osc = {0};\n  foo();\n' })
  expect(a.ret).toMatch(/Bu işlevde USER CODE bloğu yok/)
  const b = await edit({ old_string: '  HAL_Init();\n', new_string: '  HAL_Init();\n  /* USER CODE BEGIN Benim */\n  foo();\n  /* USER CODE END Benim */\n' })
  expect(b.ret).toMatch(/yalnız kendi ürettiği blokları korur/)
  expect(a.ret).not.toMatch(/yalnız kendi ürettiği blokları korur/)
})

test('senaryo: CubeMX projesi olmayan ya da CubeMX\'in üretmediği dosyaya karışılmaz', async ($, on) => {
  const iocsuz = { '/p/Core/Src/main.c': MAIN }
  const { calisan, edit, d } = kur($, on, { ...iocsuz, '/p/Core/Src/bos.c': 'int x;\n', '/q/A.ioc': IOC, '/q/.mxproject': MX, '/q/Core/Src/app.c': MAIN, '/q/Core/Src/duz.c': 'int x;\n' })
  expect((await edit(DIS)).ret).toBe('')                                                  // üst klasörlerde .ioc yok
  expect((await edit(DIS, '/q/Core/Src/app.c')).ret).toBe('')                             // işaretli ama .mxproject listesinde yok
  expect((await edit({ old_string: 'int x;', new_string: 'int y;' }, '/q/Core/Src/duz.c')).ret).toBe('')   // işaretsiz
  expect(calisan.length).toBe(3)
  d.set('/r/A.ioc', IOC).set('/r/notlar.md', MAIN)
  expect((await edit(BAUD, '/r/notlar.md')).ret).toBe('')                                 // içinde örnek kod olan belge
  d.delete('/q/.mxproject')                                                               // liste yoksa işaret + .ioc yeter
  expect((await edit(BAUD, '/q/Core/Src/app.c')).ret).toMatch(/CubeMX/)
})

test('senaryo: Windows yolu ve CRLF dosya', async ($, on) => {
  const K = 'C:\\Projeler Takip\\F4\\'
  const { calisan, edit, d } = kur($, on, { [`${K}F4.ioc`]: IOC.replace(/\n/g, '\r\n'), [`${K}.mxproject`]: MX.replace(/\n/g, '\r\n'), [`${K}Core\\Src\\main.c`]: MAIN.replace(/\n/g, '\r\n') }, { cwd: 'C:\\Projeler Takip\\F4' })
  expect((await edit(DIS, `${K}Core\\Src\\main.c`)).ret).toMatch(/sonraki blok "2"/)
  expect(calisan).toEqual([])
  // Edit aracı CRLF dosyada LF ile eşleşir: vekil bunu yapmaz, yalnız korumanın geçirdiği doğrulanır
  d.set(`${K}Core\\Src\\main.c`, MAIN)
  expect((await edit(IC, `${K}Core\\Src\\main.c`)).ret).toBe('')
  expect(calisan).toEqual(['Edit'])
})

test('senaryo: uygulanamayan Edit araca bırakılır', async ($, on) => {
  const { calisan, edit } = kur($, on, P)
  const r = await edit({ old_string: 'boyle bir satir yok', new_string: 'x' })
  expect([r.ret, calisan]).toEqual(['', ['Edit']])
})

test('senaryo: benzetimi yapılamayan ama aracın uyguladığı Edit sonradan yakalanır', async ($, on) => {
  const { edit } = kur($, on, P, { edit: d => d.set('/p/Core/Src/main.c', MAIN.replace('115200', '9600')) })
  const r = await edit({ old_string: 'BaudRate = “115200”;', new_string: 'BaudRate = 9600;' })
  expect(r.ret).toBe('')
  expect(r.not).toMatch(/Değişen üretilmiş satır/)
})

test('senaryo: alttan gelen ret (izin verilmedi) olduğu gibi döner', async ($, on) => {
  const { edit, toast } = kur($, on, { ...P, '/p/Deneme.ioc': IOC.replace('KeepUserCode=true', 'KeepUserCode=false') }, { edit: () => ({ deny: 'izin yok' }) })
  const r = await edit(IC)
  expect([r.ret, r.not, toast]).toEqual(['izin yok', '', []])
})

test('senaryo: "sıfırdan" izniyle Write — üretilen kısım korunuyorsa geçer, bozuluyorsa durur', async ($, on) => {
  const { calisan, cagir } = kur($, on, P)
  await $.prompt.submit({ text: 'main.c dosyasını sıfırdan yaz' } as never)
  const yaz = (content: string) => cagir({ tool: 'Write', file_path: '/p/Core/Src/main.c', content })
  expect((await yaz('int main(void){ while(1); }\n')).ret).toMatch(/CubeMX/)
  expect(calisan).toEqual([])
  expect((await yaz(duzenle(MAIN, IC))).ret).toBe('')
  expect(calisan).toEqual(['Write'])
})

test('senaryo: bu oturumda sıfırdan oluşturulan işaretli dosya CubeMX üretimi sayılmaz (.mxproject yokken de)', async ($, on) => {
  const { cagir, edit } = kur($, on, { '/p/Deneme.ioc': IOC, '/p/Core/Src/main.c': MAIN })
  expect((await cagir({ tool: 'Write', file_path: '/p/Core/./Src/uygulama.c', content: MAIN })).ret).toBe('')
  expect((await edit(DIS, '/p/Core/Src/uygulama.c')).ret).toBe('')
  expect((await edit(BAUD, '/p/Core/Inc/../Src/Uygulama.c')).ret).toBe('')                // aynı dosya, başka yazılış
  expect((await edit(DIS)).ret).toMatch(/CubeMX/)
})

test('senaryo: /diffmod cubemx yalnız korumayı ve yalnız bu projede kapatır, seçim saklanır; /diffmod hepsini kapatır', async ($, on) => {
  const depo: Record<string, unknown> = {}
  const { edit, cagir } = kur($, on, P, { depo })
  const k: any = await $.command.run({ command: 'diffmod', args: 'cubemx' } as never)
  expect(k.text).toMatch(/CubeMX koruması bu projede KAPALI/)
  expect((await edit(DIS)).ret).toBe('')
  expect((await cagir({ tool: 'Write', file_path: '/p/Core/Src/main.c', content: 'x' })).ret).toMatch(/Edit ile/)   // Write engeli yerinde
  const a: any = await $.command.run({ command: 'diffmod', args: ' CubeMX ' } as never)
  expect(a.text).toMatch(/AÇIK/)
  expect((await edit(BAUD)).ret).toMatch(/CubeMX/)
  await $.command.run({ command: 'diffmod', args: '' } as never)
  expect((await edit(BAUD)).ret).toBe('')
})

test('senaryo: seçim oturumun başladığı klasöre bağlıdır; Claude "cd" yapınca kaybolmaz', async ($, on) => {
  let cwd = '/p'
  on('session.start', (_$: unknown, e: any) => e as never)
  on('command.register', () => ({ value: undefined }) as never)
  const { edit } = kur($, on, P, { cwd: () => cwd })
  await $.session.start({ cwd: '/p', surface: 'terminal', isInteractive: true } as never)
  await $.command.run({ command: 'diffmod', args: 'cubemx' } as never)
  cwd = '/p/Core/Src'
  expect((await edit(DIS)).ret).toBe('')
  const a: any = await $.command.run({ command: 'diffmod', args: 'cubemx' } as never)
  expect(a.text).toMatch(/AÇIK/)
  cwd = '/p'
  expect((await edit(BAUD)).ret).toMatch(/CubeMX/)
})

test('senaryo: daha önce kapatılmış proje yeni oturumda da kapalı, başka proje açık', async ($, on) => {
  const { edit } = kur($, on, P, { depo: { cubemxKapali: { '/baska': true } } })
  expect((await edit(DIS)).ret).toMatch(/CubeMX/)
})
test('senaryo: saklanan seçim okunur', async ($, on) => {
  const { edit } = kur($, on, P, { depo: { cubemxKapali: { '/p': true } } })
  expect((await edit(DIS)).ret).toBe('')
})

test('senaryo: Bash ile blok dışı yazma sonradan yakalanır ve modele söylenir; blok içi ve salt okuma sessiz', async ($, on) => {
  let is = (_d: Map<string, string>) => {}
  const { cagir, toast } = kur($, on, P, { bash: d => is(d) })
  const bash = (command: string) => cagir({ tool: 'Bash', command })
  is = d => d.set('/p/Core/Src/main.c', d.get('/p/Core/Src/main.c')!.replace('115200', '9600'))
  const r = await bash(`sed -i 's/115200/9600/' Core/Src/main.c`)
  expect(r.ret).toBe('')
  expect(r.not).toMatch(/CubeMX/)
  expect(r.not).toContain('huart2.Init.BaudRate = 115200;')
  expect(r.not).toMatch(/geri al/)
  expect(toast.length).toBe(1)
  is = d => d.set('/p/Core/Src/main.c', d.get('/p/Core/Src/main.c')!.replace('uint8_t rx;', 'uint8_t rx, tx;'))
  expect((await bash('sed -i s/rx/tx/ Core/Src/main.c')).not).toBe('')   // PV bloğunun içi
  is = () => {}
  expect((await bash('grep -n rx Core/Src/main.c')).not).toBe('')
  expect(toast.length).toBe(1)
})

test('senaryo: komutun bozduğu satır Edit ile (parça parça da) ve komutla geri alınabilir; yeni bozma yine durur', async ($, on) => {
  let is = (_d: Map<string, string>) => {}
  const { cagir, edit, d } = kur($, on, P, { bash: d => is(d) })
  const yol = '/p/Core/Src/main.c', bash = async (command: string) => (await cagir({ tool: 'Bash', command })).not
  is = d => d.set(yol, d.get(yol)!.replace('115200', '9600'))
  expect(await bash('python3 -c "..." Core/Src/main.c')).toMatch(/CubeMX/)
  is = d => d.set(yol, d.get(yol)!.replace('HAL_Init();', 'HAL_Init2();'))                // ikinci bozma: ilk hal unutulmaz
  expect(await bash('python3 -c "..." ./Core/Src/main.c')).toMatch(/CubeMX/)
  expect((await edit({ old_string: 'BaudRate = 9600;', new_string: 'BaudRate = 4800;' })).ret).toMatch(/CubeMX/)     // geri alma değil
  expect((await edit({ old_string: 'BaudRate = 9600;', new_string: 'BaudRate = 115200;' })).ret).toBe('')            // ilk parça
  expect((await edit({ old_string: 'MX_USART2_UART_Init();', new_string: 'bar();' })).ret).toMatch(/CubeMX/)
  expect((await edit({ old_string: '  MX_USART2_UART_Init();\n', new_string: '' })).ret).toMatch(/Silinen satır/)      // silmek de geri alma değil
  is = d => d.set(yol, d.get(yol)!.replace('HAL_Init2();', 'HAL_Init();'))
  expect(await bash("sed -i 's/HAL_Init2/HAL_Init/' Core/Src/main.c")).toBe('')                                      // kalan parça komutla
  expect(d.get(yol)).toBe(MAIN)
  expect((await edit({ old_string: 'HAL_Init();', new_string: 'HAL_Init2();' })).ret).toMatch(/CubeMX/)              // tamamlandıktan sonra serbestlik biter
})

test('senaryo: Bash — "cd" ile göreli yol ve Python betiği yakalanır; git ile geri alma uyarı üretmez', async ($, on) => {
  const boz = (d: Map<string, string>) => d.set('/p/Core/Src/main.c', d.get('/p/Core/Src/main.c')!.includes('115200') ? MAIN.replace('115200', '9600') : MAIN)
  const { cagir } = kur($, on, P, { bash: boz })
  const not = async (command: string) => (await cagir({ tool: 'Bash', command })).not
  expect(await not(`cd Core/Src && sed -i 's/115200/9600/' main.c`)).toMatch(/CubeMX/)
  expect(await not('git checkout -- Core/Src/main.c')).toBe('')
  expect(await not(`cd "/p/Core" && python3 - <<'EOF'\nopen('Src/main.c','w').write(x)\nEOF`)).toMatch(/CubeMX/)
  expect(await not('git -C /p restore Core/Src/main.c')).toBe('')
})

test('senaryo: kullanıcının blok dışı değişikliğini git ile atmak ya da dal değiştirmek uyarı üretmez', async ($, on) => {
  const { cagir, d } = kur($, on, { ...P, '/p/Core/Src/main.c': MAIN.replace('115200', '4800') }, { bash: d => d.set('/p/Core/Src/main.c', MAIN) })
  const r = await cagir({ tool: 'Bash', command: 'git checkout -- Core/Src/main.c' })
  expect([r.not, d.get('/p/Core/Src/main.c')]).toEqual(['', MAIN])
})

test('senaryo: Bash — Windows\'ta Git Bash yolu (/c/…) ve PowerShell aracı', async ($, on) => {
  const yol = 'C:/F4/Core/Src/main.c'
  let is = (_d: Map<string, string>) => {}
  const { cagir } = kur($, on, { 'C:/F4/F4.ioc': IOC, 'C:/F4/.mxproject': MX, [yol]: MAIN }, { cwd: 'C:\\F4', bash: d => is(d) })
  is = d => d.set(yol, d.get(yol)!.replace('115200', '9600'))
  expect((await cagir({ tool: 'Bash', command: 'sed -i s/115200/9600/ /c/F4/Core/Src/main.c' })).not).toMatch(/CubeMX/)
  is = d => d.set(yol, d.get(yol)!.replace('HAL_Init', 'HAL_Init2'))
  expect((await cagir({ tool: 'PowerShell', command: '(Get-Content Core\\Src\\main.c) -replace "HAL_Init","HAL_Init2" | Set-Content Core\\Src\\main.c' })).not).toMatch(/CubeMX/)
})

test('senaryo: KeepUserCode kapalıysa blok içi yazmada bir kez uyarılır', async ($, on) => {
  const { edit, toast } = kur($, on, { ...P, '/p/Deneme.ioc': IOC.replace('KeepUserCode=true', 'KeepUserCode=false') })
  const r = await edit(IC)
  expect(r.ret).toBe('')
  expect(r.not).toMatch(/Keep User Code/)
  expect(toast.length).toBe(1)
  expect((await edit({ old_string: 'uint8_t rx;', new_string: 'uint8_t rx, tx;' })).not).toBe('')   // aynı oturumda ikinci kez söylenmez
})
