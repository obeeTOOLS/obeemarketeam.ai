import { useState } from 'react';
import {
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  Copy,
  Laptop,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wrench,
} from 'lucide-react';
import type { WorkspaceTab } from './TopNav';

interface HermesGuideSectionProps {
  onNavigate: (tab: WorkspaceTab) => void;
}

interface SetupStep {
  step: string;
  title: string;
  badge: string;
  accent: 'teal' | 'orange';
  summary: string;
  bullets: string[];
  commandLabel?: string;
  command?: string;
  note?: string;
}

const SETUP_STEPS: SetupStep[] = [
  {
    step: 'Langkah 01',
    title: 'Buat Bot Telegram & Ambil ID Akun Pribadi',
    badge: 'Telegram · 2 Menit',
    accent: 'teal',
    summary:
      'Satu bot Telegram yang sama dipakai untuk menerima alarm otomatis 24/7 dari MARKETEAM sekaligus menjadi ruang chat 2 arah dengan Hermes Agent.',
    bullets: [
      'Buka Telegram, cari @BotFather → kirim /newbot → beri nama & username berakhiran "bot" → simpan Token API (sekitar 46 karakter, contoh format: 123456789:AAFX...) sebagai TELEGRAM_BOT_TOKEN.',
      'Buka bot baru Anda lalu wajib klik tombol Start (/start) satu kali agar bot diizinkan mengirim pesan ke akun Anda.',
      'Cari @userinfobot di Telegram → klik Start → catat angka pada baris "Id" (hanya angka, bukan @username) sebagai TELEGRAM_CHAT_ID.',
    ],
  },
  {
    step: 'Langkah 02',
    title: 'Pasang 3 Environment Variables di Vercel & Unduh Paket Agency Hub',
    badge: 'Vercel & MARKETEAM',
    accent: 'orange',
    summary:
      'Hubungkan server produksi MARKETEAM ke Telegram dan kunci rahasia Bridge, lalu unduh file skill & konteks seluruh brand Anda.',
    bullets: [
      'Buat 1 kunci rahasia acak sendiri (minimal 24 karakter, bukan token Telegram) untuk menjadi kunci jembatan Bridge.',
      'Di Dashboard Vercel → Settings → Environment Variables (Production), tambahkan 3 variabel: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, dan HERMES_AGENT_API_KEY (isi dengan kunci rahasia Bridge Anda) → lalu Redeploy.',
      'Buka MARKETEAM → Content Queue → Agency Hub: pastikan indikator "API Key Bridge Aktif" berwarna hijau, klik "Sinkronkan Semua Riset ke Memori Brand", klik "Tes Alert Telegram" hingga masuk ke HP, lalu unduh MARKETEAM_HERMES_SKILL.md dan brands-context.json.',
    ],
    note: 'File SKILL.md dan brands-context.json tidak mengandung token/kunci rahasia apa pun sehingga aman disimpan dan diperbarui kapan saja.',
  },
  {
    step: 'Langkah 03',
    title: 'Pasang Ubuntu (WSL2) & Hermes Agent Gratis (Rp 0) di Windows 11',
    badge: 'Windows 11 · 1x Saja',
    accent: 'teal',
    summary:
      'Hermes Agent berjalan di lingkungan Linux WSL2 Ubuntu di Windows dengan mode bawaan Nous Research gratis (tanpa akun dan tanpa API key LLM berbayar).',
    bullets: [
      'Buka PowerShell (Run as Administrator) → jalankan: wsl --install -d Ubuntu → lalu lakukan Restart penuh Windows.',
      'Buka aplikasi Ubuntu dari Start Menu Windows, buat username & password UNIX (password memang tidak tampil saat diketik).',
      'Jalankan perintah instalasi di bawah di Ubuntu. Saat wizard Hermes muncul, pilih "Free, start now - no account, no API key" (nous/welcome free), telemetry "No thanks", dan background login service "n".',
    ],
    commandLabel: 'Perintah Instalasi Prasyarat & Hermes di Ubuntu',
    command:
      'sudo apt update && sudo apt install -y curl git build-essential && curl -fsSL https://raw.githubusercontent.com/NousResearch/hermes-agent/main/scripts/install.sh | bash && source ~/.bashrc',
  },
  {
    step: 'Langkah 04',
    title: 'Pasang Skill MARKETEAM, Konteks Brand & Kunci Bridge di Ubuntu',
    badge: 'Koneksi Bridge',
    accent: 'orange',
    summary:
      'Salin 2 file unduhan dari folder Downloads Windows ke workspace Hermes dan simpan kunci Bridge yang sama persis dengan Vercel.',
    bullets: [
      'Salin MARKETEAM_HERMES_SKILL.md dan brands-context.json dari folder Downloads Windows ke direktori skill Hermes & folder home Ubuntu (sesuaikan <USER_WINDOWS> dengan nama folder user Windows Anda, misalnya USER).',
      'Simpan MARKETEAM_HERMES_API_KEY (nilai sama persis dengan HERMES_AGENT_API_KEY di Vercel) secara tersembunyi ke ~/.bashrc dan ~/.hermes/.env — pastikan ditempel 1 kali saja (cek jumlah karakternya).',
      'Uji koneksi dengan perintah verifikasi: pastikan skill marketeam-agency-bridge berstatus enabled dan endpoint /capabilities mengembalikan JSON MARKETEAM Agency Bridge v1.0 dengan telegramConfigured: true.',
    ],
    commandLabel: 'Salin File Skill + Simpan Kunci Bridge + Tes Koneksi',
    command: `mkdir -p ~/.hermes/skills/marketeam-agency-bridge && \\
cp /mnt/c/Users/<USER_WINDOWS>/Downloads/MARKETEAM_HERMES_SKILL.md ~/.hermes/skills/marketeam-agency-bridge/SKILL.md && \\
cp /mnt/c/Users/<USER_WINDOWS>/Downloads/brands-context.json ~/.hermes/skills/marketeam-agency-bridge/brands-context.json && \\
cp /mnt/c/Users/<USER_WINDOWS>/Downloads/brands-context.json ~/brands-context.json

sed -i '/MARKETEAM_HERMES_API_KEY/d' ~/.bashrc ~/.hermes/.env 2>/dev/null; \\
read -s -p "Tempel Kunci Bridge (HERMES_AGENT_API_KEY) 1x lalu Enter: " K && echo "" && \\
echo "export MARKETEAM_HERMES_API_KEY='$K'" >> ~/.bashrc && \\
echo "MARKETEAM_HERMES_API_KEY=$K" >> ~/.hermes/.env && \\
source ~/.bashrc && echo "Panjang kunci: \${#MARKETEAM_HERMES_API_KEY} karakter"

hermes skills list | grep -i marketeam && \\
curl -s -H "Authorization: Bearer $MARKETEAM_HERMES_API_KEY" https://obeemarketeamai.vercel.app/api/agent-bridge/capabilities`,
  },
  {
    step: 'Langkah 05',
    title: 'Aktivasi Pertama Hermes (Verifikasi Browser 1x)',
    badge: 'Aktivasi Free Tier',
    accent: 'teal',
    summary:
      'Pada pemakaian pertama mode gratis nous/welcome, Hermes meminta 1 kali verifikasi anti-bot singkat di browser.',
    bullets: [
      'Jalankan perintah: hermes di Ubuntu.',
      'Jika muncul tautan portal.nousresearch.com/challenge?code=... (pesan "gio: Operation not supported" di WSL2 adalah normal), salin tautan tersebut dan buka manual di Chrome/Edge Windows.',
      'Selesaikan verifikasi hingga tampil "VERIFIED — You\'re all set", tutup tab browser, lalu kembali ke Ubuntu. Jika tampilan terminal sempat macet/kotor, tekan Ctrl+C 2x lalu jalankan hermes lagi.',
    ],
    commandLabel: 'Menjalankan Chat Hermes di Terminal Ubuntu',
    command: 'hermes',
  },
  {
    step: 'Langkah 06',
    title: 'Aktifkan Mode Chat 2 Arah dari Telegram HP (Hermes Gateway)',
    badge: 'Telegram 2 Arah',
    accent: 'orange',
    summary:
      'Hubungkan Telegram Bot langsung ke Hermes agar Anda bisa mengirim perintah riset & konten dari HP dan menerima balasan instan, terkunci khusus untuk akun Anda.',
    bullets: [
      'Jika masih berada di dalam chat Hermes (>), ketik /exit lalu Enter (atau Ctrl+C 2x) sampai kembali ke prompt Ubuntu (~$).',
      'Jalankan perintah di bawah untuk menyimpan TELEGRAM_BOT_TOKEN (~46 karakter), TELEGRAM_ALLOWED_USERS (ID angka Telegram Anda), dan GATEWAY_ALLOW_ALL_USERS=false ke ~/.hermes/.env.',
      'Nyalakan gateway dengan: hermes gateway run (atau hermes -p default gateway restart jika daemon sudah berjalan). Kirim 1 pesan ke bot dari Telegram HP, lalu ketuk /sethome 1x agar chat tersebut ditetapkan sebagai saluran utama laporan & cron.',
    ],
    commandLabel: 'Simpan Konfigurasi Telegram 2 Arah & Jalankan Gateway',
    command: `sed -i '/^TELEGRAM_BOT_TOKEN=/d; /^TELEGRAM_ALLOWED_USERS=/d; /^GATEWAY_ALLOW_ALL_USERS=/d' ~/.hermes/.env 2>/dev/null; \\
read -s -p "1) Tempel TELEGRAM_BOT_TOKEN 1x lalu Enter: " T && echo "" && \\
read -p "2) Ketik/tempel ID angka Telegram Anda lalu Enter: " U && \\
printf "TELEGRAM_BOT_TOKEN=%s\\nTELEGRAM_ALLOWED_USERS=%s\\nGATEWAY_ALLOW_ALL_USERS=false\\n" "$T" "$U" >> ~/.hermes/.env && \\
echo "OK! Panjang token: \${#T} karakter | User diizinkan: $U"

hermes gateway run`,
    note: 'Pastikan panjang token Telegram sekitar 45–46 karakter. Jika terlihat ~92 karakter berarti tertempel 2 kali — bersihkan dengan perintah Troubleshooting di bawah.',
  },
];

