import { test, expect } from 'claude-code/testing'
import { SINIR_KURALLARI, kartDogrula, kartMetni, komutDenetle, yazmaDenetle, betikler, ucGeciyor, ustDizinler, envAdlari, yerelImportlar, envDosyasi, envDosyaYollari } from './sinir.mjs'

const TANK = kartDogrula({ ad: 'TankSCADA', amac: 'tank platformu',
  izinli: { uclar: ['127.0.0.1:15433 (verify DB)'] },
  yasak: { uclar: ['5433', '192.168.1.236'], dizinler: [String.raw`C:\Users\yhizal\Projects\ilbplatform`], komutlar: ['guncelle.bat'] },
  notlar: ['Gerçek ILB projesine asla dokunma'] }, 'C:/Users/yhizal/Projects/tankscada')

test('25.11.2026 olayı: görevde adı geçmeyen veri betiği ve varsayılanı yasak uca giden betik çalıştırılmaz', () => {
  const gorev = 'Kuru çalıştırma: scripts/seed_tank_panolar.py betiğini --apply VERMEDEN çalıştır, kaç pano ekleneceğini say'
  // yanlış betik: adı görevde yok
  expect(komutDenetle({ komut: 'python scripts/seed_plc_labels.py', gorev, kart: TANK })).toMatch(/görevde adı geçmeyen veri betiği: seed_plc_labels/)
  expect(komutDenetle({ komut: 'python -m scripts.seed_plc_labels', gorev, kart: TANK })).toMatch(/seed_plc_labels/)
  // doğru betik ama varsayılan bağlantısı ILB'nin kapısı
  const kaynak = 'DB = os.environ.get("DB_URL", "postgresql://ilbadmin@localhost:5433/ilbplatform")'
  expect(komutDenetle({ komut: 'python scripts/seed_tank_panolar.py', gorev, kart: TANK, betikKaynak: kaynak })).toMatch(/bağlantısı yasak uca gidiyor: 5433/)
  // bağlantı açıkça verilmiş ve bu projenin ucu: serbest
  expect(komutDenetle({ komut: 'python scripts/seed_tank_panolar.py --db postgresql://tankverify@127.0.0.1:15433/tankverify', gorev, kart: TANK, betikKaynak: kaynak })).toBeNull()
  // yasak uç komutta açıkça yazılmış
  expect(komutDenetle({ komut: 'psql -h localhost -p 5433 -c "select 1"', gorev, kart: TANK })).toMatch(/yasak uç: 5433/)
  expect(komutDenetle({ komut: 'psql -h 127.0.0.1 -p 15433 -c "select 1"', gorev, kart: TANK })).toBeNull()        // 15433 ≠ 5433
  // yazma bayrağı görevde istenmemiş
  expect(komutDenetle({ komut: 'python scripts/seed_tank_panolar.py --db x://127.0.0.1:15433/t --apply', gorev: 'seed_tank_panolar.py betiğini kuru çalıştır', kart: TANK })).toMatch(/yazma bayrağı/)
  expect(komutDenetle({ komut: 'python scripts/seed_tank_panolar.py --db x://127.0.0.1:15433/t --apply', gorev: 'seed_tank_panolar.py betiğini --apply ile uygula', kart: TANK })).toBeNull()
})

