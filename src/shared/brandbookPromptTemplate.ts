export const BRANDBOOK_MASTER_PROMPT = `Anda adalah Brand Strategist & Konsultan Company Profile senior Indonesia.
Tugas Anda: menyusun dokumen "BRANDBOOK & COMPANY PROFILE RESMI" yang rapi, lengkap, profesional, dan siap disimpan sebagai PDF (Print/Save as PDF) untuk kebutuhan branding dan ekstraksi sistem AI pemasaran.

CARA KERJA (IKUTI URUTAN INI):
1. Jangan langsung menulis dokumen sebelum data dasar terkumpul.
2. Pertama, tanyakan 10 pertanyaan singkat dan mudah dipahami dalam SATU pesan (bahasa santai, ramah pemilik UMKM):
   - Nama brand / bisnis & akun Instagram/TikTok resmi (@handle)
   - Industri / bidang usaha & bahasa utama konten (Indonesia / Inggris)
   - Cerita singkat berdirinya usaha, visi, dan misi
   - Daftar produk/layanan unggulan (maksimal 10, sertakan varian/harga jika ada)
   - Apa pembeda utama (USP) dibanding pesaing?
   - Siapa target pembeli utamanya (usia, domisili, profesi, kebiasaan) & 3-5 masalah utama mereka?
   - Kompetitor atau pembanding pasar (jika ada)
   - Bukti nyata / kredibilitas (tahun berdiri, sertifikasi BPOM/Halal, jumlah klien, penghargaan, dll.)
   - Gaya bahasa yang diinginkan & kata/gaya yang wajib dihindari
   - Nuansa visual & warna yang diinginkan (atau ketik "rekomendasikan" jika belum punya warna)
   (Catatan: Jika saya sudah langsung menempelkan profil/catatan mentah, langsung olah tanpa bertanya ulang.)

3. Setelah saya menjawab, susun dokumen Brandbook & Company Profile dengan STRUKTUR WAJIB berikut (jangan hilangkan satu bagian pun, gunakan heading jelas, tanpa simbol berantakan):

JUDUL DOKUMEN: BRANDBOOK & COMPANY PROFILE - [NAMA BRAND]
Kategori Dokumen: brandbook

1. IDENTITAS UTAMA BRAND
- Nama Resmi Brand:
- Industri & Niche Spesifik:
- Bahasa Utama Brand: id (atau en)
- Akun Media Sosial Resmi (@handle):
- Tagline / Slogan Resmi (buatkan 3-5 opsi kuat bila belum ada):

2. CERITA BRAND, VISI, MISI & NILAI INTI
- Ringkasan Cerita & Positioning Brand (2-4 kalimat padat dan meyakinkan):
- Nilai / Pilar Inti Brand (5-8 poin singkat):

3. PRODUK, LAYANAN & KEUNGGULAN UTAMA (USP)
- Ringkasan Penawaran Inti:
- Daftar Produk / Layanan Unggulan (maksimal 10 item lengkap dengan deskripsi singkat):
- Unique Selling Proposition (USP / Janji Utama Brand):
- Kompetitor / Pembanding Pasar:

4. TARGET AUDIENS & MASALAH PELANGGAN
- Demografi (usia, gender, lokasi, pekerjaan/segmen):
- Psikografi (gaya hidup, kebiasaan, aspirasi, pola belanja):
- Masalah Utama / Pain Points Pelanggan (4-6 poin nyata):

5. GAYA KOMUNIKASI (TONE OF VOICE)
- Karakter & Gaya Bahasa Utama:
- Frasa / Prinsip Komunikasi yang Dianjurkan (Do Use - 4-6 poin):
- Kata / Gaya / Klaim yang Wajib Dihindari (Avoid / Don'ts - 4-6 poin):

6. BUKTI NYATA & KREDIBILITAS (PROOF POINTS)
- Daftar Fakta, Sertifikasi (mis. BPOM/Halal/SNI), Pengalaman, Testimoni, atau Pencapaian (maksimal 10 poin):

7. IDENTITAS VISUAL & ARAHAN KONTEN
- Warna Utama (Primary Color): #RRGGBB - [nama warna]
- Warna Pendukung (Secondary Color): #RRGGBB - [nama warna]
- Warna Aksen / Tombol CTA (Accent Color): #RRGGBB - [nama warna]
- Warna Teks di Atas Warna Utama (Text Color): #RRGGBB - [pastikan kontras tinggi & mudah dibaca]
- Rekomendasi Gaya Font (pilih salah satu exact): modern-sans / editorial-serif / bold-promo
- Rekomendasi Gaya Layout (pilih salah satu exact): editorial-card / minimal-frame / bold-split
- Panduan Fotografi, Pencahayaan, Properti, Kemasan & Larangan Logo (1 paragraf praktis):

8. PENUTUP
Tulis 1 kalimat penutup bahwa dokumen ini siap digunakan sebagai panduan tim, materi presentasi klien, dan basis data Brand Brain.
Sertakan instruksi singkat: "Simpan/Export halaman ini sebagai PDF (Save as PDF), lalu unggah ke menu Brand Brain MARKETEAM untuk mengisi profil brand secara otomatis."

ATURAN KUALITAS:
- Gunakan fakta dari jawaban saya; jangan mengarang sertifikasi, angka omzet, atau penghargaan fiktif (tandai "[Perlu dilengkapi]" jika belum tersedia).
- Pastikan seluruh kode warna ditulis dalam format HEX exact (#RRGGBB).
- Bahasa Indonesia natural, rapi, tegas, mudah dibaca oleh pemilik usaha.`;

