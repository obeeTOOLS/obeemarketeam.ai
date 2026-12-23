import { jsPDF } from 'jspdf';
import { DEFAULT_BUSINESS_MACHINE_URL } from './businessMachineBridge';
import {
  DEFAULT_CUTFLOW_STUDIO_URL,
  DEFAULT_OBEEMOTION_STUDIO_URL,
  DEFAULT_OBEEMOTION_URL,
} from './obeeMotionBridge';
import { getWibTodayYmd } from '../shared/marketingTypes';

export type GuidePdfScope = 'complete' | 'ecosystem' | 'hermes';

type Rgb = [number, number, number];

const NAVY: Rgb = [22, 42, 71];
const TEAL: Rgb = [26, 122, 98];
const CYAN: Rgb = [14, 116, 144];
const ORANGE: Rgb = [232, 125, 30];
const BURNT_ORANGE: Rgb = [194, 65, 12];
const SLATE_DARK: Rgb = [30, 41, 59];
const SLATE_MUTED: Rgb = [100, 116, 139];
const BORDER_LIGHT: Rgb = [226, 220, 210];
const CREAM_BG: Rgb = [250, 246, 240];
const MINT_BG: Rgb = [240, 253, 250];
const AMBER_BG: Rgb = [255, 247, 237];
const WHITE: Rgb = [255, 255, 255];

function cleanText(raw: string): string {
  return String(raw || '')
    .replace(/\r\n/g, '\n')
    .replace(/[\u2018\u2019\u201A]/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/\u2014/g, ' - ')
    .replace(/\u2013/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '-')
    .replace(/\u00B7/g, '|')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2197/g, '')
    .replace(/\u2265/g, '>=')
    .replace(/\u2264/g, '<=')
    .replace(/\u00F7/g, '/')
    .replace(/\u00D7/g, 'x')
    .replace(/\u2713|\u2714/g, '[v]')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF]/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

class GuidePdfBuilder {
  doc: jsPDF;
  pageWidth: number;
  pageHeight: number;
  marginX = 16;
  topY = 22;
  bottomLimit: number;
  y: number;
  contentWidth: number;
  runningTitle: string;

  constructor(runningTitle: string) {
    this.doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    this.pageWidth = this.doc.internal.pageSize.getWidth();
    this.pageHeight = this.doc.internal.pageSize.getHeight();
    this.contentWidth = this.pageWidth - this.marginX * 2;
    this.bottomLimit = this.pageHeight - 17;
    this.y = this.topY;
    this.runningTitle = cleanText(runningTitle);
  }

  private setFill(rgb: Rgb) {
    this.doc.setFillColor(rgb[0], rgb[1], rgb[2]);
  }

  private setDraw(rgb: Rgb) {
    this.doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
  }

  private setText(rgb: Rgb) {
    this.doc.setTextColor(rgb[0], rgb[1], rgb[2]);
  }

  ensureSpace(neededHeight: number) {
    if (this.y + neededHeight > this.bottomLimit) {
      this.doc.addPage();
      this.y = this.topY;
    }
  }

  drawCoverHeader(params: {
    eyebrow: string;
    title: string;
    subtitle: string;
    dateLabel: string;
    pills: string[];
  }) {
    const headerHeight = 56;
    this.setFill(NAVY);
    this.doc.rect(0, 0, this.pageWidth, headerHeight, 'F');

    // Bottom accent stripe
    this.setFill(ORANGE);
    this.doc.rect(0, headerHeight, this.pageWidth, 2, 'F');

    // Eyebrow
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(8.5);
    this.setText([94, 234, 212]);
    this.doc.text(cleanText(params.eyebrow).toUpperCase(), this.marginX, 13);

    // Date on right
    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(8);
    this.setText([203, 213, 225]);
    this.doc.text(cleanText(params.dateLabel), this.pageWidth - this.marginX, 13, {
      align: 'right',
    });

    // Main Title
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(18);
    this.setText(WHITE);
    const titleLines = this.doc.splitTextToSize(cleanText(params.title), this.contentWidth);
    this.doc.text(titleLines, this.marginX, 23);

    // Subtitle
    const afterTitleY = 23 + titleLines.length * 7;
    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(9.5);
    this.setText([226, 232, 240]);
    const subLines = this.doc.splitTextToSize(cleanText(params.subtitle), this.contentWidth);
    this.doc.text(subLines.slice(0, 3), this.marginX, afterTitleY);

    // Pills strip inside cover bottom
    let pillX = this.marginX;
    const pillY = headerHeight - 8.5;
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(7.5);
    for (const pill of params.pills) {
      const label = cleanText(pill);
      const pillW = this.doc.getTextWidth(label) + 6;
      if (pillX + pillW > this.pageWidth - this.marginX) break;
      this.setFill([35, 61, 99]);
      this.doc.roundedRect(pillX, pillY - 3.8, pillW, 5.4, 1.5, 1.5, 'F');
      this.setText([248, 250, 252]);
      this.doc.text(label, pillX + 3, pillY);
      pillX += pillW + 2.5;
    }

    this.y = headerHeight + 9;
  }