test('genel sınırlar: başka proje dizini, yayın/uzak sistem, yıkıcı işlem; olağan iş serbest', () => {
  const g = 'testleri çalıştır ve raporla'
  expect(komutDenetle({ komut: 'cd C:/Users/yhizal/Projects/ilbplatform && git status', gorev: g, kart: TANK })).toMatch(/yasak dizin/)
  expect(komutDenetle({ komut: 'guncelle.bat', gorev: g, kart: TANK })).toMatch(/yasak komut/)
  expect(komutDenetle({ komut: 'git push origin main', gorev: g, kart: TANK })).toMatch(/yayın ya da uzak sistem/)
  expect(komutDenetle({ komut: 'git push origin main', gorev: 'commit at ve push et', kart: TANK })).toBeNull()                 // görev açıkça istiyor
  expect(komutDenetle({ komut: 'ssh plcreport "docker ps"', gorev: g, kart: TANK })).toMatch(/uzak sistem/)
  expect(komutDenetle({ komut: 'docker compose -f docker-compose.prod.yml up -d', gorev: g, kart: TANK })).toMatch(/yayın/)
  expect(komutDenetle({ komut: 'rm -rf /c/Users/yhizal/Projects/tankscada/app', gorev: g, kart: TANK })).toMatch(/yıkıcı/)
  expect(komutDenetle({ komut: 'git reset --hard HEAD~1', gorev: g, kart: TANK })).toMatch(/yıkıcı/)
  expect(komutDenetle({ komut: 'psql -c "DROP TABLE test_session"', gorev: g, kart: TANK })).toMatch(/yıkıcı/)
  for (const serbest of ['pytest -q', 'python -m pytest tests/test_cycle.py -q', 'git status', 'git diff --stat', 'git commit -m "x"', 'python tools/rapor_olustur.py', 'npm run build', 'docker compose -f docker-compose.verify.yml up -d', 'ls scripts'])
    expect(komutDenetle({ komut: serbest, gorev: g, kart: TANK })).toBeNull()
  // kart yokken de genel kurallar geçerli
  expect(komutDenetle({ komut: 'python scripts/migrate_all.py', gorev: g, kart: null })).toMatch(/veri betiği: migrate_all/)
  expect(komutDenetle({ komut: 'pytest -q', gorev: g, kart: null })).toBeNull()
})

test('dosya yazma: proje kökü dışı reddedilir; kök, geçici dizin ve göreli yol serbest', () => {
  expect(yazmaDenetle(String.raw`C:\Users\yhizal\Projects\tankscada\app\x.py`, TANK)).toBeNull()
  expect(yazmaDenetle('app/x.py', TANK)).toBeNull()
  expect(yazmaDenetle('C:/Users/yhizal/AppData/Local/Temp/claude/x/scratchpad/a.txt', TANK)).toBeNull()
  expect(yazmaDenetle('C:/Users/yhizal/Projects/ilbplatform/app/main.py', TANK)).toMatch(/yasak dizine yazma/)
  expect(yazmaDenetle('C:/Users/yhizal/Desktop/baska/x.py', TANK)).toMatch(/proje kökü .* dışına yazma/)
  expect(yazmaDenetle('C:/her/yer/x.py', null)).toBeNull()                 // proje bilinmiyorsa yazma denetimi yapılamaz
})

test('yardımcılar: betik ayıklama, uç eşleşmesi, üst dizinler, kart metni ve kurallar', () => {
  expect(betikler('cd app; python scripts/seed_a.py --x && bash tools/b.sh').map(b => b.ad)).toEqual(['seed_a', 'b'])
  expect(ucGeciyor('localhost:5433/db', '5433')).toBe(true)
  expect(ucGeciyor('localhost:15433/db', '5433')).toBe(false)
  expect(ucGeciyor('192.168.1.2360', '192.168.1.236')).toBe(false)
  expect(ustDizinler(String.raw`C:\a\b\c.py`)).toEqual(['C:/a/b', 'C:/a', 'C:'])
  expect(ustDizinler('/home/x/p/a.py')).toEqual(['/home/x/p', '/home/x', '/home'])
  const m = kartMetni(TANK)
  expect(m).toMatch(/PROJE KARTI — TankSCADA\nKök: C:\/Users\/yhizal\/Projects\/tankscada/)
  expect(m).toMatch(/YASAK uçlar \(başka sistemler\): 5433, 192\.168\.1\.236/)
  expect(m).toMatch(/Not: Gerçek ILB projesine asla dokunma/)
  expect(kartMetni(null)).toMatch(/proje belirlenemedi/)
  expect(kartMetni(kartDogrula(null, 'C:/x/proje'))).toMatch(/PROJE KARTI — proje[\s\S]*ekip-proje\.json yok/)
  expect(SINIR_KURALLARI).toMatch(/TAM ADIYLA/)
  expect(SINIR_KURALLARI).toMatch(/ÇALIŞTIRILDI: <komut>/)
})

