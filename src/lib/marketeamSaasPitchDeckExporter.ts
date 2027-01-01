import PptxGenJS from 'pptxgenjs';
import {
  TRIAL_CREDIT_LIMIT,
  TRIAL_DURATION_DAYS,
  TRIAL_MAX_BRANDS,
  type SaasBillingConfig,
} from '../shared/saasTypes';
import {
  buildMarketeamSaasPitchDeckPdfDoc,
  buildQrMatrix,
  normalizePitchData,
  PITCH_APPENDIX_INFRA,
  PITCH_CORE_FEATURES,
  PITCH_ECOSYSTEM_APPS,
  PITCH_LOCAL_ADVANTAGES,
  PITCH_PAIN_POINTS,
  PITCH_PAL,
  PITCH_PARTNERSHIP_TRACKS,
  PITCH_PROOF_VERIFIED_FACTS,
  PITCH_SLIDE_H,
  PITCH_SLIDE_W,
  PITCH_SOLUTION_PILLARS,
  PITCH_TOTAL_SLIDES,
  PITCH_VISUAL_SHOWCASE,
  PITCH_WORKFLOW_STEPS,
  type NormalizedPitchData,
} from '../shared/marketeamSaasPitchDeckPdf';
import { generateMarketeamLogoDataUrl } from './marketeamStarterKit';
import { subscribeSaasBillingConfig } from './subscriptionSync';

const FONT_HEAD = 'Plus Jakarta Sans';
const FONT_BODY = 'Calibri';

interface PitchDeckOptions {
  billingConfig?: SaasBillingConfig | null;
  appUrl?: string;
}

async function fetchLiveBillingConfig(): Promise<SaasBillingConfig | null> {
  return new Promise((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, 1800);
    try {
      const unsub = subscribeSaasBillingConfig((cfg) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        try {
          unsub();
        } catch {
          // ignore
        }
        resolve(cfg);
      });
    } catch {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(null);
      }
    }
  });
}

async function buildPitchData(options?: PitchDeckOptions): Promise<NormalizedPitchData> {
  const billingConfig = options?.billingConfig ?? (await fetchLiveBillingConfig());
  const logoDataUrl = generateMarketeamLogoDataUrl();
  return normalizePitchData({
    billingConfig,
    appUrl: options?.appUrl,
    logoDataUrl,
  });
}

function addQrShapeGrid(
  slide: PptxGenJS.Slide,
  pptx: PptxGenJS,
  url: string,
  x: number,
  y: number,
  boxSize: number
) {
  const matrix = buildQrMatrix(url);
  const quietModules = 2;
  const totalModules = matrix.size + quietModules * 2;
  const cell = boxSize / totalModules;

  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w: boxSize,
    h: boxSize,
    rectRadius: 0.08,
    fill: { color: PITCH_PAL.white },
    line: { color: PITCH_PAL.border, width: 0.75 },
  });

  // Group contiguous horizontal dark modules into single rects so PPTX stays lightweight
  for (let row = 0; row < matrix.size; row++) {
    let col = 0;
    while (col < matrix.size) {
      if (!matrix.data[row * matrix.size + col]) {
        col++;
        continue;
      }
      const start = col;
      while (col < matrix.size && matrix.data[row * matrix.size + col]) {
        col++;
      }
      slide.addShape(pptx.ShapeType.rect, {
        x: x + (start + quietModules) * cell,
        y: y + (row + quietModules) * cell,
        w: (col - start) * cell,
        h: cell,
        fill: { color: PITCH_PAL.navy },
        line: { type: 'none' },
      });
    }
  }
}