const DAILY_OPERATIONS: Array<{
  code: string;
  title: string;
  when: string;
  command: string;
  detail: string;
}> = [
  {
    code: '01',
    title: 'Nyalakan Asisten Telegram 2 Arah (Setelah PC Nyala / Restart)',
    when: 'Setiap mulai kerja',
    command: 'hermes gateway run',
    detail:
      'Buka aplikasi Ubuntu dari Start Menu Windows, jalankan perintah ini, lalu boleh di-minimize ke taskbar. Selama jendela ini terbuka, bot Telegram HP aktif membalas perintah Anda. (Jika muncul pesan gateway sudah aktif, gunakan: hermes -p default gateway restart).',
  },
  {
    code: '02',
    title: 'Buka Mode Chat Langsung di Layar PC',
    when: 'Saat kerja di terminal',
    command: 'hermes',
    detail:
      'Dipakai bila ingin berdiskusi panjang di layar PC atau menguji skill secara langsung. Ketik /exit (pakai garis miring) atau tekan Ctrl+C 2x untuk keluar ke terminal Ubuntu.',
  },
  {
    code: '03',
    title: 'Impor Draft JSON Buatan Hermes ke Content Queue MARKETEAM',
    when: 'Setelah Hermes buat file draft',
    command: 'clip.exe < ~/draft-hermes.json',
    detail:
      'Menyalin isi file ~/draft-hermes.json langsung ke clipboard Windows tanpa repot copy-paste manual (jika sedang di dalam chat Hermes, tambahkan tanda seru di depan: ! clip.exe < ~/draft-hermes.json). Lalu buka MARKETEAM → Agency Hub → tab Hermes Agent → kotak Impor Draft (JSON) → Ctrl+V → Impor sebagai Draft Baru.',
  },
  {
    code: '04',
    title: 'Perbarui Memori Brand Saat Ada Brand / Riset Baru',
    when: 'Setiap ada update Brand Brain',
    command:
      'cp /mnt/c/Users/<USER_WINDOWS>/Downloads/brands-context.json ~/brands-context.json && cp ~/brands-context.json ~/.hermes/skills/marketeam-agency-bridge/brands-context.json',
    detail:
      'Klik "Sinkronkan Semua Riset ke Memori Brand" lalu unduh ulang brands-context.json dari Agency Hub MARKETEAM, kemudian jalankan perintah ini agar Hermes selalu membaca daftar brand dan riset terbaru.',
  },
];