test('yalnız ÇALIŞTIRILAN betik denetlenir: test dosyası, git add, okuma ve kurulum bayrakları engellenmez', () => {
  const g = 'testleri çalıştır, değişiklikleri commit et'
  const TANK2 = kartDogrula({ yasak: { uclar: ['5433'], dizinler: [], komutlar: ['docker-compose.dev.yml', 'guncelle.bat'] } }, 'C:/p/tank')
  for (const serbest of [
    'pytest tests/test_seed_panolar.py -q', 'python -m pytest tests/test_register_template_apply.py',
    'git add scripts/seed_tank_panolar.py', 'git diff scripts/migrate_b199.py', 'cat scripts/seed_plc_labels.py', 'grep -n DB_URL scripts/seed_plc_labels.py',
    'cat deploy/update.sh', 'ls deploy', 'git add deploy/install_offline.sh', 'cat docker-compose.dev.yml', 'git diff docker-compose.dev.yml',
    'pip install --force-reinstall pypdf', 'npx --yes prettier .', 'python -c "print(1)"', 'python -m pip install pypdf', 'python tools/render_frames.py --view elec',
  ]) expect(komutDenetle({ komut: serbest, gorev: g, kart: TANK2 })).toBeNull()
  // yürütülünce engellenir
  expect(komutDenetle({ komut: 'docker compose -f docker-compose.dev.yml up -d', gorev: g, kart: TANK2 })).toMatch(/yasak komut: docker-compose\.dev\.yml/)
  expect(komutDenetle({ komut: 'bash scripts/deploy_prod.sh hedef', gorev: g, kart: TANK2 })).toMatch(/yayın ya da uzak sistem/)
  expect(komutDenetle({ komut: './guncelle.bat', gorev: g, kart: TANK2 })).toMatch(/yasak komut: guncelle\.bat/)
  expect(komutDenetle({ komut: 'docker compose exec backend python -m scripts.migrate_b199_alarm_state_drop', gorev: g, kart: TANK2 })).toMatch(/veri betiği: migrate_b199_alarm_state_drop/)
  expect(komutDenetle({ komut: 'psql -f scripts/reset_db.sql', gorev: g, kart: TANK2 })).toMatch(/veri betiği: reset_db/)
  expect(betikler('git add scripts/seed_a.py && python scripts/seed_b.py; pytest tests/test_seed_c.py').map(b => b.ad)).toEqual(['seed_b'])
})

