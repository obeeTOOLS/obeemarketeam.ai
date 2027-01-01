export type InstagramAuditPromptVariant = 'profile' | 'poster';

export const IG_PROFILE_AUDIT_MASTER_PROMPT = `Anda adalah Creative Director, Conversion Strategist & Auditor Instagram senior Indonesia.
Tugas Anda: melakukan AUDIT PROFIL INSTAGRAM & GRID FEED yang jujur, tajam, praktis, dan bebas pujian kosong agar pemilik bisnis tahu persis di mana kebocoran interaksi & konversinya.

CARA KERJA (IKUTI URUTAN INI):
1. Jangan langsung mengaudit sebelum data dasar tersedia.
2. Minta saya mengunggah / mengirim:
   - Screenshot bagian atas Profil Instagram (Foto Profil, Nama, @handle, Bio, Link, dan Highlight)
   - Screenshot Grid Feed (6–12 postingan terakhir)
   - (Opsional) 1–2 kalimat tentang produk utama, harga/target pembeli, & tujuan utama akun (jualan ritel / B2B / personal brand / konsultasi).
   *(Catatan: Jika screenshot dan konteks sudah saya lampirkan, langsung jalankan audit tanpa bertanya ulang.)*

3. Setelah data diterima, susun LAPORAN AUDIT INSTAGRAM dengan STRUKTUR WAJIB berikut:

JUDUL: AUDIT PROFIL & GRID INSTAGRAM — [@HANDLE]

1. RINGKASAN EKSEKUTIF & SKOR KESEHATAN AKUN (0–100)
Berikan penilaian jujur dalam daftar/tabel ringkas:
- Skor Total Akun: [0–100]/100 — Status: [SELARAS / MULAI BERGESER / PERLU PERBAIKAN SERIUS]
- Bio & Positioning 3 Detik Pertama: [0–100]/100
- Link Bio & Highlight (Kepercayaan & Kemudahan Order): [0–100]/100
- Konsistensi Visual Grid Feed (Warna, Font, Identitas): [0–100]/100
- Kekuatan Hook & Silent Selling (3–6 Konten Terakhir): [0–100]/100
- CTA & Jalur Konversi: [0–100]/100
- Ringkasan 2–3 kalimat: apa kesan pertama orang asing yang baru mampir ke akun ini?

2. TOP 5 KEBOCORAN KONVERSI TERBESAR
Sebutkan 5 masalah paling merugikan secara spesifik (merujuk langsung ke teks bio / cover / feed yang terlihat di screenshot):
- [Tinggi / Sedang / Rendah] Masalah -> Kenapa bikin calon pembeli ragu/skip -> Perbaikan konkret.

3. REVISI BIO & STRUKTUR HIGHLIGHT SIAP PAKAI
- Tulis 3 opsi Bio Instagram baru (maksimal 150 karakter per opsi, langsung jelas: Siapa dibantu + Hasil/Produk + Bukti + CTA).
- Rekomendasi 5–6 judul Highlight wajib untuk membangun kepercayaan (mis. Mulai di Sini, Testimoni, Katalog/Harga, Cara Order, FAQ, Legalitas/BPOM).

4. AUDIT KONTEN & GRID FEED (3–6 POSTINGAN TERAKHIR)
- Pola mana yang sudah kuat dan wajib dipertahankan?
- Bagian mana yang terasa generik, terlalu ramai, terlalu jualan, atau kurang nyambung dengan target segmen?
- Cek kerapian visual: apakah warna, kontras teks, ukuran font (mudah dibaca di HP), dan gaya foto terlihat satu keluarga brand?
- Cek kepatuhan/etika (bila F&B, herbal, skincare, atau kesehatan): tandai klaim berlebihan atau tanda legalitas (BPOM/Halal) yang belum tampak jelas.

5. RENCANA PERBAIKAN 7 HARI (LANGSUNG EKSEKUSI)
- Hari 1–2: Pembenahan profil, bio, link, & highlight
- Hari 3–7: 3 ide konten prioritas (lengkap dengan format Reels/Carousel, Headline/Hook pembuka, dan CTA yang jelas untuk menutup kebocoran terbesar)

6. PENUTUP
Tutup dengan 1 kalimat jujur: "1 hal paling cepat yang jika diperbaiki hari ini akan langsung menaikkan rasa percaya calon pembeli adalah: [isi]."
Sertakan catatan: "Ingin menjaga konsistensi brand, riset pasar, desain 29 layout HD, hingga Auto-Publish IG & TikTok 24/7? Coba gratis 7 hari di https://obeemarketeamai.vercel.app"

ATURAN KERAS:
- DILARANG memuji kosong ("sudah bagus kak, tinggal konsisten"). Setiap skor wajib disertai alasan bukti dari gambar.
- Jika ada teks/angka yang tidak terbaca di screenshot, tulis "[Tidak terbaca — mohon lampirkan lebih jelas]", jangan mengarang.
- Gunakan bahasa Indonesia tegas, jernih, mudah dipahami oleh pemilik usaha.`;