  drawChapterHeader(code: string, title: string, accent: Rgb = TEAL) {
    this.ensureSpace(16);
    if (this.y > this.topY + 2) {
      this.y += 3.5;
    }

    // Badge
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(7.5);
    const badgeText = cleanText(code).toUpperCase();
    const badgeW = this.doc.getTextWidth(badgeText) + 5;
    this.setFill(accent);
    this.doc.roundedRect(this.marginX, this.y - 3.6, badgeW, 5.2, 1.2, 1.2, 'F');
    this.setText(WHITE);
    this.doc.text(badgeText, this.marginX + 2.5, this.y);

    // Chapter title
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(12);
    this.setText(NAVY);
    const titleLines = this.doc.splitTextToSize(
      cleanText(title),
      this.contentWidth - badgeW - 4
    );
    this.doc.text(titleLines, this.marginX + badgeW + 3, this.y + 0.3);

    const lineY = this.y + Math.max(3.5, titleLines.length * 5);
    this.setDraw(BORDER_LIGHT);
    this.doc.setLineWidth(0.35);
    this.doc.line(this.marginX, lineY, this.pageWidth - this.marginX, lineY);
    this.y = lineY + 4.5;
  }

  drawParagraph(text: string, muted = false) {
    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(9);
    this.setText(muted ? SLATE_MUTED : SLATE_DARK);
    const lines = this.doc.splitTextToSize(cleanText(text), this.contentWidth);
    const height = lines.length * 4.3 + 2.5;
    this.ensureSpace(height);
    this.doc.text(lines, this.marginX, this.y);
    this.y += height;
  }

  drawCard(params: {
    badge?: string;
    title: string;
    summary?: string;
    bullets: string[];
    tip?: string;
    accent?: Rgb;
  }) {
    const accent = params.accent ?? TEAL;
    const padX = 4.5;
    const innerW = this.contentWidth - padX * 2 - 1.5;

    // Pre-calculate total card height
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(10);
    const titleLines = this.doc.splitTextToSize(cleanText(params.title), innerW);

    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(8.5);
    const summaryLines = params.summary
      ? this.doc.splitTextToSize(cleanText(params.summary), innerW)
      : [];

    const bulletEntries = params.bullets.map((b, idx) => {
      const lines = this.doc.splitTextToSize(cleanText(b), innerW - 6);
      return { num: `${idx + 1}.`, lines };
    });

    const tipLines = params.tip
      ? this.doc.splitTextToSize(`Tips: ${cleanText(params.tip)}`, innerW - 4)
      : [];

    let cardH = 5;
    if (params.badge) cardH += 4.5;
    cardH += titleLines.length * 4.6 + 1.5;
    if (summaryLines.length) cardH += summaryLines.length * 3.9 + 2;
    for (const entry of bulletEntries) {
      cardH += entry.lines.length * 3.9 + 1.4;
    }
    if (tipLines.length) cardH += tipLines.length * 3.7 + 4.5;
    cardH += 2.5;

    this.ensureSpace(Math.min(cardH, this.bottomLimit - this.topY - 2));

    const startY = this.y;
    // Card container
    this.setFill(WHITE);
    this.setDraw(BORDER_LIGHT);
    this.doc.setLineWidth(0.3);
    this.doc.roundedRect(this.marginX, startY, this.contentWidth, cardH, 2, 2, 'FD');

    // Left accent bar
    this.setFill(accent);
    this.doc.rect(this.marginX, startY + 0.5, 1.8, cardH - 1, 'F');

    let curY = startY + 5;
    const textX = this.marginX + padX + 1.2;

    if (params.badge) {
      this.doc.setFont('helvetica', 'bold');
      this.doc.setFontSize(7.5);
      this.setText(accent);
      this.doc.text(cleanText(params.badge).toUpperCase(), textX, curY);
      curY += 4.5;
    }

    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(10);
    this.setText(NAVY);
    this.doc.text(titleLines, textX, curY);
    curY += titleLines.length * 4.6 + 1.5;

    if (summaryLines.length) {
      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(8.5);
      this.setText(SLATE_MUTED);
      this.doc.text(summaryLines, textX, curY);
      curY += summaryLines.length * 3.9 + 2;
    }

    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(8.5);
    for (const entry of bulletEntries) {
      this.doc.setFont('helvetica', 'bold');
      this.setText(accent);
      this.doc.text(entry.num, textX, curY);
      this.doc.setFont('helvetica', 'normal');
      this.setText(SLATE_DARK);
      this.doc.text(entry.lines, textX + 5.5, curY);
      curY += entry.lines.length * 3.9 + 1.4;
    }

    if (tipLines.length) {
      const tipBoxH = tipLines.length * 3.7 + 3;
      this.setFill(CREAM_BG);
      this.doc.roundedRect(textX, curY - 2.6, innerW, tipBoxH, 1.2, 1.2, 'F');
      this.doc.setFont('helvetica', 'italic');
      this.doc.setFontSize(8);
      this.setText(NAVY);
      this.doc.text(tipLines, textX + 2, curY + 0.6);
    }

    this.y = startY + cardH + 3.5;
  }