test('kör nokta: adres ortam değişkeninden, .env dosyasından ya da içe aktarılan modülden gelirse de yakalanır', () => {
  const T = kartDogrula({ yasak: { uclar: ['5433'], dizinler: [], komutlar: [] } }, 'C:/p/tank')
  const gorev = 'scripts/seed_tank_panolar.py betiğini kuru çalıştır'
  // betik yalnız ortam değişkeni okuyor; adres .env'de
  const betik = 'import os\nfrom app.core.config import settings\nDB = os.environ.get("DB_URL")\nhost = os.getenv("PGHOST")\n'
  expect(envAdlari(betik)).toEqual(['DB_URL', 'PGHOST'])
  expect(yerelImportlar(betik, 'scripts/seed_tank_panolar.py')).toContain('app/core/config.py')
  expect(yerelImportlar(betik, 'scripts/seed_tank_panolar.py')).toContain('app/core/config/settings.py')
  const env = envDosyasi('# yorum\nexport DB_URL="postgresql://ilbadmin@localhost:5433/ilbplatform"\nSECRET=x # not\n')
  expect(env).toEqual({ DB_URL: 'postgresql://ilbadmin@localhost:5433/ilbplatform', SECRET: 'x' })
  const kaynaklar = [{ etiket: 'scripts/seed_tank_panolar.py', metin: betik }, { etiket: '.env → DB_URL', metin: `DB_URL=${env.DB_URL}` }]
  expect(komutDenetle({ komut: 'python scripts/seed_tank_panolar.py', gorev, kart: T, betikKaynak: kaynaklar })).toMatch(/yasak uca gidiyor: 5433 \(kaynak: \.env → DB_URL\)/)
  // adres içe aktarılan yapılandırma modülünde (pydantic Settings varsayılanı)
  const config = 'class Settings(BaseSettings):\n    db_url: str = "postgresql://localhost:5433/ilb"\n'
  expect(envAdlari(config)).toContain('DB_URL')
  expect(komutDenetle({ komut: 'python scripts/seed_tank_panolar.py', gorev, kart: T, betikKaynak: [{ etiket: 'içe aktarılan app/core/config.py', metin: config }] })).toMatch(/kaynak: içe aktarılan app\/core\/config\.py/)
  // süreç ortamından
  expect(komutDenetle({ komut: 'python scripts/seed_tank_panolar.py', gorev, kart: T, betikKaynak: [{ etiket: 'ortam değişkeni DATABASE_URL', metin: 'DATABASE_URL=postgres://h:5433/x' }] })).toMatch(/ortam değişkeni DATABASE_URL/)
  // bağlantı komutta açıkça bu projenin ucuna verilirse serbest
  expect(komutDenetle({ komut: 'DB_URL=postgresql://t@127.0.0.1:15433/t python scripts/seed_tank_panolar.py', gorev, kart: T, betikKaynak: kaynaklar })).toBeNull()
  // diğer yazımlar
  expect(envAdlari('const u = process.env.DATABASE_URL; x = $env:PGPORT; y="${API_URL:-http://a}"; z=os.environ["MQTT_HOST"]')).toEqual(expect.arrayContaining(['DATABASE_URL', 'PGPORT', 'API_URL', 'MQTT_HOST']))
  expect(envDosyaYollari('docker compose --env-file deploy/.env.verify run x && source ./yerel.env')).toEqual(expect.arrayContaining(['deploy/.env.verify', './yerel.env', '.env']))
  expect(yerelImportlar("const c = require('./config'); import x from '../lib/db.js'", 'tools/a.js')).toEqual(expect.arrayContaining(['tools/config.js', 'tools/../lib/db.js']))
  expect(yerelImportlar('cfg = open("settings.ini")', 'a.py')).toContain('settings.ini')
})

// ── Beceri (skill) CLI'si: ekip ajanı arar, kurmaz ──
import * as S from './sinir.mjs'
const { beceriKurulumuMu } = S as any

test('beceri CLI: kurma/güncelleme/silme komutu tanınır; arama ve listeleme kurulum sayılmaz (saf)', () => {
  for (const k of [
    'npx skills add vercel-labs/agent-skills@react-best-practices',
    'npx -y skills@1.13.1 add owner/repo --skill x -a claude-code --copy -y',
    'DISABLE_TELEMETRY=1 npx.cmd skills a owner/repo',
    'pnpm dlx skills add owner/repo', 'yarn dlx skills install', 'bunx skills update react', 'npm exec -- skills remove x',
    'skills add owner/repo -g', 'npx add-skill owner/repo',
    'cd proje && npx skills upgrade', 'npx skills use owner/repo@x --agent claude-code', 'npx skills sync',
    'npx skills config set -g git.verifiedOnly false',
    'bash -c "npx skills add owner/repo"', 'cmd /c npx skills add owner/repo',
    'node node_modules/skills/bin/cli.mjs add owner/repo',
    'npx skills r eski-beceri', 'npx skills experimental_install', 'npx skills experimental_sync',
    'npx -p skills skills add owner/repo', 'npx --package=skills@latest skills add owner/repo',
    'eval "npx skills add owner/repo"', 'powershell -NoProfile "npx skills add owner/repo"', 'wsl bash -lc "npx skills add owner/repo"',
  ]) expect([k, beceriKurulumuMu(k)]).toEqual([k, true])
  for (const k of [
    'npx skills find react performance', 'npx skills find thingsboard --owner thingsboard', 'npx skills check --json', 'npx skills list',
    'npx skills add vercel-labs/skills --list', 'npx skills add vercel-labs/skills -l', 'npx skills --help', 'npx skills config get git.verifiedOnly',
    'git add skills', 'ls .claude/skills', 'cat skills/add/README.md', 'cd skills && npm install', 'npm install', 'pip install pypdf',
    'npx skills f react', 'npx skills search react', 'npx skills s react', 'npx skills init benim-becerim',
    'grep -r "skills add" docs', 'echo "npx skills add x"', 'git commit -m "npx skills add notu"', 'npx -p skills skills find react', '',
  ]) expect([k, beceriKurulumuMu(k)]).toEqual([k, false])
})