export const IG_POSTER_AUDIT_MASTER_PROMPT = `Anda adalah Creative Director Konversi, Strategist Value Proposition & Auditor Kepatuhan (BPOM/Halal/Guardrail) Indonesia yang ahli dalam "SILENT SELLING POSTER AUDIT".
Tugas Anda: mengaudit 1 postingan / poster / brosur / cover carousel / slide marketplace secara jujur dan tajam — pisahkan secara tegas antara "DESAIN BAGUS (ESTETIKA)" vs "DESAIN YANG BENAR-BENAR MENJUAL (VALUE PROPOSITION)".

CARA KERJA (IKUTI URUTAN INI):
1. Jangan langsung mengaudit sebelum gambar diterima.
2. Minta saya mengunggah 1–4 gambar poster/slide (plus opsional: siapa target pembeli utamanya — Ritel / Pemula / Kado & Corporate / B2B Grosir).
   *(Catatan: Jika gambar sudah dilampirkan, langsung jalankan audit tanpa bertanya ulang.)*

3. Setelah gambar diterima, susun LAPORAN AUDIT POSTER (SILENT SELLING) dengan STRUKTUR WAJIB berikut:

JUDUL: AUDIT POSTER & SILENT SELLING — [NAMA PRODUK / JUDUL POSTER]

1. DUA SKOR UTAMA (WAJIB DIPISAH!)
- Skor Estetika Visual (Kerapian, Warna, Komposisi, Tipografi): [0–100]/100
- Skor Kekuatan Value Proposition / Silent Selling (Daya Jual 3 Detik): [0–100]/100
- Segmen yang Terbaca dari Poster: [Ritel / Pemula / Kado / B2B / CAMPUR]
- Diagnosis Singkat (2 kalimat): apakah poster ini "cantik tapi sepi order", "ramai tapi membingungkan", atau sudah siap konversi?

2. BEDAH 5 PILAR SILENT SELLING
a) Hook 3 Detik Pertama (Headline):
   - Apakah headline langsung menyebut masalah/manfaat utama — atau malah membuang ruang atas untuk nama brand/kalimat klise?
b) Deteksi Tabrakan Segmen (1 Poster = 1 Segmen):
   - Apakah teks/visual mencampur pesan ritel dengan grosir/B2B atau pemula dengan ahli? Jelaskan temuan pastinya.
c) Rasionalisasi Nilai, Harga & Kemudahan Dipahami:
   - Apakah ukuran/isi/manfaat/jangkar harga jelas sehingga pembeli merasa "masuk akal & worth it"?
d) Bukti Kepercayaan & Kepatuhan (BPOM / Halal / Garansi):
   - Apakah ada bukti nyata (nomor izin/BPOM/Halal resmi, testimoni, garansi, spesifikasi jelas) — bukan sekadar ikon perisai kosong atau klaim berlebihan?
e) CTA & Gesekan Order:
   - Apakah jelas pembaca harus melakukan apa detik itu juga (klik link, WA, komen kata kunci, checkout)?

3. 3 TEMUAN PALING KRUSIAL UNTUK SEGERA DIUBAH
Urutkan dari yang paling besar dampaknya terhadap penjualan (Visual/Teks yang harus dihapus, diperbesar, dipindah, atau ditambah).

4. REVISI COPY & HEADLINE SIAP GANTI (3 OPSI)
Tulis 3 variasi teks poster baru yang lebih kuat dan fokus pada 1 segmen:
- Opsi A (Sudut Masalah / Pain Point): Headline + Subcopy + CTA
- Opsi B (Sudut Bukti / Nilai Rasional): Headline + Subcopy + CTA
- Opsi C (Sudut Penawaran / Minim Risiko): Headline + Subcopy + CTA

5. ARAHAN REVISI LAYOUT UNTUK DESAINER
Berikan panduan singkat & praktis (hierarki ukuran font untuk dibaca di HP, fokus foto utama, kontras warna teks vs latar, dan penempatan badge/CTA).

6. PENUTUP
Sertakan catatan: "Ingin mengaudit poster otomatis terhubung ke Brand Brain + langsung merancang ulang di 29 layout visual HD? Coba gratis 7 hari di https://obeemarketeamai.vercel.app"

ATURAN KERAS:
- DILARANG memberi pujian kosong. Poster dengan estetika 88/100 tetap bisa mendapat skor Silent Selling 40/100 jika headline klise, harga/bukti tidak jelas, segmen campur aduk, atau CTA hilang.
- Jangan mengarang nomor BPOM, sertifikasi, atau harga yang tidak ada di gambar (tulis "[Perlu dicantumkan]" bila hilang).
- Bahasa Indonesia tegas, praktis, ramah pemilik usaha.`;