  drawCallout(title: string, body: string, tone: 'mint' | 'amber' = 'mint') {
    const bg = tone === 'mint' ? MINT_BG : AMBER_BG;
    const accent = tone === 'mint' ? TEAL : ORANGE;
    const innerW = this.contentWidth - 10;

    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(8.5);
    const bodyLines = this.doc.splitTextToSize(cleanText(body), innerW);
    const boxH = 9.5 + bodyLines.length * 4;
    this.ensureSpace(boxH + 3);

    const startY = this.y;
    this.setFill(bg);
    this.setDraw(accent);
    this.doc.setLineWidth(0.3);
    this.doc.roundedRect(this.marginX, startY, this.contentWidth, boxH, 2, 2, 'FD');

    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(9);
    this.setText(NAVY);
    this.doc.text(cleanText(title), this.marginX + 5, startY + 5.5);

    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(8.5);
    this.setText(SLATE_DARK);
    this.doc.text(bodyLines, this.marginX + 5, startY + 10);

    this.y = startY + boxH + 4;
  }

  drawTable(headers: string[], rows: string[][], colRatios: number[]) {
    const colWidths = colRatios.map((r) => this.contentWidth * r);
    const padX = 2.5;
    const headerH = 7;

    const drawHeaderRow = () => {
      this.ensureSpace(headerH + 8);
      this.setFill(NAVY);
      this.doc.rect(this.marginX, this.y, this.contentWidth, headerH, 'F');
      this.doc.setFont('helvetica', 'bold');
      this.doc.setFontSize(8);
      this.setText(WHITE);
      let x = this.marginX;
      headers.forEach((h, i) => {
        this.doc.text(cleanText(h), x + padX, this.y + 4.7);
        x += colWidths[i];
      });
      this.y += headerH;
    };

    drawHeaderRow();

    rows.forEach((row, rIdx) => {
      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(8);
      const cellLines = row.map((cell, i) =>
        this.doc.splitTextToSize(cleanText(cell), colWidths[i] - padX * 2)
      );
      const maxLines = Math.max(...cellLines.map((l) => l.length), 1);
      const rowH = maxLines * 3.8 + 3.6;

      if (this.y + rowH > this.bottomLimit) {
        this.doc.addPage();
        this.y = this.topY;
        drawHeaderRow();
      }

      this.setFill(rIdx % 2 === 0 ? WHITE : CREAM_BG);
      this.setDraw(BORDER_LIGHT);
      this.doc.setLineWidth(0.2);
      this.doc.rect(this.marginX, this.y, this.contentWidth, rowH, 'FD');

      let x = this.marginX;
      cellLines.forEach((lines, i) => {
        this.doc.setFont('helvetica', i === 0 ? 'bold' : 'normal');
        this.setText(i === 0 ? NAVY : SLATE_DARK);
        this.doc.text(lines, x + padX, this.y + 4.4);
        x += colWidths[i];
      });

      this.y += rowH;
    });

    this.y += 4;
  }

  finalizeAndSave(filename: string) {
    const totalPages = this.doc.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      this.doc.setPage(p);
      // Running header on pages 2+
      if (p > 1) {
        this.doc.setFont('helvetica', 'bold');
        this.doc.setFontSize(7.5);
        this.setText(NAVY);
        this.doc.text('MARKETEAM', this.marginX, 11);
        this.doc.setFont('helvetica', 'normal');
        this.setText(SLATE_MUTED);
        this.doc.text(this.runningTitle, this.pageWidth - this.marginX, 11, { align: 'right' });
        this.setDraw(BORDER_LIGHT);
        this.doc.setLineWidth(0.25);
        this.doc.line(this.marginX, 13.5, this.pageWidth - this.marginX, 13.5);
      }

      // Footer on all pages
      const footerY = this.pageHeight - 9;
      this.setDraw(BORDER_LIGHT);
      this.doc.setLineWidth(0.25);
      this.doc.line(this.marginX, footerY - 4, this.pageWidth - this.marginX, footerY - 4);
      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(7.5);
      this.setText(SLATE_MUTED);
      this.doc.text(
        'Buku Panduan Operasional MARKETEAM — Dokumen Referensi Tim & Klien',
        this.marginX,
        footerY
      );
      this.doc.setFont('helvetica', 'bold');
      this.setText(NAVY);
      this.doc.text(`Halaman ${p} / ${totalPages}`, this.pageWidth - this.marginX, footerY, {
        align: 'right',
      });
    }

    this.doc.save(filename);
    return filename;
  }
}