const TELEGRAM_PROMPT_TEMPLATES: Array<{
  category: string;
  title: string;
  accent: 'teal' | 'orange' | 'navy' | 'purple';
  prompt: string;
  outputHint: string;
}> = [
  {
    category: 'Riset Audiens',
    title: 'Gali Pain-Point & Ide Konten Brand',
    accent: 'teal',
    prompt:
      'Gunakan skill marketeam-agency-bridge. Ambil konteks brand "obeeAcademy" dari ~/brands-context.json, jalankan riset audience lewat endpoint MARKETEAM (/research/audience), lalu kirimkan ringkasan 3 pain-point utama beserta 3 ide konten singkatnya ke sini.',
    outputHint: 'Memanggil /api/agent-bridge/research/audience dan membalas langsung di Telegram.',
  },
  {
    category: 'Radar Algoritma',
    title: 'Cek Tren Algoritma Platform Terbaru',
    accent: 'orange',
    prompt:
      'Gunakan skill marketeam-agency-bridge. Jalankan riset algoritma Instagram terbaru untuk brand "Sawetu Botanical" dari ~/brands-context.json lewat endpoint MARKETEAM (/research/algorithm), lalu rangkum 3 hal yang harus diprioritaskan minggu ini.',
    outputHint: 'Memanggil /api/agent-bridge/research/algorithm berbasis konteks Brand Brain.',
  },
  {
    category: 'Celah Kompetitor',
    title: 'Audit Celah Konten Kompetitor',
    accent: 'navy',
    prompt:
      'Gunakan skill marketeam-agency-bridge. Jalankan riset kompetitor untuk brand "NusaSkin Lab" dari ~/brands-context.json lewat endpoint MARKETEAM (/research/competitor), lalu sebutkan 3 celah konten yang belum digarap lawan.',
    outputHint: 'Memanggil /api/agent-bridge/research/competitor dan menyaring angle konten baru.',
  },
  {
    category: 'News / YouTube → Konten',
    title: 'Ubah Link Berita atau YouTube Jadi Draft',
    accent: 'purple',
    prompt:
      'Gunakan skill marketeam-agency-bridge. Ambil brand "obeeAcademy" dari ~/brands-context.json, lalu ubah link berikut menjadi 2 ide konten Instagram (Carousel & Reels) lewat endpoint MARKETEAM (/generate/news atau /generate/youtube): [TEMPEL_LINK_DI_SINI]',
    outputHint: 'Cocok saat menemukan berita/video bagus dari HP — langsung kirim link ke bot Telegram.',
  },
  {
    category: 'Story & Threads Cepat',
    title: 'Paket IG Story Harian atau Threads',
    accent: 'teal',
    prompt:
      'Gunakan skill marketeam-agency-bridge. Untuk brand "Gekrafs Batu" dari ~/brands-context.json, buatkan paket IG Story harian 4 frame lengkap dengan ide stiker interaktif lewat endpoint MARKETEAM (/generate/story).',
    outputHint: 'Bisa juga ganti menjadi /generate/threads untuk naskah 5 postingan Threads.',
  },
  {
    category: 'Produksi ke Queue (JSON)',
    title: 'Buat Paket Draft JSON Siap Impor ke MARKETEAM',
    accent: 'orange',
    prompt:
      'Gunakan skill marketeam-agency-bridge. Ambil konteks brand "obeeAcademy" dari ~/brands-context.json, jalankan riset audience, lalu buat 2 draft konten dalam format JSON array valid sesuai schema Impor Draft MARKETEAM. Simpan JSON murni ke ~/draft-hermes.json dan kirim ringkasan judulnya ke sini.',
    outputHint:
      'Lanjutkan di Ubuntu dengan: clip.exe < ~/draft-hermes.json lalu tempel di Agency Hub → Impor Draft.',
  },
];