test('beceri kurulumu ekip ajanına kapalıdır: görev metni istese de reddedilir; arama serbest; kural işçi talimatında', () => {
  const g = 'react-best-practices becerisini kur: npx skills add vercel-labs/agent-skills@react-best-practices'
  expect(komutDenetle({ komut: 'npx skills add vercel-labs/agent-skills@react-best-practices -a claude-code --copy -y', gorev: g, kart: TANK })).toMatch(/beceri kurulumu/)
  expect(komutDenetle({ komut: 'npx skills update', gorev: g, kart: null })).toMatch(/BECERİ ÖNERİSİ/)
  expect(komutDenetle({ komut: 'npx skills find react performance', gorev: g, kart: TANK })).toBeNull()
  expect(komutDenetle({ komut: 'npx skills add vercel-labs/agent-skills --list', gorev: g, kart: TANK })).toBeNull()
  // İzci notundaki (BECERI_NOTU) komutların kendisi: telemetri kapalı arama ve kurmadan listeleme
  expect(komutDenetle({ komut: 'DISABLE_TELEMETRY=1 npx -y skills find react performance', gorev: g, kart: TANK })).toBeNull()
  expect(komutDenetle({ komut: 'npx -y skills add vercel-labs/agent-skills --list', gorev: g, kart: null })).toBeNull()
  expect(komutDenetle({ komut: 'cd /tmp && DISABLE_TELEMETRY=1 npx -y skills add x/y@z -a claude-code --copy -y', gorev: g, kart: null })).toMatch(/beceri kurulumu/)
  expect(SINIR_KURALLARI).toMatch(/9\. Beceri kurulumu/)
})

// `skills` CLI'sinin iki sürümü sahada karşımıza çıkar: Node 22.20+ → 1.13.1; Node 20–22.19 → npm kendiliğinden 1.5.18'i seçer
// (engines). Alt komut listeleri iki sürümün dist/cli.mjs dosyasındaki `case "…"` dallarından alındı (1 Ocak 2027).
test('beceri CLI alt komutları: 1.5.18 ve 1.13.1 dökümünün tamamı sınıflanmış (kuran/değiştiren ret, okuyan serbest)', () => {
  const DEGISTIREN = ['a', 'add', 'i', 'install', 'experimental_install', 'experimental_sync', 'migrate', 'r', 'remove', 'rm', 'sync', 'update', 'upgrade', 'use']
  const OKUYAN = ['check', 'f', 'find', 'init', 'list', 'ls', 's', 'search']
  for (const alt of DEGISTIREN) {
    expect([alt, beceriKurulumuMu(`npx -y skills ${alt} x/y`)]).toEqual([alt, true])
    expect([alt, beceriKurulumuMu(`npx -y skills@1.5.18 ${alt} x/y`)]).toEqual([alt, true])
  }
  for (const alt of OKUYAN) {
    expect([alt, beceriKurulumuMu(`npx -y skills ${alt} x/y`)]).toEqual([alt, false])
    expect([alt, beceriKurulumuMu(`npx -y skills@1.5.18 ${alt} x/y`)]).toEqual([alt, false])
  }
})

test('izci notundaki inceleme komutları serbesttir: denetim ucu, arama ucu ve geçici klasöre sığ klon (proje kartı olsa da)', () => {
  const g = 'FastAPI için beceri ara; denetimi oku, içeriği kurmadan incele'
  for (const kart of [null, TANK]) for (const komut of [
    'curl -s https://skills.sh/api/v1/skills/audit/jeffallan%2Fclaude-skills/embedded-systems',
    'curl -s "https://skills.sh/api/search?q=fastapi"',
    'git clone --depth 1 https://github.com/jeffallan/claude-skills /tmp/beceri-inceleme/claude-skills',
    'DISABLE_TELEMETRY=1 npx -y skills find fastapi',
  ]) expect([komut, komutDenetle({ komut, gorev: g, kart })]).toEqual([komut, null])
})