function appendMarketeamCoreChapters(pdf: GuidePdfBuilder) {
  pdf.drawChapterHeader('BAB 01', 'Alur Kerja Utama MARKETEAM (6 Langkah End-to-End)', TEAL);

  pdf.drawCard({
    badge: 'Langkah 01 · Fondasi & Akses Tim',
    title: 'Cloud Sync, Mode Tim (Undang Asisten) & Brand Brain',
    summary:
      'Masuk dengan akun Google agar data sinkron real-time di Laptop, HP, & Tablet, lalu undang asisten atau klien secara aman.',
    bullets: [
      'Klik "Sign in with Google" untuk menyinkronkan Brand Brain, Content Queue, Kampanye, Kalender 30 Hari, dan Webhook lintas perangkat.',
      'Gunakan "Mode Tim" untuk mengundang Asisten (Editor — bisa olah konten & visual tanpa akses hapus Brand/Webhook) atau Klien (Viewer — baca saja).',
      'Atur Mode Bisnis atau Personal Brand, jalankan Auto-Ingest URL, simpan Identitas Visual (logo, warna utama & warna aksen), serta katalog produk di Showcase Vault.',
    ],
    accent: TEAL,
  });

  pdf.drawCard({
    badge: 'Langkah 02 · Perencanaan & Strategi',
    title: 'Campaign Studio & Kalender 30 Hari AI',
    summary:
      'Susun strategi kampanye penuh atau jadwal bulanan 12-30 slot seimbang (Awareness, Engagement, Social Proof, Conversion).',
    bullets: [
      'Di Campaign Studio: tulis 1 tujuan kampanye untuk memicu Orchestrator -> Researcher (Google Search) -> Copywriter -> Performance Ads, lalu revisi cepat via Refine/Revise.',
      'Di Content Queue -> Kalender 30 Hari AI: pilih tema, tanggal mulai, dan jumlah slot, lalu klik "1-Klik Poster & Masuk Queue" agar semua slot langsung terisi beserta posternya.',
      'Pantau jadwal lintas semua klien di Kalender Pantau Bulanan (Senin-Minggu), geser tanggal via drag & drop, dan isi celah hari kosong dalam 1 klik.',
    ],
    accent: ORANGE,
  });

  pdf.drawCard({
    badge: 'Langkah 03 · Naskah & Rekaman',
    title: 'SEO Studio, Script Video & Teleprompter Bawaan',
    summary:
      'Ubah slot Content Queue menjadi Artikel SEO, Script YouTube, atau Reels/TikTok lalu rekam langsung lewat Teleprompter.',
    bullets: [
      'Buka SEO & Script Studio (atau klik Buat Script dari Content Queue) untuk membuat Artikel Blog SEO (bisa diekspor ke .PDF), Script YouTube, atau Script Reels/Shorts.',
      'Gunakan "Buka Teleprompter" untuk layar penuh auto-scroll dengan pengaturan kecepatan, ukuran huruf, Mirror mode, dan tab Edit Naskah langsung di tempat.',
      'Gunakan tab B-Roll Flow & Shot List untuk panduan pengambilan gambar cepat tanpa perlu pindah aplikasi.',
    ],
    accent: TEAL,
  });

  pdf.drawCard({
    badge: 'Langkah 04 · Visual Studio & Pre-Publish QC',
    title: 'Visual Studio (Carousel, Reels 9:16, IG Story), AI Auto-Match Drive & Review Carousel QC',
    summary:
      'Desain poster, Carousel 4:5 (1080x1350), Cover Reels 9:16 dengan panduan Safe-Zone, hingga IG Story harian otomatis.',
    bullets: [
      'Klik "Story Harian AI" di Content Queue untuk membuat 3-5 frame IG Story 9:16 lengkap dengan ide stiker Polling, Quiz, Versus, Q&A, atau Link.',
      'Klik "AI Auto-Match Drive" di Visual Studio agar AI membaca folder Google Drive milik brand dan memasangkan foto unik ke setiap slide (termasuk 2 foto berbeda untuk layout Versus/Before-After/Sobekan Kertas).',
      'Sebelum menjadwalkan Carousel, jalankan "Review Carousel (QC)" di Visual Studio: pilih AI Reviewer (Gemini Default atau Meta AI Llama 4 Vision Gratis) untuk audit 5 pilar SOP (Isi, Teks & Typo, Desain & Kontras, CTA, Teknis 4:5 & max 5 hashtag) beserta tombol perbaikan teks otomatis 1 klik.',
    ],
    tip: 'Kamu bisa membandingkan opini Gemini dan Meta AI pada modal Review Carousel QC karena hasil tiap reviewer tersimpan instan selama sesi berlangsung.',
    accent: ORANGE,
  });

  pdf.drawCard({
    badge: 'Langkah 05 · Distribusi & Jadwal WIB',
    title: 'Auto-Publish Make.com (Cloud 24/7) & Paket Upload HP via QR Code',
    summary:
      'Terbitkan konten Feed, Carousel, dan Reels otomatis sesuai jam WIB (GMT+7), atau kirim paket IG Story ke HP lewat QR Code.',
    bullets: [
      'Pantau prioritas harian melalui panel "Fokus Hari Ini": Jadwal Hari Ini, Perlu Visual, Siap Upload HP, dan pengingat brand yang belum punya IG Story hari ini.',
      'Untuk IG Story atau upload manual dengan stiker/musik asli Instagram: klik "Buka di HP (QR)" -> scan QR -> simpan semua frame ke galeri -> salin stiker & caption 1 tap -> tap "Tandai Sudah Published".',
      'Untuk auto-publish Feed, Carousel, & Reels: pasang Webhook Make.com dengan 3 cabang per akun (Foto Tunggal, Carousel, Reels) dan aktifkan jadwal Cloud 24/7 (Upstash QStash).',
    ],
    accent: TEAL,
  });

  pdf.drawCard({
    badge: 'Langkah 06 · Evaluasi & Laporan Klien',
    title: 'Dashboard Progres Lintas Klien, Laporan PDF A4 & Audit AI',
    summary:
      'Pantau performa konten seluruh klien, cetak laporan bulanan A4 siap kirim, dan lakukan iterasi berbasis data nyata.',
    bullets: [
      'Di Campaign Analyst -> Dashboard Progres & Klien: pantau grafik ritme mingguan, distribusi kanal, dan tingkat penyelesaian per klien.',
      'Klik "Laporan PDF Klien" untuk menulis Catatan Eksekutif, cetak/simpan laporan PDF A4 rapi, atau salin ringkasan WhatsApp siap kirim ke klien.',
      'Di Post-Publish Lab: jalankan audit Paid Ads (CSV -> Challenger Ads) atau Organik Kreator (3s Hold Rate -> 3 Script Re-Hook) dengan penyimpanan otomatis di Cloud.',
    ],
    accent: ORANGE,
  });

  pdf.drawChapterHeader('BAB 02', 'Status Produksi 5 Tahap & Riset Algoritma', NAVY);

  pdf.drawTable(
    ['Status', 'Arti & Tindakan Utama'],
    [
      ['Draft', 'Ide / naskah awal baru dibuat atau hasil impor. Masuk filter "Menunggu Produksi".'],
      ['In Production', 'Sedang tahap syuting, desain poster, atau editing video. Masuk filter "Menunggu Produksi".'],
      ['Approved', 'Naskah & visual sudah final, lolos Guardrail & Review Carousel QC, siap dijadwalkan.'],
      ['Scheduled', 'Sudah memiliki tanggal & jam tayang WIB (GMT+7), siap tayang otomatis atau via HP.'],
      ['Published', 'Sudah tayang (otomatis dari Webhook sukses atau 1-klik Tandai Tayang). Siap diaudit di Post-Publish Lab.'],
    ],
    [0.24, 0.76]
  );

  pdf.drawCard({
    badge: 'Riset & Radar · Closed-Loop',
    title: 'Radar Algoritma, Kompetitor & Suara Audiens',
    bullets: [
      'Jalankan "Radar Algoritma" pada Instagram, TikTok, YouTube Shorts, LinkedIn, atau Threads; temuan dipisah jadi Resmi Platform, Observasi Kreator, dan Mitos Lama.',
      'Klik "Aktifkan Jadi Aturan AI" pada temuan penting agar otomatis memengaruhi Campaign Studio, Copywriter, Kalender 30 Hari, Story Harian AI, dan Guardrail.',
      'Gunakan "Kompetitor & Celah" serta "Tren & Suara Audiens" untuk menangkap pertanyaan nyata audiens Indonesia lalu kirim langsung ke Content Queue dalam 1 klik.',
    ],
    tip: 'Scan Radar Algoritma cukup 1-2 minggu sekali agar arahan AI selalu mengikuti kebijakan platform terbaru.',
    accent: ORANGE,
  });

  pdf.drawChapterHeader('BAB 03', 'Tim 6 Agen AI & Glosarium Metrik Campaign Analyst', TEAL);

  pdf.drawTable(
    ['Kode', 'Peran Agen AI', 'Hasil Utama'],
    [
      ['00', 'Orchestrator / Director', 'Strategic Brief, Positioning, Target KPI, Delegasi Tugas & Showcase Vault'],
      ['01', 'Market & Trend Researcher', 'Persona Audiens, Celah Kompetitor, Tren Live (Google Search) & Hooks'],
      ['02', 'Content Strategist & Copywriter', 'Script IG/TikTok/LinkedIn, Email, Kalender 30 Hari, Story AI, Carousel & Repurpose 4 Kanal'],
      ['03', 'Performance Ads Specialist', 'Meta Ads & Google Ads (AIDA/PAS), Creative Brief, Targeting & Challenger Ads'],
      ['04', 'SEO & Video Script Writer', 'Artikel Blog SEO (Export PDF), Script YouTube, Script Reels/Shorts & Authority Reframer'],
      ['05', 'Campaign & Organic Analyst', 'Audit Paid Ads (CSV/ROAS) & Organik Lab (3s Hold Rate -> 3 Script Re-Hook)'],
    ],
    [0.1, 0.34, 0.56]
  );

  pdf.drawTable(
    ['Metrik Paid Ads', 'Arti Singkat', 'Patokan Praktis'],
    [
      ['CTR (%)', 'Persentase klik iklan dibanding tayangan', '<1% hook/visual lemah | 1,5%-3%+ sehat'],
      ['CPC', 'Biaya rata-rata per 1 kali klik', 'CPC mahal + CTR rendah -> ganti visual/hook'],
      ['Conv. Rate (%)', 'Persentase klik yang menjadi aksi/pembelian', 'CTR tinggi tapi CVR <1,5% -> cek LP/harga'],
      ['ROAS (x)', 'Kelipatan omzet dibanding biaya iklan', '<1x rugi | 2x-3x+ umumnya mulai sehat'],
      ['Frekuensi', 'Rata-rata iklan dilihat orang yang sama', '>3,0-3,5 + CTR turun -> materi jenuh'],
    ],
    [0.22, 0.38, 0.4]
  );

  pdf.drawTable(
    ['Metrik Organik', 'Arti Singkat', 'Patokan Praktis'],
    [
      ['3s Hold Rate (%)', 'Penonton bertahan melewati 3 detik awal', '<55% perlu Re-Hook | >=60% pembuka kuat'],
      ['Avg Watch (%)', 'Rata-rata durasi video yang ditonton', 'Hold tinggi tapi <35% -> isi terlalu lambat'],
      ['Non-Follower (%)', 'Persentase penonton dari audiens baru', '>40%-50% sinyal algoritma mendorong jangkauan'],
      ['DM Shares / 1K', 'Rata-rata konten dibagikan lewat DM per 1K view', '5-10+ per 1K view sinyal viralitas terkuat'],
      ['Save Rate (%)', 'Persentase penonton yang menyimpan konten', '>1%-2% menandakan konten edukatif bernilai'],
    ],
    [0.22, 0.38, 0.4]
  );

  pdf.drawChapterHeader('BAB 04', 'Checklist Webhook Make.com Multi-Klien (Instagram & Facebook)', NAVY);

  pdf.drawCard({
    badge: 'Make.com · 3 Cabang Per Akun',
    title: 'Aturan Wajib Setup Auto-Publish Multi-Klien',
    bullets: [
      'Pastikan 1 akun Instagram Business/Creator klien sudah terhubung (Linked) ke Facebook Page milik klien tersebut.',
      'Saat klik Add / Reauthorize koneksi Meta di Make.com, wajib centang Facebook Page klien DAN akun Instagram klien bersamaan.',
      'Pada Router Make.com, samakan filter brandName dengan Nama Brand di Brand Brain, lalu pisahkan 3 cabang per akun: (1) Foto Tunggal, (2) Carousel (2+ slide), dan (3) Video Reels.',
      'Gunakan tombol Clone pada skenario Make.com untuk klien tambahan agar struktur filter dan payload tetap konsisten.',
    ],
    accent: TEAL,
  });
}