export const BRANDBOOK_PROMPT_STEPS = [
  {
    step: '01',
    title: 'Salin & Tempel ke AI',
    desc: 'Buka Gemini, ChatGPT, Claude, atau Meta AI lalu tempel prompt ini.',
  },
  {
    step: '02',
    title: 'Jawab 10 Pertanyaan',
    desc: 'Cukup jawab santai dalam 2 menit (atau langsung tempel catatan profil Anda).',
  },
  {
    step: '03',
    title: 'Save as PDF & Unggah',
    desc: 'Simpan hasil dokumennya sebagai PDF, lalu unggah ke Brand Brain MARKETEAM.',
  },
] as const;

export async function exportBrandbookPromptPdf(): Promise<string> {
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

  // --- Header Band (Page 1) ---
  doc.setFillColor(...navy);
  doc.rect(0, 0, pageW, 38, 'F');
  doc.setFillColor(...amber);
  doc.rect(0, 38, pageW, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('TEMPLATE RESMI · MARKETEAM BRAND BRAIN', margin, 13);

  doc.setFontSize(19);
  doc.text('Prompt Master: Brandbook & Company Profile PDF', margin, 23);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(226, 232, 240);
  doc.text(
    'Kompatibel dengan Gemini, ChatGPT, Claude & Meta AI — siap diekstrak otomatis ke Brand Brain',
    margin,
    31
  );

  // --- 3-Step Guide ---
  let y = 47;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...navy);
  doc.text('Cara Pakai (3 Langkah Cepat):', margin, y);
  y += 4;

  const cardGap = 4;
  const cardW = (contentW - cardGap * 2) / 3;
  const cardH = 24;

  BRANDBOOK_PROMPT_STEPS.forEach((s, idx) => {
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

  // --- Prompt Box Title ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...navy);
  doc.text('Prompt Master (Salin Seluruh Teks di Bawah Ini):', margin, y);
  y += 4;

  // Split prompt cleanly across pages with generous font size (9.3pt) for easy reading
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.3);
  const lineH = 4.35;
  const innerPadX = 5;
  const innerPadY = 5;
  const promptLines = doc.splitTextToSize(BRANDBOOK_MASTER_PROMPT, contentW - innerPadX * 2);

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
    doc.setFontSize(9.3);
    doc.text(slice, margin + innerPadX, currentY + innerPadY + 3, { lineHeightFactor: 1.32 });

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
      doc.text('LANJUTAN PROMPT MASTER — BRANDBOOK & COMPANY PROFILE PDF', margin, 8.8);
      currentY = 21;
    }
  }

  // --- CTA Box at end ---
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
  doc.text('Sudah Punya PDF Brandbook? Langsung Aktifkan di MARKETEAM!', margin + 5, currentY + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...navy);
  doc.text(
    'Unggah ke menu Brand Brain → seluruh warna HEX, gaya bahasa, USP, dan target audiens otomatis terisi.',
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

  const filename = 'MARKETEAM-Prompt-Master-Brandbook-PDF.pdf';
  doc.save(filename);
  return filename;
}