const TROUBLESHOOTING_ITEMS: Array<{
  symptom: string;
  cause: string;
  fix: string;
  fixCommand?: string;
}> = [
  {
    symptom: 'Muncul kotak "Dangerous Command" saat Hermes memanggil MARKETEAM',
    cause:
      'Pengaman bawaan Hermes aktif saat menjalankan skrip python -c untuk memanggil API eksternal.',
    fix: 'Pastikan URL yang dipanggil adalah obeemarketeamai.vercel.app/api/agent-bridge/*, lalu pilih "2. Allow for this session" dan tekan Enter.',
  },
  {
    symptom: 'Muncul "Hermes Agent has been suspended" ([1]+ Stopped hermes)',
    cause: 'Tombol Ctrl+Z sempat tertekan sehingga sesi Hermes ter-pause di latar belakang.',
    fix: 'Ketik fg lalu tekan Enter untuk melanjutkan sesi, atau ketik hermes untuk membuka sesi baru.',
    fixCommand: 'fg',
  },
  {
    symptom: 'Token Telegram atau Kunci Bridge tertempel 2 kali (panjang dobel, mis. 92 karakter)',
    cause: 'Input tersembunyi (read -s) tidak menampilkan karakter sehingga klik kanan / paste kadang terpicu 2x.',
    fix: 'Gunakan perintah pembersih otomatis di bawah (memotong token Telegram 92 karakter menjadi 46 karakter & menguji koneksi bot), lalu restart gateway.',
    fixCommand: `python3 -c '
import pathlib, urllib.request, json
p = pathlib.Path.home() / ".hermes" / ".env"
lines = p.read_text().splitlines()
new_lines, tok = [], ""
for ln in lines:
    if ln.startswith("TELEGRAM_BOT_TOKEN="):
        v = ln.split("=", 1)[1].strip()
        if len(v) % 2 == 0 and v[:len(v)//2] == v[len(v)//2:]:
            v = v[:len(v)//2]
        tok = v
        new_lines.append("TELEGRAM_BOT_TOKEN=" + v)
    else:
        new_lines.append(ln)
p.write_text("\\n".join(new_lines) + "\\n")
r = json.loads(urllib.request.urlopen(f"https://api.telegram.org/bot{tok}/getMe").read())
print("OK! Panjang token:", len(tok), "| Bot aktif:", r["result"]["username"])
' && hermes -p default gateway restart`,
  },
  {
    symptom: 'Ketik "exit" di chat Hermes tapi malah dibalas "Keluar."',
    cause: 'Perintah sistem di dalam chat Hermes wajib diawali garis miring (/).',
    fix: 'Ketik /exit lalu Enter, atau tekan Ctrl+C 2 kali hingga muncul prompt Ubuntu (~$).',
    fixCommand: '/exit',
  },
  {
    symptom: 'hermes gateway run menampilkan "already serves profile default"',
    cause: 'Layanan gateway sudah berjalan di latar belakang sebelumnya.',
    fix: 'Gunakan perintah restart agar gateway memuat ulang konfigurasi terbaru di ~/.hermes/.env.',
    fixCommand: 'hermes -p default gateway restart',
  },
  {
    symptom: 'Chat dari Telegram HP tidak dibalas oleh bot',
    cause: 'Jendela Ubuntu tertutup, PC baru di-restart, atau gateway belum menyala.',
    fix: 'Buka aplikasi Ubuntu di Windows, jalankan hermes gateway run (tunggu tulisan "Connected to Telegram (polling mode)"), lalu minimize jendelanya.',
    fixCommand: 'hermes gateway run',
  },
];