// ============================================================================
// EXPORTER 1: EDITABLE 16:9 POWERPOINT (.PPTX) — 14 Slides (11 Main + 3 Appendix)
// 100% synced with PDF via shared content, math & QR matrix in marketeamSaasPitchDeckPdf.ts
// ============================================================================
export async function exportMarketeamSaasPitchDeckPptx(
  options?: PitchDeckOptions
): Promise<string> {
  const data = await buildPitchData(options);
  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: 'WIDE_16_9', width: PITCH_SLIDE_W, height: PITCH_SLIDE_H });
  pptx.layout = 'WIDE_16_9';
  pptx.author = 'MARKETEAM';
  pptx.company = 'MARKETEAM';
  pptx.subject = 'MARKETEAM SaaS Commercial Pitch Deck (11 Slide Utama + 3 Lampiran)';
  pptx.title = `MARKETEAM SaaS Commercial Pitch Deck (${data.year})`;

  const PAL = PITCH_PAL;
  const TOTAL = PITCH_TOTAL_SLIDES;

  const addChrome = (
    pageNum: number,
    kicker: string,
    title: string,
    subtitle: string,
    isAppendix = false
  ): PptxGenJS.Slide => {
    const s = pptx.addSlide();
    s.background = { color: PAL.cream };
    s.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: PITCH_SLIDE_W,
      h: 0.085,
      fill: { color: isAppendix ? PAL.navy : PAL.orange },
      line: { type: 'none' },
    });
    s.addText(kicker.toUpperCase(), {
      x: 0.58,
      y: 0.22,
      w: 10.5,
      h: 0.24,
      fontFace: FONT_HEAD,
      fontSize: 9.5,
      bold: true,
      color: isAppendix ? PAL.navy : PAL.teal,
    });
    s.addText(title, {
      x: 0.58,
      y: 0.45,
      w: 12.15,
      h: 0.46,
      fontFace: FONT_HEAD,
      fontSize: 21,
      bold: true,
      color: PAL.ink,
    });
    s.addText(subtitle, {
      x: 0.58,
      y: 0.94,
      w: 12.15,
      h: 0.3,
      fontFace: FONT_BODY,
      fontSize: 11,
      color: PAL.muted,
    });
    s.addShape(pptx.ShapeType.rect, {
      x: 0.58,
      y: 1.32,
      w: 12.17,
      h: 0.015,
      fill: { color: PAL.border },
      line: { type: 'none' },
    });
    s.addShape(pptx.ShapeType.rect, {
      x: 0.58,
      y: 6.98,
      w: 12.17,
      h: 0.012,
      fill: { color: PAL.border },
      line: { type: 'none' },
    });
    s.addText(
      isAppendix
        ? 'MARKETEAM Lampiran Teknis & Kemitraan · Your Mark. Your Market. Your Team.'
        : 'MARKETEAM SaaS Commercial Pitch Deck · Your Mark. Your Market. Your Team.',
      {
        x: 0.58,
        y: 7.05,
        w: 9.4,
        h: 0.28,
        fontFace: FONT_BODY,
        fontSize: 9,
        color: PAL.muted,
      }
    );
    s.addText(`${String(pageNum).padStart(2, '0')} / ${TOTAL}`, {
      x: 11.1,
      y: 7.05,
      w: 1.65,
      h: 0.28,
      fontFace: FONT_HEAD,
      fontSize: 9.5,
      bold: true,
      color: PAL.ink,
      align: 'right',
    });
    return s;
  };

  // SLIDE 1 — COVER
  {
    const s = pptx.addSlide();
    s.background = { color: PAL.navy };
    s.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 0.22,
      h: PITCH_SLIDE_H,
      fill: { color: PAL.orange },
      line: { type: 'none' },
    });
    s.addShape(pptx.ShapeType.rect, {
      x: 9.05,
      y: 0,
      w: 4.283,
      h: PITCH_SLIDE_H,
      fill: { color: PAL.navyMid },
      line: { type: 'none' },
    });
    s.addShape(pptx.ShapeType.rect, {
      x: 9.05,
      y: 0,
      w: 0.04,
      h: PITCH_SLIDE_H,
      fill: { color: PAL.teal },
      line: { type: 'none' },
    });

    s.addText(`COMMERCIAL SAAS PITCH DECK  |  ${data.year}`, {
      x: 0.72,
      y: 0.68,
      w: 7.6,
      h: 0.3,
      fontFace: FONT_HEAD,
      fontSize: 10,
      bold: true,
      color: PAL.orange,
    });
    s.addText('MARKETEAM', {
      x: 0.72,
      y: 1.08,
      w: 7.8,
      h: 0.85,
      fontFace: FONT_HEAD,
      fontSize: 40,
      bold: true,
      color: PAL.onDark,
    });
    s.addText('Your Mark. Your Market. Your Team.', {
      x: 0.72,
      y: 1.98,
      w: 7.8,
      h: 0.44,
      fontFace: FONT_HEAD,
      fontSize: 19.5,
      bold: true,
      color: '5EEAD4',
    });
    s.addShape(pptx.ShapeType.rect, {
      x: 0.72,
      y: 2.52,
      w: 2.35,
      h: 0.055,
      fill: { color: PAL.orange },
      line: { type: 'none' },
    });
    s.addText(
      'Satu meja kerja pemasaran digital terpadu untuk UMKM, Kreator, Tim Pemasaran, dan Agensi Indonesia.',
      {
        x: 0.72,
        y: 2.86,
        w: 7.85,
        h: 0.96,
        fontFace: FONT_BODY,
        fontSize: 15.5,
        color: PAL.onDarkMuted,
        lineSpacingMultiple: 1.28,
      }
    );
    s.addText(
      'Brand Brain, Riset Pasar, Variasi Hook, SEO, 29 Layout Visual HD, Teleprompter HP, serta Jadwal Otomatis IG + TikTok (mulai paket Pro).',
      {
        x: 0.72,
        y: 4.02,
        w: 7.85,
        h: 0.82,
        fontFace: FONT_BODY,
        fontSize: 12,
        color: PAL.onDarkMuted,
        lineSpacingMultiple: 1.28,
      }
    );

    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.72,
      y: 5.18,
      w: 7.9,
      h: 1.48,
      rectRadius: 0.1,
      fill: { color: PAL.navyMid },
      line: { color: PAL.darkBorder, width: 1 },
    });
    s.addText(`Platform Live: ${data.appUrl}`, {
      x: 0.98,
      y: 5.36,
      w: 7.38,
      h: 0.34,
      fontFace: FONT_HEAD,
      fontSize: 12.2,
      bold: true,
      color: PAL.onDark,
      hyperlink: { url: data.appUrl },
    });
    s.addText(
      `Mulai ${data.starterMonthlyPrice}/bln (Starter)  ·  Trial Gratis ${TRIAL_DURATION_DAYS} Hari  ·  WA: ${data.whatsappDisplay}`,
      {
        x: 0.98,
        y: 5.76,
        w: 7.38,
        h: 0.3,
        fontFace: FONT_BODY,
        fontSize: 10.4,
        color: PAL.onDarkMuted,
      }
    );
    s.addText(
      `Auto-Publish IG + TikTok 24/7 aktif mulai paket Pro (${data.proMonthlyPrice}/bln)  ·  Update ${data.dateLabel}`,
      {
        x: 0.98,
        y: 6.12,
        w: 7.38,
        h: 0.3,
        fontFace: FONT_HEAD,
        fontSize: 9.8,
        bold: true,
        color: '5EEAD4',
      }
    );

    if (data.logoDataUrl) {
      s.addImage({ data: data.logoDataUrl, x: 10.18, y: 0.54, w: 2.02, h: 2.02 });
    }

    const coverStats = [
      { k: '29 Layout HD', v: 'Carousel 4:5, Poster 1:1 & Story 9:16' },
      { k: 'Teks Custom', v: 'Skala 70%–220% & Teleprompter HP' },
      { k: 'Auto-Publish Pro+', v: 'IG + TikTok 24/7 mulai paket Pro' },
      { k: '5 Aplikasi', v: 'Terhubung ekosistem obee (Pro+)' },
    ];
    coverStats.forEach((st, idx) => {
      const sy = 2.84 + idx * 1.03;
      s.addShape(pptx.ShapeType.roundRect, {
        x: 9.42,
        y: sy,
        w: 3.54,
        h: 0.86,
        rectRadius: 0.08,
        fill: { color: PAL.navy },
        line: { color: PAL.darkBorder, width: 0.75 },
      });
      s.addText(st.k, {
        x: 9.64,
        y: sy + 0.13,
        w: 3.1,
        h: 0.3,
        fontFace: FONT_HEAD,
        fontSize: 13,
        bold: true,
        color: idx % 2 === 0 ? PAL.orange : '5EEAD4',
      });
      s.addText(st.v, {
        x: 9.64,
        y: sy + 0.45,
        w: 3.1,
        h: 0.28,
        fontFace: FONT_BODY,
        fontSize: 9.8,
        color: PAL.onDarkMuted,
      });
    });
  }

  // SLIDE 2 — MASALAH
  {
    const s = addChrome(
      2,
      '01 · Masalah yang Sering Terjadi',
      'Mengapa Banyak Pemasaran Digital Sulit Konsisten?',
      'Bukan karena kurang ide — melainkan karena tidak ada satu sistem kerja terpadu dari identitas hingga tayang.'
    );
    PITCH_PAIN_POINTS.forEach((p, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.58 + col * 6.24;
      const y = 1.66 + row * 2.18;
      const w = 5.93;
      const h = 1.94;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w,
        h,
        rectRadius: 0.09,
        fill: { color: PAL.white },
        line: { color: PAL.border, width: 0.75 },
      });
      s.addShape(pptx.ShapeType.rect, {
        x,
        y,
        w: 0.09,
        h,
        fill: { color: idx % 2 === 0 ? PAL.coral : PAL.orange },
        line: { type: 'none' },
      });
      s.addText(p.tag, {
        x: x + 0.28,
        y: y + 0.16,
        w: w - 0.5,
        h: 0.24,
        fontFace: FONT_HEAD,
        fontSize: 9.5,
        bold: true,
        color: idx % 2 === 0 ? PAL.coral : PAL.orange,
      });
      s.addText(p.title, {
        x: x + 0.28,
        y: y + 0.44,
        w: w - 0.5,
        h: 0.36,
        fontFace: FONT_HEAD,
        fontSize: 15,
        bold: true,
        color: PAL.ink,
      });
      s.addText(p.desc, {
        x: x + 0.28,
        y: y + 0.84,
        w: w - 0.5,
        h: 0.6,
        fontFace: FONT_BODY,
        fontSize: 11,
        color: PAL.body,
      });
      s.addText(`Dampak: ${p.impact}`, {
        x: x + 0.28,
        y: y + 1.46,
        w: w - 0.5,
        h: 0.3,
        fontFace: FONT_HEAD,
        fontSize: 10.2,
        bold: true,
        color: PAL.ink,
      });
    });

    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.58,
      y: 6.06,
      w: 12.17,
      h: 0.72,
      rectRadius: 0.09,
      fill: { color: PAL.navy },
      line: { type: 'none' },
    });
    s.addText(
      'AKIBATNYA: Waktu tim habis untuk koordinasi & salin ulang antar aplikasi, bukan untuk memperbaiki penawaran dan penjualan.',
      {
        x: 0.86,
        y: 6.22,
        w: 11.6,
        h: 0.38,
        fontFace: FONT_HEAD,
        fontSize: 11,
        bold: true,
        color: PAL.onDark,
        valign: 'middle',
      }
    );
  }

  // SLIDE 3 — SOLUSI (MARK -> MARKET -> TEAM)
  {
    const s = addChrome(
      3,
      '02 · Solusi MARKETEAM',
      'Satu Sistem Kerja: MARK → MARKET → TEAM',
      'Menyambungkan identitas brand, riset & pesan jual, produksi visual HD, hingga jadwal tayang.'
    );
    PITCH_SOLUTION_PILLARS.forEach((p, idx) => {
      const x = 0.58 + idx * 4.14;
      const y = 1.66;
      const w = 3.89;
      const h = 4.94;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w,
        h,
        rectRadius: 0.1,
        fill: { color: PAL.white },
        line: { color: PAL.border, width: 0.75 },
      });
      s.addShape(pptx.ShapeType.rect, {
        x,
        y,
        w,
        h: 1.0,
        fill: { color: p.accent },
        line: { type: 'none' },
      });
      s.addText(p.step, {
        x: x + 0.22,
        y: y + 0.15,
        w: w - 0.44,
        h: 0.38,
        fontFace: FONT_HEAD,
        fontSize: 17.5,
        bold: true,
        color: PAL.onDark,
      });
      s.addText(p.subtitle, {
        x: x + 0.22,
        y: y + 0.56,
        w: w - 0.44,
        h: 0.28,
        fontFace: FONT_BODY,
        fontSize: 11,
        color: PAL.cream,
      });
      s.addText(p.lead, {
        x: x + 0.22,
        y: y + 1.2,
        w: w - 0.44,
        h: 0.58,
        fontFace: FONT_HEAD,
        fontSize: 11,
        bold: true,
        color: PAL.ink,
      });
      s.addShape(pptx.ShapeType.rect, {
        x: x + 0.22,
        y: y + 1.9,
        w: w - 0.44,
        h: 0.015,
        fill: { color: PAL.border },
        line: { type: 'none' },
      });
      s.addText(
        p.bullets.map((b) => `✓  ${b}`).join('\n'),
        {
          x: x + 0.22,
          y: y + 2.12,
          w: w - 0.44,
          h: 2.6,
          fontFace: FONT_BODY,
          fontSize: 11,
          color: PAL.body,
          lineSpacingMultiple: 1.55,
          valign: 'top',
        }
      );
    });
  }

  // SLIDE 4 — ALUR KERJA HARIAN
  {
    const s = addChrome(
      4,
      '03 · Alur Kerja di Dalam Aplikasi',
      'Alur Lurus dari Identitas Brand ke Konten Siap Tayang',
      'Urutan kerja di aplikasi mengikuti tab dari kiri ke kanan (Brand Brain disusun dulu sebelum kampanye).'
    );
    PITCH_WORKFLOW_STEPS.forEach((st, idx) => {
      const x = 0.58 + idx * 2.46;
      const y = 1.72;
      const w = 2.3;
      const h = 3.1;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w,
        h,
        rectRadius: 0.09,
        fill: { color: PAL.white },
        line: { color: PAL.border, width: 0.75 },
      });
      s.addShape(pptx.ShapeType.rect, {
        x,
        y,
        w,
        h: 0.08,
        fill: { color: idx === 4 ? PAL.teal : idx === 0 ? PAL.orange : PAL.navy },
        line: { type: 'none' },
      });
      s.addText(st.num, {
        x: x + 0.2,
        y: y + 0.22,
        w: 0.7,
        h: 0.42,
        fontFace: FONT_HEAD,
        fontSize: 21,
        bold: true,
        color: idx === 4 ? PAL.teal : PAL.orange,
      });
      s.addText(st.time.toUpperCase(), {
        x: x + 0.2,
        y: y + 0.7,
        w: w - 0.4,
        h: 0.22,
        fontFace: FONT_HEAD,
        fontSize: 8.8,
        bold: true,
        color: PAL.teal,
      });
      s.addText(st.tab, {
        x: x + 0.2,
        y: y + 0.96,
        w: w - 0.4,
        h: 0.34,
        fontFace: FONT_HEAD,
        fontSize: 13.2,
        bold: true,
        color: PAL.ink,
      });
      s.addText(st.desc, {
        x: x + 0.2,
        y: y + 1.42,
        w: w - 0.4,
        h: 1.4,
        fontFace: FONT_BODY,
        fontSize: 10.8,
        color: PAL.body,
      });
      if (idx < PITCH_WORKFLOW_STEPS.length - 1) {
        s.addShape(pptx.ShapeType.rect, {
          x: x + w + 0.03,
          y: y + 1.46,
          w: 0.1,
          h: 0.04,
          fill: { color: PAL.orange },
          line: { type: 'none' },
        });
      }
    });

    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.58,
      y: 5.1,
      w: 12.17,
      h: 0.62,
      rectRadius: 0.08,
      fill: { color: PAL.navy },
      line: { type: 'none' },
    });
    s.addText('URUTAN TAB AKTIF:', {
      x: 0.84,
      y: 5.24,
      w: 2.1,
      h: 0.32,
      fontFace: FONT_HEAD,
      fontSize: 9.5,
      bold: true,
      color: '5EEAD4',
      valign: 'middle',
    });
    ['Brand Brain', 'Campaign Studio', 'SEO Studio', 'Research Radar', 'Content Queue'].forEach(
      (label, tIdx) => {
        const tx = 2.95 + tIdx * 1.92;
        s.addShape(pptx.ShapeType.roundRect, {
          x: tx,
          y: 5.2,
          w: 1.72,
          h: 0.4,
          rectRadius: 0.06,
          fill: { color: tIdx === 0 ? PAL.orange : PAL.navyMid },
          line: { color: PAL.darkBorder, width: 0.75 },
        });
        s.addText(label, {
          x: tx + 0.04,
          y: 5.2,
          w: 1.64,
          h: 0.4,
          fontFace: FONT_HEAD,
          fontSize: 9.4,
          bold: true,
          color: PAL.onDark,
          align: 'center',
          valign: 'middle',
        });
      }
    );

    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.58,
      y: 5.92,
      w: 12.17,
      h: 0.86,
      rectRadius: 0.09,
      fill: { color: PAL.creamDeep },
      line: { color: PAL.border, width: 0.75 },
    });
    s.addText('CATATAN ESTIMASI ALUR KERJA (BUKAN JANJI HASIL)', {
      x: 0.84,
      y: 6.06,
      w: 11.6,
      h: 0.22,
      fontFace: FONT_HEAD,
      fontSize: 9.2,
      bold: true,
      color: PAL.teal,
    });
    s.addText(
      'Dengan konteks Brand Brain tersimpan sekali, draf pertama satu paket konten dapat disusun dalam estimasi ±15–25 menit (di luar sesi foto, revisi kreatif, & persetujuan klien).',
      {
        x: 0.84,
        y: 6.3,
        w: 11.6,
        h: 0.42,
        fontFace: FONT_BODY,
        fontSize: 10.6,
        color: PAL.body,
      }
    );
  }

  // SLIDE 5 — CONTOH STRUKTUR VISUAL
  {
    const s = addChrome(
      5,
      '04 · Visual Studio HD (29 Layout)',
      'Contoh Struktur Desain Siap Pakai Tanpa Pindah Aplikasi',
      'Pilih layout, sesuaikan posisi & ukuran teks Custom (70%–220%), lalu unduh gambar PNG HD.'
    );
    PITCH_VISUAL_SHOWCASE.forEach((item, idx) => {
      const x = 0.58 + idx * 3.1;
      const y = 1.64;
      const w = 2.86;
      const h = 4.42;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w,
        h,
        rectRadius: 0.09,
        fill: { color: PAL.white },
        line: { color: PAL.border, width: 0.75 },
      });

      const fx = x + 0.24;
      const fy = y + 0.24;
      const fw = w - 0.48;
      const fh = item.ratio === '9:16' ? 3.12 : 2.9;

      if (idx === 0) {
        s.addShape(pptx.ShapeType.rect, { x: fx, y: fy, w: fw / 2 - 0.02, h: fh, fill: { color: 'E2E8F0' }, line: { color: PAL.border, width: 0.5 } });
        s.addShape(pptx.ShapeType.rect, { x: fx + fw / 2 + 0.02, y: fy, w: fw / 2 - 0.02, h: fh, fill: { color: PAL.navy }, line: { type: 'none' } });
        s.addText('BEFORE', { x: fx, y: fy + 0.1, w: fw / 2 - 0.02, h: 0.26, fontFace: FONT_HEAD, fontSize: 7.5, bold: true, color: PAL.navy, align: 'center' });
        s.addText('AFTER', { x: fx + fw / 2 + 0.02, y: fy + 0.1, w: fw / 2 - 0.02, h: 0.26, fontFace: FONT_HEAD, fontSize: 7.5, bold: true, color: '5EEAD4', align: 'center' });
        s.addShape(pptx.ShapeType.rect, { x: fx, y: fy + fh - 0.86, w: fw, h: 0.86, fill: { color: PAL.navy }, line: { type: 'none' } });
        s.addText('JUDUL PERBANDINGAN', { x: fx + 0.1, y: fy + fh - 0.68, w: fw - 0.2, h: 0.3, fontFace: FONT_HEAD, fontSize: 9.2, bold: true, color: PAL.onDark, align: 'center' });
        s.addText('Subjudul singkat 1 baris', { x: fx + 0.1, y: fy + fh - 0.38, w: fw - 0.2, h: 0.24, fontFace: FONT_BODY, fontSize: 7.8, color: PAL.onDarkMuted, align: 'center' });
      } else if (idx === 1) {
        s.addShape(pptx.ShapeType.rect, { x: fx, y: fy, w: fw, h: fh, fill: { color: PAL.creamDeep }, line: { color: PAL.border, width: 0.5 } });
        s.addText('EDISI KHUSUS', { x: fx + 0.16, y: fy + 0.18, w: fw - 0.32, h: 0.24, fontFace: FONT_HEAD, fontSize: 7.5, bold: true, color: PAL.orange });
        s.addShape(pptx.ShapeType.rect, { x: fx + 0.16, y: fy + 0.48, w: fw - 0.32, h: 1.38, fill: { color: PAL.navyMid }, line: { type: 'none' } });
        s.addText('AREA FOTO PRODUK', { x: fx + 0.2, y: fy + 1.0, w: fw - 0.4, h: 0.3, fontFace: FONT_HEAD, fontSize: 8, color: PAL.onDarkMuted, align: 'center' });
        s.addText('Headline Editorial Kuat & Jelas', { x: fx + 0.16, y: fy + 2.0, w: fw - 0.32, h: 0.52, fontFace: FONT_HEAD, fontSize: 10, bold: true, color: PAL.ink });
        s.addShape(pptx.ShapeType.roundRect, { x: fx + 0.16, y: fy + 2.58, w: 0.85, h: 0.2, rectRadius: 0.04, fill: { color: PAL.orange }, line: { type: 'none' } });
        s.addText('GESER →', { x: fx + 0.16, y: fy + 2.58, w: 0.85, h: 0.2, fontFace: FONT_HEAD, fontSize: 6.8, bold: true, color: PAL.onDark, align: 'center', valign: 'middle' });
      } else if (idx === 2) {
        s.addShape(pptx.ShapeType.rect, { x: fx, y: fy, w: fw, h: fh, fill: { color: PAL.navy }, line: { type: 'none' } });
        s.addText('POIN UTAMA', { x: fx + 0.16, y: fy + 0.26, w: fw - 0.32, h: 0.24, fontFace: FONT_HEAD, fontSize: 8, bold: true, color: '5EEAD4', align: 'center' });
        s.addText('01', { x: fx + 0.16, y: fy + 0.68, w: fw - 0.32, h: 0.82, fontFace: FONT_HEAD, fontSize: 40, bold: true, color: PAL.orange, align: 'center' });
        s.addShape(pptx.ShapeType.rect, { x: fx + 0.65, y: fy + 1.62, w: fw - 1.3, h: 0.03, fill: { color: '5EEAD4' }, line: { type: 'none' } });
        s.addText('Highlight 1 angka atau fakta penting yang mudah diingat.', { x: fx + 0.24, y: fy + 1.82, w: fw - 0.48, h: 0.8, fontFace: FONT_BODY, fontSize: 9.2, color: PAL.onDarkMuted, align: 'center' });
      } else {
        const sw = fw * 0.76;
        const sx = fx + (fw - sw) / 2;
        s.addShape(pptx.ShapeType.roundRect, { x: sx, y: fy, w: sw, h: fh - 0.22, rectRadius: 0.08, fill: { color: PAL.navyMid }, line: { color: PAL.teal, width: 1 } });
        s.addText('STORY POLL 9:16', { x: sx + 0.12, y: fy + 0.22, w: sw - 0.24, h: 0.24, fontFace: FONT_HEAD, fontSize: 7.8, bold: true, color: '5EEAD4', align: 'center' });
        s.addText('Mana yang paling sering terjadi?', { x: sx + 0.12, y: fy + 0.66, w: sw - 0.24, h: 0.56, fontFace: FONT_HEAD, fontSize: 9.5, bold: true, color: PAL.onDark, align: 'center' });
        s.addShape(pptx.ShapeType.roundRect, { x: sx + 0.18, y: fy + 1.46, w: sw - 0.36, h: 0.38, rectRadius: 0.06, fill: { color: PAL.white }, line: { type: 'none' } });
        s.addText('Opsi A: Kurang Ide', { x: sx + 0.18, y: fy + 1.46, w: sw - 0.36, h: 0.38, fontFace: FONT_HEAD, fontSize: 7.8, bold: true, color: PAL.ink, align: 'center', valign: 'middle' });
        s.addShape(pptx.ShapeType.roundRect, { x: sx + 0.18, y: fy + 1.98, w: sw - 0.36, h: 0.38, rectRadius: 0.06, fill: { color: PAL.orange }, line: { type: 'none' } });
        s.addText('Opsi B: Kurang Waktu', { x: sx + 0.18, y: fy + 1.98, w: sw - 0.36, h: 0.38, fontFace: FONT_HEAD, fontSize: 7.8, bold: true, color: PAL.onDark, align: 'center', valign: 'middle' });
      }

      const infoY = y + 3.42;
      s.addText(`${item.ratio} · ${item.name}`, { x: x + 0.24, y: infoY, w: w - 0.48, h: 0.28, fontFace: FONT_HEAD, fontSize: 10.8, bold: true, color: PAL.ink });
      s.addText(item.note, { x: x + 0.24, y: infoY + 0.3, w: w - 0.48, h: 0.52, fontFace: FONT_BODY, fontSize: 9.8, color: PAL.muted });
    });

    s.addShape(pptx.ShapeType.roundRect, { x: 0.58, y: 6.22, w: 12.17, h: 0.56, rectRadius: 0.08, fill: { color: PAL.tealBg }, line: { color: PAL.teal, width: 0.75 } });
    s.addText(
      'Catatan jujur: Di atas adalah ilustrasi struktur layout bawaan Visual Studio HD. Tambahkan tangkapan layar ekspor brand Anda saat presentasi ke klien.',
      { x: 0.84, y: 6.26, w: 11.65, h: 0.48, fontFace: FONT_HEAD, fontSize: 10, bold: true, color: PAL.teal, align: 'center', valign: 'middle' }
    );
  }

  // SLIDE 6 — FITUR INTI
  {
    const s = addChrome(
      6,
      '05 · Fitur Inti MARKETEAM',
      'Semua Kebutuhan Konten dalam 1 Meja Kerja',
      'Dirangkum ringkas agar mudah dipahami pemilik usaha, tim pemasaran, maupun konsultan.'
    );
    PITCH_CORE_FEATURES.forEach((f, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = 0.58 + col * 4.14;
      const y = 1.66 + row * 2.54;
      const w = 3.89;
      const h = 2.28;
      s.addShape(pptx.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.09, fill: { color: PAL.white }, line: { color: PAL.border, width: 0.75 } });
      s.addShape(pptx.ShapeType.roundRect, { x: x + 0.22, y: y + 0.2, w: 0.48, h: 0.42, rectRadius: 0.07, fill: { color: row === 0 ? PAL.navy : PAL.teal }, line: { type: 'none' } });
      s.addText(f.num, { x: x + 0.22, y: y + 0.2, w: 0.48, h: 0.42, fontFace: FONT_HEAD, fontSize: 11.5, bold: true, color: PAL.onDark, align: 'center', valign: 'middle' });
      s.addText(f.tag, { x: x + 0.82, y: y + 0.28, w: w - 1.04, h: 0.26, fontFace: FONT_HEAD, fontSize: 9.2, bold: true, color: PAL.orange, align: 'right' });
      s.addText(f.title, { x: x + 0.22, y: y + 0.78, w: w - 0.44, h: 0.34, fontFace: FONT_HEAD, fontSize: 13.6, bold: true, color: PAL.ink });
      s.addText(f.desc, { x: x + 0.22, y: y + 1.18, w: w - 0.44, h: 0.9, fontFace: FONT_BODY, fontSize: 10.8, color: PAL.body });
    });
  }

  // SLIDE 7 — KEUNGGULAN LOKAL INDONESIA
  {
    const s = addChrome(
      7,
      '06 · Keunggulan Lokal Indonesia',
      'Dirancang Khusus untuk Bisnis & Kreator Nusantara',
      'Hal praktis yang relevan sejak hari pertama dipakai untuk pasar Indonesia.'
    );
    PITCH_LOCAL_ADVANTAGES.forEach((loc, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = 0.58 + col * 4.14;
      const y = 1.68 + row * 2.48;
      const w = 3.89;
      const h = 2.22;
      s.addShape(pptx.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.09, fill: { color: PAL.white }, line: { color: PAL.border, width: 0.75 } });
      s.addText(loc.num, { x: x + 0.24, y: y + 0.2, w: 0.65, h: 0.38, fontFace: FONT_HEAD, fontSize: 18, bold: true, color: idx % 2 === 0 ? PAL.orange : PAL.teal });
      s.addText(loc.title, { x: x + 0.24, y: y + 0.68, w: w - 0.48, h: 0.34, fontFace: FONT_HEAD, fontSize: 14, bold: true, color: PAL.ink });
      s.addText(loc.desc, { x: x + 0.24, y: y + 1.1, w: w - 0.48, h: 0.92, fontFace: FONT_BODY, fontSize: 10.8, color: PAL.body });
    });
  }

  // SLIDE 8 — BUKTI & TRANSPARANSI
  {
    const s = addChrome(
      8,
      '07 · Bukti & Transparansi',
      'Tidak Perlu Percaya Janji — Coba Langsung pada Brand Anda',
      'Kami hanya menampilkan fakta aplikasi yang aktif dan menjaga transparansi tanpa testimoni fiktif.'
    );
    s.addShape(pptx.ShapeType.roundRect, { x: 0.58, y: 1.68, w: 6.22, h: 4.92, rectRadius: 0.1, fill: { color: PAL.white }, line: { color: PAL.border, width: 0.75 } });
    s.addShape(pptx.ShapeType.rect, { x: 0.58, y: 1.68, w: 6.22, h: 0.62, fill: { color: PAL.teal }, line: { type: 'none' } });
    s.addText('SUDAH AKTIF & DAPAT DIUJI HARI INI', { x: 0.86, y: 1.68, w: 5.66, h: 0.62, fontFace: FONT_HEAD, fontSize: 10.8, bold: true, color: PAL.onDark, valign: 'middle' });
    s.addText(
      PITCH_PROOF_VERIFIED_FACTS.map((f) => `✓  ${f}`).join('\n'),
      { x: 0.86, y: 2.52, w: 5.66, h: 3.8, fontFace: FONT_BODY, fontSize: 11.4, color: PAL.body, lineSpacingMultiple: 1.7, valign: 'top' }
    );

    s.addShape(pptx.ShapeType.roundRect, { x: 7.08, y: 1.68, w: 5.67, h: 4.92, rectRadius: 0.1, fill: { color: PAL.creamDeep }, line: { color: PAL.border, width: 0.75 } });
    s.addShape(pptx.ShapeType.rect, { x: 7.08, y: 1.68, w: 5.67, h: 0.62, fill: { color: PAL.navy }, line: { type: 'none' } });
    s.addText('TESTIMONI & STUDI KASUS PENGGUNA', { x: 7.36, y: 1.68, w: 5.1, h: 0.62, fontFace: FONT_HEAD, fontSize: 10.8, bold: true, color: PAL.onDark, valign: 'middle' });
    s.addText('Slot Khusus Bukti Nyata Klien', { x: 7.36, y: 2.6, w: 5.1, h: 0.4, fontFace: FONT_HEAD, fontSize: 16.5, bold: true, color: PAL.ink });
    s.addText(
      'Dokumentasi studi kasus dan testimoni dari pengguna aktif & program binaan UMKM akan ditambahkan setelah terverifikasi dan mendapat izin publikasi.',
      { x: 7.36, y: 3.12, w: 5.1, h: 1.2, fontFace: FONT_BODY, fontSize: 11.4, color: PAL.body, lineSpacingMultiple: 1.3 }
    );
    s.addShape(pptx.ShapeType.roundRect, { x: 7.36, y: 4.62, w: 5.1, h: 1.56, rectRadius: 0.09, fill: { color: PAL.white }, line: { color: PAL.orange, width: 1.25 } });
    s.addText('CARA TERBAIK MEMBUKTIKAN:', { x: 7.62, y: 4.82, w: 4.58, h: 0.24, fontFace: FONT_HEAD, fontSize: 9.5, bold: true, color: PAL.orange });
    s.addText(
      `Gunakan Trial Gratis ${TRIAL_DURATION_DAYS} Hari (${TRIAL_CREDIT_LIMIT} Kredit AI) atau jadwalkan Live Demo 15 menit memakai contoh produk bisnis Anda sendiri.`,
      { x: 7.62, y: 5.12, w: 4.58, h: 0.9, fontFace: FONT_HEAD, fontSize: 11, bold: true, color: PAL.ink, lineSpacingMultiple: 1.28 }
    );
  }

  // SLIDE 9 — PERBANDINGAN BIAYA (EXACT VERIFIED SUM)
  {
    const s = addChrome(
      9,
      '08 · Perbandingan Biaya Bulanan',
      'Bandingkan Biaya Merakit Banyak Aplikasi Sendiri',
      'Seluruh total dijumlahkan langsung dari kisaran biaya per baris (sinkron dengan billing aktif).'
    );
    const rows: PptxGenJS.TableRow[] = [
      [
        { text: 'KEBUTUHAN', options: { fill: { color: PAL.navy }, color: PAL.onDark, bold: true, fontSize: 10.2, fontFace: FONT_HEAD } },
        { text: 'TOOLS TERPISAH (KISARAN PASAR)', options: { fill: { color: PAL.navy }, color: PAL.onDark, bold: true, fontSize: 10.2, fontFace: FONT_HEAD } },
        { text: 'MARKETEAM (1 MEJA KERJA)', options: { fill: { color: PAL.teal }, color: PAL.onDark, bold: true, fontSize: 10.2, fontFace: FONT_HEAD } },
      ],
      ...data.costSummary.rows.map((r) => [
        { text: r.need, options: { fill: { color: PAL.white }, color: PAL.ink, bold: true, fontSize: 10.8, fontFace: FONT_HEAD } },
        { text: r.separateLabel, options: { fill: { color: PAL.white }, color: PAL.body, fontSize: 10.8, fontFace: FONT_BODY } },
        { text: r.marketeamLabel, options: { fill: { color: PAL.white }, color: PAL.teal, bold: true, fontSize: 10.8, fontFace: FONT_HEAD } },
      ]),
      [
        { text: 'JUMLAH BIAYA / BULAN', options: { fill: { color: PAL.creamDeep }, color: PAL.ink, bold: true, fontSize: 11, fontFace: FONT_HEAD } },
        { text: data.costSummary.totalSeparateLabel, options: { fill: { color: PAL.coralBg }, color: PAL.coral, bold: true, fontSize: 11.4, fontFace: FONT_HEAD } },
        {
          text: `Pro ${data.proMonthlyPrice}/bln (Hemat ${data.costSummary.proSavingsLabel})\nPembanding sebanding (Scheduler 24/7 + VO AI).`,
          options: { fill: { color: PAL.tealBg }, color: PAL.teal, bold: true, fontSize: 10, fontFace: FONT_HEAD },
        },
      ],
    ];
    s.addTable(rows, {
      x: 0.58,
      y: 1.56,
      w: 12.17,
      colW: [3.32, 4.25, 4.6],
      rowH: [0.48, 0.54, 0.54, 0.54, 0.54, 0.54, 0.72],
      border: { type: 'solid', color: PAL.border, pt: 0.75 },
      valign: 'middle',
      margin: 0.1,
    });

    const tiers = [
      { title: `Starter ${data.starterMonthlyPrice}/bln`, note: 'Fitur dasar (jadwal manual, tanpa VO AI).' },
      { title: `Pro ${data.proMonthlyPrice}/bln (Sebanding)`, note: `Hemat ${data.costSummary.proSavingsLabel} vs gabungan tools di atas.` },
      { title: `Agensi ${data.agencyMonthlyPrice}/bln (Hingga 20 Brand)`, note: `Hemat ${data.costSummary.agencySavingsLabel} vs 1 set tools terpisah.` },
    ];
    tiers.forEach((t, idx) => {
      const tx = 0.58 + idx * 4.14;
      s.addShape(pptx.ShapeType.roundRect, {
        x: tx,
        y: 5.68,
        w: 3.89,
        h: 0.72,
        rectRadius: 0.08,
        fill: { color: PAL.white },
        line: { color: idx === 1 ? PAL.teal : PAL.border, width: idx === 1 ? 1.25 : 0.75 },
      });
      s.addText(t.title, { x: tx + 0.18, y: 5.8, w: 3.53, h: 0.28, fontFace: FONT_HEAD, fontSize: 10.2, bold: true, color: idx === 1 ? PAL.teal : PAL.ink });
      s.addText(t.note, { x: tx + 0.18, y: 6.08, w: 3.53, h: 0.24, fontFace: FONT_BODY, fontSize: 9.2, color: PAL.muted });
    });

    s.addText(
      `Harga sinkron dengan billing aktif MARKETEAM per ${data.dateLabel}. Estimasi biaya tools pihak ketiga bersifat kisaran pasar (belum termasuk biaya SDM/desainer).`,
      { x: 0.58, y: 6.62, w: 12.17, h: 0.26, fontFace: FONT_BODY, fontSize: 9, italic: true, color: PAL.muted }
    );
  }

  // SLIDE 10 — PAKET, HARGA & CONTOH NILAI KREDIT AI
  {
    const s = addChrome(
      10,
      '09 · Skema Paket Langganan SaaS',
      'Pilihan Paket Fleksibel untuk UMKM, Tim & Agensi',
      `Harga resmi MARKETEAM (${data.dateLabel}) — coba gratis dulu, tingkatkan sesuai kebutuhan.`
    );
    data.plans.forEach((plan, idx) => {
      const x = 0.58 + idx * 4.14;
      const y = 1.5;
      const w = 3.89;
      const h = 4.22;
      const isPop = plan.id === 'pro';

      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w,
        h,
        rectRadius: 0.1,
        fill: { color: isPop ? PAL.navy : PAL.white },
        line: { color: isPop ? PAL.orange : PAL.border, width: isPop ? 1.5 : 0.75 },
      });
      if (plan.badgeText || isPop) {
        s.addShape(pptx.ShapeType.roundRect, {
          x: x + 2.02,
          y: y + 0.14,
          w: 1.68,
          h: 0.28,
          rectRadius: 0.06,
          fill: { color: PAL.orange },
          line: { type: 'none' },
        });
        s.addText((plan.badgeText || 'Populer').toUpperCase(), {
          x: x + 2.02,
          y: y + 0.14,
          w: 1.68,
          h: 0.28,
          fontFace: FONT_HEAD,
          fontSize: 8.5,
          bold: true,
          color: PAL.onDark,
          align: 'center',
          valign: 'middle',
        });
      }
      s.addText(plan.name.toUpperCase(), { x: x + 0.22, y: y + 0.14, w: 1.75, h: 0.34, fontFace: FONT_HEAD, fontSize: 14.5, bold: true, color: isPop ? PAL.orange : PAL.navy });
      s.addText(plan.audienceLabel, { x: x + 0.22, y: y + 0.45, w: w - 0.44, h: 0.24, fontFace: FONT_BODY, fontSize: 9.4, color: isPop ? PAL.onDarkMuted : PAL.muted });
      s.addText(`${plan.monthlyPrice}/bln`, { x: x + 0.22, y: y + 0.74, w: w - 0.44, h: 0.44, fontFace: FONT_HEAD, fontSize: 19.5, bold: true, color: isPop ? PAL.onDark : PAL.ink });
      s.addText(`Tahunan: ${plan.yearlyPrice} (${plan.yearlySaveLabel})`, { x: x + 0.22, y: y + 1.18, w: w - 0.44, h: 0.24, fontFace: FONT_HEAD, fontSize: 9.2, bold: true, color: isPop ? '5EEAD4' : PAL.teal });
      s.addShape(pptx.ShapeType.roundRect, { x: x + 0.22, y: y + 1.46, w: w - 0.44, h: 0.62, rectRadius: 0.07, fill: { color: isPop ? PAL.navyMid : PAL.cream }, line: { type: 'none' } });
      s.addText(`${plan.monthlyCreditLimit} Kredit  ·  ${plan.maxBrands} Brand  ·  ${plan.maxTeamMembers} Tim`, { x: x + 0.3, y: y + 1.54, w: w - 0.6, h: 0.26, fontFace: FONT_HEAD, fontSize: 9.8, bold: true, color: isPop ? PAL.onDark : PAL.ink });
      s.addText(plan.webhookLabel, { x: x + 0.3, y: y + 1.8, w: w - 0.6, h: 0.24, fontFace: FONT_BODY, fontSize: 8.8, color: isPop ? PAL.onDarkMuted : PAL.muted });

      s.addText(
        plan.highlights.slice(0, 5).map((hl) => `✓  ${hl}`).join('\n'),
        {
          x: x + 0.22,
          y: y + 2.22,
          w: w - 0.44,
          h: 1.88,
          fontFace: FONT_BODY,
          fontSize: 9.4,
          color: isPop ? PAL.onDarkMuted : PAL.body,
          lineSpacingMultiple: 1.48,
          valign: 'top',
        }
      );
    });

    s.addShape(pptx.ShapeType.roundRect, { x: 0.58, y: 5.84, w: 12.17, h: 0.56, rectRadius: 0.08, fill: { color: PAL.creamDeep }, line: { color: PAL.border, width: 0.75 } });
    s.addText(
      '120 Kredit Starter setara ±120 caption/audit (1 kredit)  ·  60 riset/audit visual (2 kredit)  ·  40 Campaign Brief / Kalender 30 Hari / Artikel SEO (3 kredit).',
      { x: 0.76, y: 5.84, w: 11.8, h: 0.56, fontFace: FONT_HEAD, fontSize: 9.2, bold: true, color: PAL.ink, align: 'center', valign: 'middle' }
    );

    s.addShape(pptx.ShapeType.roundRect, { x: 0.58, y: 6.48, w: 12.17, h: 0.42, rectRadius: 0.08, fill: { color: PAL.tealBg }, line: { color: PAL.teal, width: 0.75 } });
    s.addText(
      `TRIAL GRATIS ${TRIAL_DURATION_DAYS} HARI (${TRIAL_CREDIT_LIMIT} Kredit AI, ${TRIAL_MAX_BRANDS} Brand, Tanpa Kartu Kredit)  ·  Bayar via Mayar, Lynk.id & WA  ·  Jalur khusus UMKM Binaan & Alumni`,
      { x: 0.76, y: 6.48, w: 11.8, h: 0.42, fontFace: FONT_HEAD, fontSize: 9.2, bold: true, color: PAL.teal, align: 'center', valign: 'middle' }
    );
  }

  // SLIDE 11 — AJAKAN & KONTAK RESMI (WA + LINK + VECTOR QR)
  {
    const s = pptx.addSlide();
    s.background = { color: PAL.navy };
    s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: PITCH_SLIDE_W, h: 0.1, fill: { color: PAL.orange }, line: { type: 'none' } });
    if (data.logoDataUrl) {
      s.addImage({ data: data.logoDataUrl, x: 0.68, y: 0.5, w: 1.04, h: 1.04 });
    }
    s.addText('LANGKAH SELANJUTNYA  |  MULAI HARI INI', { x: 1.92, y: 0.56, w: 10.6, h: 0.28, fontFace: FONT_HEAD, fontSize: 10.5, bold: true, color: PAL.orange });
    s.addText('Siap Merapikan Pemasaran Brand Anda?', { x: 1.92, y: 0.9, w: 10.6, h: 0.52, fontFace: FONT_HEAD, fontSize: 24.5, bold: true, color: PAL.onDark });

    const nextSteps = [
      { num: '01', title: `Trial Gratis ${TRIAL_DURATION_DAYS} Hari`, desc: `Buka ${data.appUrl}, isi 1 Brand Brain bisnis Anda & coba fitur utama tanpa kartu kredit.` },
      { num: '02', title: 'Live Demo 15 Menit', desc: 'Simulasi langsung memakai produk Anda (Auto-Publish IG + TikTok mulai paket Pro).' },
      { num: '03', title: 'Aktivasi / Program B2B', desc: `Starter ${data.starterMonthlyPrice}, Pro ${data.proMonthlyPrice}, Agensi ${data.agencyMonthlyPrice}, atau jalur UMKM Binaan / Dinas.` },
    ];
    nextSteps.forEach((ns, idx) => {
      const x = 0.68 + idx * 4.06;
      const y = 1.88;
      const w = 3.84;
      const h = 2.48;
      s.addShape(pptx.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.1, fill: { color: PAL.navyMid }, line: { color: idx === 1 ? PAL.orange : PAL.darkBorder, width: idx === 1 ? 1.5 : 0.75 } });
      s.addText(ns.num, { x: x + 0.24, y: y + 0.16, w: 0.7, h: 0.38, fontFace: FONT_HEAD, fontSize: 18, bold: true, color: idx === 1 ? PAL.orange : '5EEAD4' });
      s.addText(ns.title, { x: x + 0.24, y: y + 0.62, w: w - 0.48, h: 0.36, fontFace: FONT_HEAD, fontSize: 15, bold: true, color: PAL.onDark });
      s.addText(ns.desc, { x: x + 0.24, y: y + 1.08, w: w - 0.48, h: 1.15, fontFace: FONT_BODY, fontSize: 11, color: PAL.onDarkMuted });
    });

    s.addShape(pptx.ShapeType.roundRect, { x: 0.68, y: 4.68, w: 11.97, h: 2.08, rectRadius: 0.1, fill: { color: PAL.white }, line: { type: 'none' } });
    s.addText('KONTAK RESMI & AKTIVASI MARKETEAM', { x: 0.98, y: 4.86, w: 8.2, h: 0.26, fontFace: FONT_HEAD, fontSize: 9.8, bold: true, color: PAL.teal });
    s.addText(`Platform Live: ${data.appUrl}`, { x: 0.98, y: 5.18, w: 8.6, h: 0.34, fontFace: FONT_HEAD, fontSize: 13.8, bold: true, color: PAL.ink, hyperlink: { url: data.appUrl } });
    s.addText(`WhatsApp Admin: ${data.whatsappDisplay}`, { x: 0.98, y: 5.6, w: 8.6, h: 0.34, fontFace: FONT_HEAD, fontSize: 13.2, bold: true, color: PAL.orange });
    s.addText(`Klik langsung: https://wa.me/${data.whatsappDigits}`, { x: 0.98, y: 5.96, w: 8.6, h: 0.28, fontFace: FONT_HEAD, fontSize: 10.8, bold: true, color: PAL.teal, hyperlink: { url: data.whatsappUrl } });
    s.addText(
      'Lampiran di halaman berikut: A. Infrastruktur & Keamanan  ·  B. Ekosistem 5 Aplikasi  ·  C. Segmen & Kemitraan B2B',
      { x: 0.98, y: 6.32, w: 9.4, h: 0.26, fontFace: FONT_BODY, fontSize: 9.2, color: PAL.muted }
    );

    addQrShapeGrid(s, pptx, data.whatsappUrl, 10.92, 4.86, 1.46);
    s.addText('Scan untuk Chat WA', { x: 10.78, y: 6.38, w: 1.74, h: 0.24, fontFace: FONT_HEAD, fontSize: 8.6, bold: true, color: PAL.ink, align: 'center', hyperlink: { url: data.whatsappUrl } });
    s.addText(`11 / ${TOTAL}`, { x: 11.1, y: 7.05, w: 1.55, h: 0.28, fontFace: FONT_HEAD, fontSize: 9.5, bold: true, color: PAL.orange, align: 'right' });
  }

  // SLIDE 12 — LAMPIRAN A: INFRASTRUKTUR & KEAMANAN
  {
    const s = addChrome(
      12,
      'Lampiran A · Infrastruktur & Keamanan',
      'Fondasi Cloud Aman untuk Data Brand & Klien',
      'Arsitektur teknis untuk tinjauan tim IT, agensi, maupun institusi mitra.',
      true
    );
    PITCH_APPENDIX_INFRA.forEach((sec, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.58 + col * 6.24;
      const y = 1.7 + row * 2.12;
      const w = 5.93;
      const h = 1.88;
      s.addShape(pptx.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.09, fill: { color: PAL.white }, line: { color: PAL.border, width: 0.75 } });
      s.addShape(pptx.ShapeType.rect, { x, y, w: 0.09, h, fill: { color: sec.accent }, line: { type: 'none' } });
      s.addText(`0${idx + 1}`, { x: x + 0.28, y: y + 0.2, w: 0.6, h: 0.34, fontFace: FONT_HEAD, fontSize: 16, bold: true, color: sec.accent });
      s.addText(sec.title, { x: x + 0.28, y: y + 0.58, w: w - 0.52, h: 0.36, fontFace: FONT_HEAD, fontSize: 14.5, bold: true, color: PAL.ink });
      s.addText(sec.desc, { x: x + 0.28, y: y + 1.0, w: w - 0.52, h: 0.72, fontFace: FONT_BODY, fontSize: 11, color: PAL.body });
    });
    s.addShape(pptx.ShapeType.roundRect, { x: 0.58, y: 6.02, w: 12.17, h: 0.72, rectRadius: 0.09, fill: { color: PAL.creamDeep }, line: { color: PAL.border, width: 0.75 } });
    s.addText(
      'STACK PRODUKSI: Firebase Auth  ·  Cloud Firestore  ·  Vercel Serverless  ·  Upstash QStash 24/7  ·  Make.com / n8n / Zapier',
      { x: 0.84, y: 6.02, w: 11.65, h: 0.72, fontFace: FONT_HEAD, fontSize: 10.2, bold: true, color: PAL.navy, align: 'center', valign: 'middle' }
    );
  }

  // SLIDE 13 — LAMPIRAN B: EKOSISTEM 5 APLIKASI
  {
    const s = addChrome(
      13,
      'Lampiran B · Ekosistem Terintegrasi',
      'Sinergi 5 Aplikasi dalam Satu Rantai Kerja Kreatif',
      'MARKETEAM terhubung 1-klik ke obee Business Machine dan 3 studio video (mulai paket Pro).',
      true
    );
    PITCH_ECOSYSTEM_APPS.forEach((app, idx) => {
      const isTop = idx < 2;
      const x = isTop ? 0.58 + idx * 6.24 : 0.58 + (idx - 2) * 4.14;
      const y = isTop ? 1.72 : 4.18;
      const w = isTop ? 5.93 : 3.89;
      const h = isTop ? 2.16 : 2.5;
      const isHub = idx === 1;
      s.addShape(pptx.ShapeType.roundRect, {
        x,
        y,
        w,
        h,
        rectRadius: 0.1,
        fill: { color: isHub ? PAL.navy : PAL.white },
        line: { color: isHub ? PAL.orange : PAL.border, width: isHub ? 1.5 : 0.75 },
      });
      if (!isTop) {
        s.addShape(pptx.ShapeType.rect, { x, y, w, h: 0.08, fill: { color: PAL.teal }, line: { type: 'none' } });
      }
      s.addText(app.tag, { x: x + 0.22, y: y + 0.2, w: w - 0.44, h: 0.24, fontFace: FONT_HEAD, fontSize: 9.2, bold: true, color: isHub ? PAL.orange : PAL.teal });
      s.addText(app.name, { x: x + 0.22, y: y + 0.52, w: w - 0.44, h: 0.4, fontFace: FONT_HEAD, fontSize: 16, bold: true, color: isHub ? PAL.onDark : PAL.ink });
      s.addText(app.desc, { x: x + 0.22, y: y + 1.02, w: w - 0.44, h: 1.15, fontFace: FONT_BODY, fontSize: 11.2, color: isHub ? PAL.onDarkMuted : PAL.body });
    });
  }

  // SLIDE 14 — LAMPIRAN C: SEGMEN & KEMITRAAN B2B / CSR
  {
    const s = addChrome(
      14,
      'Lampiran C · Segmen & Kemitraan',
      'Tiga Jalur Kerja Sama: UMKM, Agensi & Dinas / CSR',
      'Kapasitas transparan sesuai paket aktif — tanpa klaim melebihi batas sistem.',
      true
    );
    PITCH_PARTNERSHIP_TRACKS.forEach((tr, idx) => {
      const x = 0.58 + idx * 4.14;
      const y = 1.68;
      const w = 3.89;
      const h = 4.94;
      s.addShape(pptx.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.1, fill: { color: PAL.white }, line: { color: tr.accent, width: 1.25 } });
      s.addShape(pptx.ShapeType.rect, { x, y, w, h: 0.94, fill: { color: tr.accent }, line: { type: 'none' } });
      s.addText(tr.track, { x: x + 0.22, y: y + 0.14, w: w - 0.44, h: 0.24, fontFace: FONT_HEAD, fontSize: 9.2, bold: true, color: PAL.cream });
      s.addText(tr.title, { x: x + 0.22, y: y + 0.44, w: w - 0.44, h: 0.36, fontFace: FONT_HEAD, fontSize: 14, bold: true, color: PAL.onDark });
      s.addText(`Cocok: ${tr.ideal}`, { x: x + 0.22, y: y + 1.14, w: w - 0.44, h: 0.48, fontFace: FONT_HEAD, fontSize: 10.4, bold: true, color: PAL.navy });
      s.addShape(pptx.ShapeType.rect, { x: x + 0.22, y: y + 1.72, w: w - 0.44, h: 0.015, fill: { color: PAL.border }, line: { type: 'none' } });
      s.addText(
        tr.bullets.map((b) => `✓  ${b}`).join('\n'),
        { x: x + 0.22, y: y + 1.98, w: w - 0.44, h: 2.7, fontFace: FONT_BODY, fontSize: 11.2, color: PAL.body, lineSpacingMultiple: 1.7, valign: 'top' }
      );
    });
  }

  const filename = `MARKETEAM-SaaS-Commercial-Pitch-Deck-${data.dateLabel}.pptx`;
  await pptx.writeFile({ fileName: filename });
  return filename;
}

// ============================================================================
// EXPORTER 2: PRINT & SHARE READY 16:9 PDF (.PDF) — 14 Slides (11 Main + 3 Appendix)
// Delegates to shared zero-DOM builder so browser download and /api/download-pitch-deck stay 100% identical
// ============================================================================
export async function exportMarketeamSaasPitchDeckPdf(
  options?: PitchDeckOptions
): Promise<string> {
  const data = await buildPitchData(options);
  const { doc, filename } = buildMarketeamSaasPitchDeckPdfDoc(data);
  doc.save(filename);
  return filename;
}