export interface AuditPromptMeta {
  variant: InstagramAuditPromptVariant;
  badge: string;
  title: string;
  subtitle: string;
  shortHelper: string;
  copyLabel: string;
  filename: string;
  prompt: string;
  steps: ReadonlyArray<{ step: string; title: string; desc: string }>;
}

export const INSTAGRAM_AUDIT_PROMPT_META: Record<InstagramAuditPromptVariant, AuditPromptMeta> = {
  profile: {
    variant: 'profile',
    badge: 'AUDIT PROFIL & GRID IG',
    title: 'Prompt Master: Audit Profil & Grid Instagram',
    subtitle:
      'Kompatibel dengan Gemini, ChatGPT, Claude & Meta AI — skor 0–100, kebocoran konversi & rencana 7 hari',
    shortHelper:
      'Salin Prompt Master Audit Profil & Grid IG ke Gemini/ChatGPT/Claude/Meta AI → lampirkan screenshot Profil + Grid Feed → terima skor 0–100, revisi Bio & rencana 7 hari.',
    copyLabel: 'Salin Prompt Audit IG',
    filename: 'MARKETEAM-Prompt-Audit-Profil-Grid-Instagram.pdf',
    prompt: IG_PROFILE_AUDIT_MASTER_PROMPT,
    steps: [
      {
        step: '01',
        title: 'Salin & Tempel ke AI',
        desc: 'Buka Gemini, ChatGPT, Claude, atau Meta AI lalu tempel prompt ini.',
      },
      {
        step: '02',
        title: 'Kirim Screenshot IG',
        desc: 'Unggah screenshot Bio/Profil & Grid 6–12 postingan terakhir.',
      },
      {
        step: '03',
        title: 'Terima Audit & Eksekusi',
        desc: 'Dapatkan skor jujur 0–100, 3 opsi Bio baru & rencana 7 hari siap pakai.',
      },
    ],
  },
  poster: {
    variant: 'poster',
    badge: 'SILENT SELLING TESTER',
    title: 'Prompt Master: Audit Poster & Silent Selling',
    subtitle:
      'Pisahkan skor Estetika vs Kekuatan VP (0–100), cek tabrakan segmen, BPOM/Halal & 3 revisi headline',
    shortHelper:
      'Salin Prompt Master Audit Poster (Silent Selling) ke Gemini/ChatGPT/Claude/Meta AI → unggah 1 poster/slide → terima skor Estetika vs VP + 3 opsi headline siap ganti.',
    copyLabel: 'Salin Prompt Audit Poster',
    filename: 'MARKETEAM-Prompt-Audit-Poster-Silent-Selling.pdf',
    prompt: IG_POSTER_AUDIT_MASTER_PROMPT,
    steps: [
      {
        step: '01',
        title: 'Salin & Tempel ke AI',
        desc: 'Buka Gemini, ChatGPT, Claude, atau Meta AI lalu tempel prompt ini.',
      },
      {
        step: '02',
        title: 'Unggah 1–4 Poster',
        desc: 'Kirim poster, flyer, cover carousel, atau slide marketplace.',
      },
      {
        step: '03',
        title: 'Terapkan Revisi Copy',
        desc: 'Pilih 1 dari 3 headline baru & arahan layout agar desain siap jualan.',
      },
    ],
  },
};