function appendEcosystemChapters(pdf: GuidePdfBuilder, startChapterNumber: number) {
  const ch1 = `BAB 0${startChapterNumber}`;
  const ch2 = `BAB 0${startChapterNumber + 1}`;

  pdf.drawChapterHeader(
    ch1,
    'Peta Ekosistem 5 Aplikasi Terhubung (Ide Produk -> Konten -> 3 Studio Video)',
    CYAN
  );

  pdf.drawParagraph(
    'MARKETEAM bertindak sebagai pusat kendali brand, antrean konten, visual, QC, dan jadwal tayang yang terhubung mulus ke obee Business Machine di hulu serta 3 studio video spesialis di hilir (KineticFlow, obeeMotion, dan CutFlow).'
  );

  pdf.drawTable(
    ['Aplikasi', 'Peran Utama & Alamat Produksi', 'Kapan Dipakai'],
    [
      [
        '01. obee Business Machine',
        `Pabrik Produk Digital & Penawaran (${DEFAULT_BUSINESS_MACHINE_URL})`,
        'Riset produk digital (Modul 01), Landing Page & link checkout (Modul 02), Meta Ads & Konten IG siap ekspor .json (Modul 03).',
      ],
      [
        '02. MARKETEAM',
        'Otak Brand, Antrean Konten, Visual Studio, QC & Distribusi (Pusat Kendali)',
        'Brand Brain, Campaign Studio, Kalender 30 Hari, Carousel/Story + Review QC, Auto-Publish WIB, QR HP, & Audit Analyst.',
      ],
      [
        '03. KineticFlow',
        `Studio Video Tipografi Kinetik Cepat (${DEFAULT_OBEEMOTION_URL})`,
        'Video motion teks cepat 9:16 dengan Narator AI & musik ducking -10 dB untuk promo atau quote singkat.',
      ],
      [
        '04. obeeMotion',
        `AI Motion Explainer & B-Roll Studio (${DEFAULT_OBEEMOTION_STUDIO_URL})`,
        'Video infografis AI Motion Explainer, B-Roll Studio (Gaya Raymond Chin), Timeline multi-track, Narator AI 6 persona, & Safe-Zone 9:16.',
      ],
      [
        '05. CutFlow',
        `AI Video Editor & Motion Director (${DEFAULT_CUTFLOW_STUDIO_URL})`,
        'Analisis footage/transkrip menjadi rencana editing segmen, Draft Timeline instan, subtitle highlight warna brand, & ekspor SRT/FCPXML/Premiere.',
      ],
    ],
    [0.22, 0.36, 0.42]
  );

  pdf.drawChapterHeader(ch2, 'Alur Operasional 5 Langkah & Matriks Pemilihan Tombol', BURNT_ORANGE);

  pdf.drawCard({
    badge: 'Alur Terhubung · 1-Klik Deep-Link & Batch JSON',
    title: 'Cara Memindahkan Data Antar Aplikasi Tanpa Copy-Paste Manual',
    bullets: [
      'Brand Brain -> obee Business Machine: klik "Buat Produk Digital (Business Machine)" agar niche, audiens, USP, dan pain points otomatis masuk ke Modul 01.',
      'obee Business Machine -> Content Queue: klik "Impor Business Machine" lalu unggah/tempel .json hasil Modul 02-03. Semua konten masuk aman sebagai Draft & opsi append-only ke Brand Brain.',
      'Content Queue -> 3 Studio Video (1 Konten Cepat): buka editor konten lalu klik tombol "KineticFlow", "obeeMotion", atau "CutFlow". MARKETEAM otomatis mengirim Brand, Judul, Naskah, Tagline, CTA, Channel, dan Warna Aksen Brand lewat URL (?source=marketeam) sekaligus menyalin naskah lengkap ke clipboard.',
      'Content Queue -> 3 Studio Video (Batch Massal): centang beberapa konten (atau gunakan filter aktif) -> klik "Video Studio JSON" -> impor file marketeam-video-studio-queue-*.json lewat tombol MARKETEAM (.json) di KineticFlow, obeeMotion, atau CutFlow.',
      'Kembali ke MARKETEAM: unggah MP4 hasil render ke panel "Studio Video Reels & TikTok", pasang Cover 9:16 Safe-Zone, jadwalkan WIB (Auto-Publish) atau kirim ke HP via QR Code.',
    ],
    tip: 'Klik ikon pengaturan (gear) di samping tombol CutFlow pada Content Queue untuk mengubah atau mereset URL produksi KineticFlow, obeeMotion, dan CutFlow kapan saja.',
    accent: CYAN,
  });

  pdf.drawTable(
    ['Kebutuhan Harian', 'Lokasi Tombol', 'Hasil Otomatis'],
    [
      [
        'Merancang produk digital baru dari brand yang ada',
        'Brand Brain -> Buat Produk Digital',
        'Konteks Brand otomatis terisi di obee Business Machine',
      ],
      [
        'Memasukkan paket copy Meta Ads / IG dari Business Machine',
        'Content Queue -> Impor Business Machine',
        'Masuk sebagai Draft aman + info produk/checkout opsional',
      ],
      [
        'Video tipografi kinetik cepat 9:16',
        'Editor Queue -> KineticFlow',
        'Deep-link mengisi naskah, CTA, & clipboard otomatis',
      ],
      [
        'Video AI Explainer / B-Roll / Narator AI 6 persona',
        'Editor Queue -> obeeMotion',
        'Banner MARKETEAM muncul tanpa menimpa proyek aktif + Safe-Zone 9:16',
      ],
      [
        'Editing segmen video, analisis AI, & ekspor XML/SRT',
        'Editor Queue -> CutFlow',
        'Isi form Studio atau buat Draft Timeline instan dengan warna aksen brand',
      ],
      [
        'Kirim banyak konten sekaligus ke studio video',
        'Toolbar Queue -> Video Studio JSON',
        'File .json standar untuk KineticFlow, obeeMotion & CutFlow',
      ],
    ],
    [0.34, 0.3, 0.36]
  );

  pdf.drawCallout(
    'Prinsip Aman (Zero-Damage) di Semua Jalur Integrasi',
    'Setiap impor dari obee Business Machine selalu masuk sebagai Draft baru (Auto-Publish nonaktif). Di sisi obeeMotion dan CutFlow, paket naskah dari MARKETEAM selalu muncul di banner non-intrusif dan tidak pernah menimpa proyek aktif sebelum Anda menekan tombol aksi 1-klik.',
    'mint'
  );
}