const HERMES_ROADMAP_PHASES: Array<{
  phase: string;
  status: 'done' | 'next' | 'planned';
  statusLabel: string;
  title: string;
  summary: string;
  items: string[];
}> = [
  {
    phase: 'Tahap 01',
    status: 'done',
    statusLabel: 'SELESAI',
    title: 'Fondasi Data, Memori Riset & Pengaman Operasional',
    summary:
      'Memastikan seluruh data agensi aman, konsisten pada WIB (GMT+7), dan riset tiap brand tersimpan permanen untuk dipakai semua agen AI.',
    items: [
      'Cloud Queue Daily Auto-Snapshot Backup (otomatis 1x/hari WIB) + Restore Aman tanpa menimpa visual atau jadwal aktif.',
      'Memori Riset per Brand (kompetitor, suara audiens, aturan algoritma) otomatis disuntikkan ke seluruh agen AI.',
      'Konfirmasi Delivered asli dari server QStash untuk status Published, Auto-Arsip 7/14/30 hari, penguncian penuh zona waktu WIB, dan pengaman Visual Studio agar slide jadi tidak tertimpa draf lama.',
    ],
  },
  {
    phase: 'Tahap 02',
    status: 'done',
    statusLabel: 'SELESAI',
    title: 'Agency Hub, Jalur Telegram & Hermes Agent Bridge',
    summary:
      'Membangun jembatan server yang aman agar Hermes Agent dapat memanggil kemampuan riset & produksi MARKETEAM serta mengirim laporan ke Telegram.',
    items: [
      'Panel khusus Super Admin "Agency Hub & Hermes" di Content Queue (tab Backup, Memori & Telegram, serta Hermes Bridge).',
      'Endpoint API Bridge aman (/api/agent-bridge/*) dengan autentikasi Bearer key terverifikasi (timing-safe) dan rate limiter.',
      'Ekspor 1-klik brands-context.json dan file SKILL.md siap pasang di workspace Hermes, ditambah fitur Impor Draf JSON dari Hermes langsung masuk ke Content Queue sebagai Draft baru.',
    ],
  },
  {
    phase: 'Tahap 03',
    status: 'done',
    statusLabel: 'SELESAI · AKTIF',
    title: 'Menghubungkan Hermes Agent, MARKETEAM Bridge & Telegram 2 Arah',
    summary:
      'Hermes Agent (Windows WSL2 Ubuntu · gratis Rp 0) sudah terhubung aktif ke MARKETEAM Agency Bridge, mengenali seluruh brand, menghasilkan draft JSON, dan aktif 2 arah via Telegram HP.',
    items: [
      '3 Environment Variables aktif di Vercel (HERMES_AGENT_API_KEY, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID) & alarm Telegram 24/7 terverifikasi.',
      'Hermes Agent terpasang di WSL2 Ubuntu dengan skill marketeam-agency-bridge & brands-context.json aktif.',
      'Uji koneksi Bridge, riset audience → draft JSON, serta Telegram Gateway 2 arah (/sethome + kunci khusus user ID pemilik) telah teruji berjalan lancar.',
    ],
  },
  {
    phase: 'Tahap 04',
    status: 'next',
    statusLabel: 'TAHAP BERIKUTNYA',
    title: 'Always-On 24/7 (VPS Opsional) & Ekspansi Skenario Bisnis',
    summary:
      'Setelah mesin agensi internal stabil berjalan, opsional pindahkan Hermes ke VPS Linux kecil agar aktif 24/7 meski PC mati, lalu kembangkan ke otomasi lanjutan.',
    items: [
      'Opsional Always-On 24/7: salin folder ~/.hermes ke VPS Linux kecil agar Telegram 2 arah & cron briefing pagi berjalan tanpa menyalakan PC.',
      'Skenario 2 — Paket Retainer "AI Agency Ops": hadirkan laporan riset mingguan + brief pagi + draf konten siap review sebagai layanan bernilai tambah untuk klien.',
      'Skenario 3 & 4 — Push Draf Langsung ke Cloud Queue (status Draft, manusia tetap pegang Approve & Schedule) serta Self-Learning Loop dari hasil audit Post-Publish Lab.',
    ],
  },
];

const HERMES_GUARDRAIL_PRINCIPLES = [
  {
    code: '01',
    title: 'Manusia Pegang Kendali Approve & Publish',
    desc: 'Hermes hanya melakukan riset, menyusun draf, dan mengirim ringkasan ke Telegram. Jadwal tayang QStash/Make.com dan hasil Visual Studio tidak pernah diubah otomatis.',
  },
  {
    code: '02',
    title: 'Kunci API & Akses Bot Terkunci Privat',
    desc: 'Token & API key hanya disimpan di Vercel dan ~/.hermes/.env (tidak pernah di kode/browser), dan TELEGRAM_ALLOWED_USERS mengunci bot agar hanya merespons akun Telegram pemilik.',
  },
  {
    code: '03',
    title: 'Satu Sumber Kebenaran Brand Brain',
    desc: 'Setiap kali ada brand baru atau pembaruan besar di Brand Brain / Memori Riset, cukup unduh ulang brands-context.json dari Agency Hub lalu salin menimpa file di Ubuntu.',
  },
];