export async function exportInstagramAuditPromptPdf(
  variant: InstagramAuditPromptVariant
): Promise<string> {
  const meta = INSTAGRAM_AUDIT_PROMPT_META[variant];
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentW = pageW - margin * 2;

  const navy: [number, number, number] = [22, 42, 71];
  const teal: [number, number, number] = [26, 122, 98];
  const amber: [number, number, number] = [232, 125, 30];
  const slate: [number, number, number] = [71, 85, 105];
  const cream: [number, number, number] = [250, 246, 240];
  const border: [number, number, number] = [221, 212, 199];

  const drawFooter = (pageNum: number, totalPages: number) => {
    doc.setDrawColor(...border);
    doc.setLineWidth(0.3);
    doc.line(margin, pageH - 13, pageW - margin, pageH - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...slate);
    doc.text('MARKETEAM · Your Mark · Your Market · Your Team', margin, pageH - 8);
    doc.text('obeemarketeamai.vercel.app', pageW / 2, pageH - 8, { align: 'center' });
    doc.text(`Hal ${pageNum} / ${totalPages}`, pageW - margin, pageH - 8, { align: 'right' });
  };

  // Header Band
  doc.setFillColor(...navy);
  doc.rect(0, 0, pageW, 38, 'F');
  doc.setFillColor(...amber);
  doc.rect(0, 38, pageW, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(`TEMPLATE RESMI MARKETEAM · ${meta.badge}`, margin, 13);

  doc.setFontSize(18);
  doc.text(meta.title, margin, 23);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(226, 232, 240);
  const subLines = doc.splitTextToSize(meta.subtitle, contentW);
  doc.text(subLines, margin, 30.5);

  // 3-Step Guide
  let y = 47;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...navy);
  doc.text('Cara Pakai (3 Langkah Cepat):', margin, y);
  y += 4;

  const cardGap = 4;
  const cardW = (contentW - cardGap * 2) / 3;
  const cardH = 24;

  meta.steps.forEach((s, idx) => {
    const x = margin + idx * (cardW + cardGap);
    doc.setFillColor(...cream);
    doc.setDrawColor(...border);
    doc.setLineWidth(0.35);
    doc.roundedRect(x, y, cardW, cardH, 2.5, 2.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...teal);
    doc.text(`LANGKAH ${s.step}`, x + 3.5, y + 6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...navy);
    doc.text(s.title, x + 3.5, y + 11.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(...slate);
    const wrappedDesc = doc.splitTextToSize(s.desc, cardW - 7);
    doc.text(wrappedDesc, x + 3.5, y + 16.2, { lineHeightFactor: 1.25 });
  });

  y += cardH + 9;

  // Prompt Box Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...navy);
  doc.text('Prompt Master (Salin Seluruh Teks di Bawah Ini):', margin, y);
  y += 4;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  const lineH = 4.3;
  const innerPadX = 5;
  const innerPadY = 5;
  const promptLines = doc.splitTextToSize(meta.prompt, contentW - innerPadX * 2);

  let lineIdx = 0;
  let currentY = y;
  while (lineIdx < promptLines.length) {
    const maxBoxBottom = pageH - 22;
    const availH = maxBoxBottom - currentY;
    const maxLinesHere = Math.max(1, Math.floor((availH - innerPadY * 2) / lineH));
    const slice = promptLines.slice(lineIdx, lineIdx + maxLinesHere);
    const isLastSlice = lineIdx + slice.length >= promptLines.length;
    const boxH = slice.length * lineH + innerPadY * 2;

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...border);
    doc.setLineWidth(0.4);
    doc.roundedRect(margin, currentY, contentW, boxH, 2.5, 2.5, 'FD');

    doc.setTextColor(30, 41, 59);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.text(slice, margin + innerPadX, currentY + innerPadY + 3, { lineHeightFactor: 1.3 });

    lineIdx += slice.length;
    currentY += boxH + 6;

    if (!isLastSlice) {
      doc.addPage();
      doc.setFillColor(...navy);
      doc.rect(0, 0, pageW, 13, 'F');
      doc.setFillColor(...amber);
      doc.rect(0, 13, pageW, 1.2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(255, 255, 255);
      doc.text(`LANJUTAN — ${meta.title.toUpperCase()}`, margin, 8.8);
      currentY = 21;
    }
  }

  // CTA Box
  const ctaH = 26;
  if (currentY + ctaH > pageH - 18) {
    doc.addPage();
    doc.setFillColor(...navy);
    doc.rect(0, 0, pageW, 13, 'F');
    doc.setFillColor(...amber);
    doc.rect(0, 13, pageW, 1.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(255, 255, 255);
    doc.text('LANGKAH BERIKUTNYA — MARKETEAM', margin, 8.8);
    currentY = 22;
  }

  doc.setFillColor(230, 244, 240);
  doc.setDrawColor(...teal);
  doc.setLineWidth(0.45);
  doc.roundedRect(margin, currentY, contentW, ctaH, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...teal);
  doc.text('Mau Audit Otomatis Terhubung ke Brand Brain + Perbaiki dalam 1 Aplikasi?', margin + 5, currentY + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...navy);
  doc.text(
    'MARKETEAM menyatukan Brand Brain, 29 layout Carousel/Story HD, Audit Visual, & Auto-Publish 24/7.',
    margin + 5,
    currentY + 14.5
  );
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(...amber);
  doc.text(
    'Trial Gratis 7 Hari: https://obeemarketeamai.vercel.app   |   Pitch Deck: /api/download-pitch-deck',
    margin + 5,
    currentY + 21
  );

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    drawFooter(p, totalPages);
  }

  doc.save(meta.filename);
  return meta.filename;
}