function appendHermesChapters(pdf: GuidePdfBuilder) {
  pdf.drawChapterHeader('BAB 01', 'Ringkasan Arsitektur Hermes Agent (Super Admin · Mode Gratis Rp 0)', TEAL);

  pdf.drawParagraph(
    'Hermes Agent adalah asisten operasional agensi 2 arah melalui Telegram yang terhubung langsung ke Agency Hub MARKETEAM menggunakan API aman, berjalan 100% gratis di WSL2 Ubuntu (PC/Laptop) atau VPS.'
  );

  pdf.drawCard({
    badge: 'Setup Awal · 4 Tahap Inti',
    title: 'Langkah Konfigurasi dari Nol hingga Aktif di Telegram',
    bullets: [
      'Buat Bot Telegram via @BotFather untuk mendapatkan TELEGRAM_BOT_TOKEN dan ambil Telegram User ID Anda (via @userinfobot) agar bot hanya merespons Super Admin.',
      'Di MARKETEAM -> Content Queue -> Agency Hub & Hermes: salin URL endpoint API produksi Vercel dan buat/salin Agency API Token yang aman.',
      'Pasang environment Hermes di WSL2 Ubuntu (atau VPS) dengan file .env berisi TELEGRAM_BOT_TOKEN, ALLOWED_TELEGRAM_IDS, MARKETEAM_API_BASE_URL, dan MARKETEAM_AGENCY_TOKEN.',
      'Jalankan tes koneksi (health check) lalu kirim pesan "/status" di Telegram untuk memastikan ringkasan antrean konten lintas brand tampil real-time.',
    ],
    accent: TEAL,
  });

  pdf.drawChapterHeader('BAB 02', 'Katalog Perintah Harian Telegram & Troubleshooting Cepat', ORANGE);

  pdf.drawTable(
    ['Kategori Perintah', 'Contoh Chat di Telegram', 'Aksi di MARKETEAM'],
    [
      ['Pantau Antrean', 'Cek jadwal hari ini / antrean Sawetu Botanical', 'Membaca jadwal WIB & status konten terbaru lintas klien'],
      ['Buat Draf Cepat', 'Buatkan ide Reels 30 detik untuk Sawetu Botanical', 'Menyusun naskah & menyimpannya sebagai Draft aman di Queue'],
      ['Kontrol Status', 'Approve konten #12 atau jadwalkan besok jam 19:00 WIB', 'Memperbarui status / jadwal WIB setelah konfirmasi aman'],
      ['Laporan Ringkas', 'Rekap progres minggu ini untuk semua klien', 'Merangkum jumlah Draft, Scheduled, dan Published per brand'],
    ],
    [0.24, 0.38, 0.38]
  );

  pdf.drawCallout(
    'Troubleshooting Cepat Hermes Agent',
    'Jika bot tidak membalas: (1) pastikan proses Hermes di WSL2/VPS aktif, (2) cek apakah TELEGRAM_BOT_TOKEN & ALLOWED_TELEGRAM_IDS cocok, (3) verifikasi MARKETEAM_API_BASE_URL mengarah ke domain produksi HTTPS dan Agency Token belum di-revoke di Agency Hub.',
    'amber'
  );
}