export function HermesGuideSection({ onNavigate }: HermesGuideSectionProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (id: string, text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        setCopiedId(id);
        window.setTimeout(() => {
          setCopiedId((prev) => (prev === id ? null : prev));
        }, 1800);
      });
    }
  };

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <div className="bg-[#162A47] text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-[#5EEAD4]">
            <Bot className="w-3.5 h-3.5" />
            <span>BUKU PANDUAN KHUSUS SUPER ADMIN · HERMES AGENT × MARKETEAM × TELEGRAM</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight">
            Panduan Lengkap Setting &amp; Cara Pakai Hermes Agent (Mode Gratis Rp 0 + Telegram 2 Arah)
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
            Dokumentasi menyeluruh dari instalasi awal Windows 11 (WSL2 Ubuntu), koneksi Bridge MARKETEAM, aktivasi chat Telegram 2 arah, template perintah siap pakai, hingga troubleshooting cepat.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('queue')}
          className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-[#162A47] bg-[#5EEAD4] hover:bg-[#2DD4BF] rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Buka Agency Hub &amp; Hermes</span>
        </button>
      </div>

      {/* Cloud 24/7 vs PC Local Architecture Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#EEF7F4]/70 border border-[#1A7A62]/40 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14634F]">
              <Cloud className="w-4 h-4 shrink-0" />
              <span>TETAP JALAN 24/7 (Meski PC / Ubuntu Mati)</span>
            </span>
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-white text-[#14634F] border border-[#B6DDD2]">
              CLOUD VERCEL + QSTASH
            </span>
          </div>
          <ul className="space-y-1 text-xs text-[#162A47] leading-relaxed">
            <li>• <strong>Auto-Publish terjadwal</strong> (QStash → Make.com → Instagram/Sosmed) sesuai jam WIB.</li>
            <li>• <strong>Alarm otomatis ke Telegram HP</strong> setiap kali pengiriman Webhook/QStash gagal.</li>
            <li>• <strong>Aplikasi MARKETEAM</strong>, Cloud Sync lintas perangkat, &amp; Daily Auto-Backup Firestore.</li>
          </ul>
        </div>

        <div className="bg-[#FFFBF5] border border-[#E87D1E]/50 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B45309]">
              <Laptop className="w-4 h-4 shrink-0" />
              <span>BUTUH UBUNTU TERBUKA DI PC (Mode Gratis Rp 0)</span>
            </span>
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-white text-[#B45309] border border-[#FCD34D]">
              LOKAL WSL2 UBUNTU
            </span>
          </div>
          <ul className="space-y-1 text-xs text-[#162A47] leading-relaxed">
            <li>• <strong>Balas chat 2 arah Telegram oleh Hermes</strong> dan tugas cron lokal Hermes.</li>
            <li>• Jendela Ubuntu boleh di-<strong>minimize</strong> ke taskbar agar tidak mengganggu layar kerja.</li>
            <li>• Jika ditutup/PC mati, tidak ada yang rusak — cukup buka Ubuntu &amp; jalankan <code className="font-mono text-[11px] bg-white px-1 py-0.5 rounded border border-[#E6DFD5]">hermes gateway run</code> lagi (atau pindah folder <code className="font-mono text-[11px]">~/.hermes</code> ke VPS bila ingin 24/7).</li>
          </ul>
        </div>
      </div>

      {/* SECTION A: Step-by-Step Setup Guide */}
      <div className="space-y-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#1A7A62]">
            <Terminal className="w-3.5 h-3.5" />
            <span>BAGIAN A · PANDUAN SETTING DARI NOL (6 LANGKAH)</span>
          </div>
          <h3 className="text-base font-bold text-[#162A47] mt-0.5">
            Urutan Lengkap Menghubungkan MARKETEAM × Hermes Agent × Telegram 2 Arah
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Panduan rujukan lengkap bila suatu saat perlu memasang ulang di komputer baru, memindahkan ke VPS, atau mengecek konfigurasi yang sudah aktif.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {SETUP_STEPS.map((item) => {
            const isTeal = item.accent === 'teal';
            const copyKey = `setup-${item.step}`;
            const isCopied = copiedId === copyKey;
            return (
              <div
                key={item.step}
                className={`bg-white rounded-xl p-5 border flex flex-col justify-between gap-3 ${
                  isTeal ? 'border-[#1A7A62]/40' : 'border-[#E87D1E]/50'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={`block w-7 h-1.5 rounded-full ${
                          isTeal ? 'bg-[#1A7A62]' : 'bg-[#E87D1E]'
                        }`}
                      />
                      <span className="font-mono text-xs font-bold text-[#162A47]">
                        {item.step}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-[#FAF6F0] text-[#475569] border border-[#E6DFD5]">
                      {item.badge}
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-[#162A47] leading-snug">{item.title}</h4>
                  <p className="text-xs text-[#475569] leading-relaxed">{item.summary}</p>

                  <ol className="space-y-1.5 text-xs text-[#162A47] list-decimal pl-4 pt-0.5">
                    {item.bullets.map((bullet, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {bullet}
                      </li>
                    ))}
                  </ol>
                </div>

                {item.command && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#475569]">
                        {item.commandLabel || 'Perintah Terminal'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(copyKey, item.command!)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded border border-[#E6DFD5] bg-[#FAF6F0] hover:bg-[#EFE7DC] text-[#162A47] transition-colors"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3 h-3 text-[#1A7A62]" />
                            <span className="text-[#1A7A62]">Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Salin</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-3 bg-[#0F172A] text-[#E2E8F0] rounded-lg text-[11px] font-mono overflow-x-auto leading-relaxed whitespace-pre-wrap break-all">
                      {item.command}
                    </pre>
                  </div>
                )}

                {item.note && (
                  <div className="p-2.5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg text-[11px] text-[#334155] leading-relaxed">
                    <strong className="text-[#162A47]">Catatan:</strong> {item.note}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION B: Daily Operations Cheat Sheet */}
      <div className="pt-6 border-t border-[#E6DFD5] space-y-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#D26D14]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>BAGIAN B · PANDUAN CARA PAKAI SEHARI-HARI</span>
          </div>
          <h3 className="text-base font-bold text-[#162A47] mt-0.5">
            4 Perintah Harian yang Paling Sering Dipakai di Ubuntu
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Cukup simpan 4 perintah singkat ini untuk menghidupkan asisten Telegram, menyalin draft JSON ke MARKETEAM, dan memperbarui memori brand.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DAILY_OPERATIONS.map((op) => {
            const copyKey = `daily-${op.code}`;
            const isCopied = copiedId === copyKey;
            return (
              <div
                key={op.code}
                className="bg-white border border-[#E6DFD5] rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#162A47]">
                      {op.code}. {op.title}
                    </span>
                    <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-[#EEF7F4] text-[#14634F] border border-[#B6DDD2] whitespace-nowrap">
                      {op.when}
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">{op.detail}</p>
                </div>
                <div className="flex items-center justify-between gap-2 p-2.5 bg-[#0F172A] rounded-lg">
                  <code className="text-[11px] font-mono text-[#5EEAD4] break-all">
                    {op.command}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy(copyKey, op.command)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded bg-white/10 hover:bg-white/20 text-white shrink-0 transition-colors"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3 h-3 text-[#5EEAD4]" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Salin</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION C: Ready-to-Use Telegram / Hermes Prompt Library */}
      <div className="pt-6 border-t border-[#E6DFD5] space-y-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#6D28D9]">
            <MessageSquareText className="w-3.5 h-3.5" />
            <span>BAGIAN C · KATALOG PERINTAH SIAP PAKAI (TELEGRAM HP &amp; CHAT HERMES)</span>
          </div>
          <h3 className="text-base font-bold text-[#162A47] mt-0.5">
            Contoh Chat &amp; Perintah Agensi yang Bisa Langsung Anda Kirim dari Telegram HP
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Klik Salin, ganti nama brand sesuai kebutuhan (salah satu dari 11 brand di Brand Brain), lalu kirim langsung ke bot Telegram Anda.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {TELEGRAM_PROMPT_TEMPLATES.map((tpl, idx) => {
            const copyKey = `prompt-${idx}`;
            const isCopied = copiedId === copyKey;
            const borderClass =
              tpl.accent === 'teal'
                ? 'border-[#1A7A62]/40'
                : tpl.accent === 'orange'
                  ? 'border-[#E87D1E]/50'
                  : tpl.accent === 'purple'
                    ? 'border-[#6D28D9]/40'
                    : 'border-[#162A47]/30';
            const badgeClass =
              tpl.accent === 'teal'
                ? 'text-[#14634F] bg-[#EEF7F4]'
                : tpl.accent === 'orange'
                  ? 'text-[#B45309] bg-[#FEF3C7]'
                  : tpl.accent === 'purple'
                    ? 'text-[#6D28D9] bg-[#F5F3FF]'
                    : 'text-[#162A47] bg-[#F1F5F9]';
            return (
              <div
                key={tpl.title}
                className={`bg-white border ${borderClass} rounded-xl p-4 flex flex-col justify-between gap-3`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded ${badgeClass}`}
                    >
                      {tpl.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(copyKey, tpl.prompt)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded border border-[#E6DFD5] bg-[#FAF6F0] hover:bg-[#EFE7DC] text-[#162A47] transition-colors"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3 h-3 text-[#1A7A62]" />
                          <span className="text-[#1A7A62]">Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                  </div>
                  <h4 className="text-xs font-bold text-[#162A47] leading-snug">{tpl.title}</h4>
                  <p className="p-2.5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg text-[11px] text-[#162A47] leading-relaxed font-mono">
                    {tpl.prompt}
                  </p>
                </div>
                <p className="text-[11px] text-[#64748B] leading-snug">{tpl.outputHint}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION D: Quick Troubleshooting */}
      <div className="pt-6 border-t border-[#E6DFD5] space-y-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#DF5B42]">
            <Wrench className="w-3.5 h-3.5" />
            <span>BAGIAN D · TROUBLESHOOTING CEPAT</span>
          </div>
          <h3 className="text-base font-bold text-[#162A47] mt-0.5">
            Solusi Cepat untuk Kendala Umum Saat Menjalankan Hermes &amp; Ubuntu
          </h3>
        </div>

        <div className="overflow-x-auto border border-[#E6DFD5] rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF6F0] border-b border-[#E6DFD5] text-[#475569]">
                <th className="py-2.5 px-4 font-semibold">Kendala / Pesan di Layar</th>
                <th className="py-2.5 px-4 font-semibold">Penyebab</th>
                <th className="py-2.5 px-4 font-semibold">Solusi Cepat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DFD5] bg-white">
              {TROUBLESHOOTING_ITEMS.map((row, idx) => {
                const copyKey = `fix-${idx}`;
                const isCopied = copiedId === copyKey;
                return (
                  <tr key={row.symptom} className="hover:bg-[#FAF6F0]/60">
                    <td className="py-3 px-4 font-semibold text-[#162A47] align-top min-w-[210px]">
                      {row.symptom}
                    </td>
                    <td className="py-3 px-4 text-[#475569] align-top min-w-[180px]">
                      {row.cause}
                    </td>
                    <td className="py-3 px-4 text-[#162A47] align-top space-y-2 min-w-[260px]">
                      <div>{row.fix}</div>
                      {row.fixCommand && (
                        <div className="flex items-start justify-between gap-2 p-2 bg-[#0F172A] rounded-lg">
                          <code className="text-[10px] font-mono text-[#5EEAD4] whitespace-pre-wrap break-all">
                            {row.fixCommand}
                          </code>
                          <button
                            type="button"
                            onClick={() => handleCopy(copyKey, row.fixCommand!)}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold rounded bg-white/10 hover:bg-white/20 text-white shrink-0"
                          >
                            {isCopied ? (
                              <Check className="w-3 h-3 text-[#5EEAD4]" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION E: Roadmap Progress & 3 Security Guardrails */}
      <div className="pt-6 border-t border-[#E6DFD5] space-y-4">
        <div>
          <h3 className="text-base font-bold text-[#162A47]">
            Status Peta Jalan Integrasi (Tahap 01–04) &amp; Pengaman Operasional
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Tahap 01 s.d. Tahap 03 sudah aktif penuh. Fokus berikutnya (opsional): Always-On VPS 24/7 &amp; ekspansi layanan agensi.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {HERMES_ROADMAP_PHASES.map((item) => {
            const isDone = item.status === 'done';
            const isNext = item.status === 'next';
            const borderClass = isDone
              ? 'border-[#1A7A62]/45 bg-white'
              : isNext
                ? 'border-[#E87D1E]/70 bg-[#FFFBF5]'
                : 'border-[#CBD5E1] bg-white';
            const badgeClass = isDone
              ? 'bg-[#EEF7F4] text-[#14634F] border-[#B6DDD2]'
              : isNext
                ? 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]'
                : 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]';
            const barClass = isDone
              ? 'bg-[#1A7A62]'
              : isNext
                ? 'bg-[#E87D1E]'
                : 'bg-[#64748B]';

            return (
              <div
                key={item.phase}
                className={`border ${borderClass} rounded-xl p-5 flex flex-col justify-between gap-3`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={`block w-7 h-1.5 rounded-full ${barClass}`}
                      />
                      <span className="font-mono text-xs font-bold text-[#162A47]">
                        {item.phase}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-bold rounded border ${badgeClass}`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      <span>{item.statusLabel}</span>
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-[#162A47] leading-snug">{item.title}</h4>
                  <p className="text-xs text-[#475569] leading-relaxed">{item.summary}</p>
                  <ul className="space-y-1.5 text-xs text-[#162A47] pt-1">
                    {item.items.map((point, idx) => (
                      <li key={idx} className="leading-relaxed">
                        • {point}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {HERMES_GUARDRAIL_PRINCIPLES.map((rule) => (
            <div
              key={rule.code}
              className="p-3.5 bg-[#FAF6F0]/90 border border-[#E6DFD5] rounded-xl space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#162A47]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#1A7A62] shrink-0" />
                  <span>{rule.title}</span>
                </span>
                <span className="font-mono text-[11px] font-semibold text-[#1A7A62] tabular-nums">
                  {rule.code}
                </span>
              </div>
              <p className="text-xs text-[#475569] leading-relaxed">{rule.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