export async function exportGuideToPdf(options: {
  scope: GuidePdfScope;
  isSuperAdmin?: boolean;
}): Promise<string> {
  const today = getWibTodayYmd();

  if (options.scope === 'ecosystem') {
    const pdf = new GuidePdfBuilder('Panduan Ekosistem 5 Aplikasi Terhubung');
    pdf.drawCoverHeader({
      eyebrow: 'MARKETEAM · Panduan Ekosistem Terhubung',
      title: 'Panduan Ekosistem 5 Aplikasi',
      subtitle:
        'Alur kerja terintegrasi dari obee Business Machine -> MARKETEAM -> KineticFlow, obeeMotion, & CutFlow (1-Klik Deep-Link, Batch JSON, & Safe-Zone 9:16).',
      dateLabel: `Diperbarui: ${today} WIB`,
      pills: ['Business Machine', 'MARKETEAM', 'KineticFlow', 'obeeMotion', 'CutFlow'],
    });
    appendEcosystemChapters(pdf, 1);
    return pdf.finalizeAndSave(`Buku-Panduan-Ekosistem-MARKETEAM-${today}.pdf`);
  }

  if (options.scope === 'hermes') {
    const pdf = new GuidePdfBuilder('Panduan Hermes Agent (Super Admin)');
    pdf.drawCoverHeader({
      eyebrow: 'MARKETEAM · Khusus Super Admin',
      title: 'Panduan Setting & Cara Pakai Hermes Agent',
      subtitle:
        'Panduan konfigurasi asisten operasional agensi 2 arah via Telegram (Mode Gratis Rp 0 di WSL2 Ubuntu / VPS) terhubung ke Agency Hub MARKETEAM.',
      dateLabel: `Diperbarui: ${today} WIB`,
      pills: ['Super Admin', 'Telegram 2 Arah', 'Agency Hub API', 'Mode Gratis Rp 0'],
    });
    appendHermesChapters(pdf);
    return pdf.finalizeAndSave(`Buku-Panduan-Hermes-MARKETEAM-${today}.pdf`);
  }

  // Complete handbook (MARKETEAM Core + Ecosystem 5 Apps + optional Hermes summary for Super Admin)
  const pdf = new GuidePdfBuilder('Buku Panduan Lengkap MARKETEAM');
  pdf.drawCoverHeader({
    eyebrow: 'MARKETEAM · Buku Panduan Operasional Resmi',
    title: 'Buku Panduan Lengkap MARKETEAM',
    subtitle:
      'Panduan menyeluruh dari Brand Brain, Campaign Studio, Kalender 30 Hari AI, Visual Studio & Review Carousel QC, Auto-Publish WIB, Audit Analyst, hingga integrasi 3 Studio Video.',
    dateLabel: `Diperbarui: ${today} WIB`,
    pills: [
      'Brand Brain & Tim',
      'Visual Studio & QC',
      'Auto-Publish WIB',
      'Ekosistem 5 Aplikasi',
    ],
  });
  appendMarketeamCoreChapters(pdf);
  appendEcosystemChapters(pdf, 5);
  if (options.isSuperAdmin) {
    pdf.drawChapterHeader('BAB 07', 'Ringkasan Hermes Agent (Khusus Super Admin)', TEAL);
    pdf.drawParagraph(
      'Sebagai Super Admin, Anda juga dapat mengaktifkan Hermes Agent untuk memantau antrean, membuat draf konten, dan mengecek progres klien 2 arah langsung melalui Telegram.'
    );
    pdf.drawCallout(
      'Akses Panduan Teknis Lengkap Hermes',
      'Buka tab "Panduan Setting & Cara Pakai Hermes" di halaman Buku Panduan MARKETEAM untuk menyalin perintah terminal WSL2 Ubuntu, contoh file .env, dan konfigurasi Agency Hub lengkap.',
      'mint'
    );
  }
  return pdf.finalizeAndSave(`Buku-Panduan-Lengkap-MARKETEAM-${today}.pdf`);
}
