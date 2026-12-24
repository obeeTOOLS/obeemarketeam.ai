import { BRAND_BRAIN_PRESETS, type BrandBrain, type ContentQueueItem } from '../shared/marketingTypes';

export const GARVINOES_BRAND_ID = 'brand_garvinoes';
export const GARVINOES_RESEARCH_DOC_ID = 'doc_garvinoes_market_research_2026';

export const GARVINOES_STARTER_QUEUE_IDS = [
  'queue_garvinoes_blog_01',
  'queue_garvinoes_ig_carousel_01',
  'queue_garvinoes_reels_01',
  'queue_garvinoes_ads_01',
] as const;

function getIsoDateOffset(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function mergeUniqueStrings(existing: string[], incoming: string[], maxItems: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of [...existing, ...incoming]) {
    const clean = raw.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= maxItems) break;
  }
  return out;
}

const GARVINOES_MASTER_ROADMAP_TAG = 'PETA JALAN MONETISASI & VALIDASI (90 HARI)';

export function needsGarvinoesResearchUpgrade(brand?: BrandBrain): boolean {
  if (!brand) return false;
  const docs = brand.knowledgeDocs ?? [];
  const hasResearchDoc = docs.some((d) => d.id === GARVINOES_RESEARCH_DOC_ID);
  const hasMasterRoadmap = (brand.productDetails || '').includes(GARVINOES_MASTER_ROADMAP_TAG);
  return !hasResearchDoc || !hasMasterRoadmap;
}

export function buildGarvinoesBrandBrain(): BrandBrain {
  const nowIso = new Date().toISOString();
  const preset =
    BRAND_BRAIN_PRESETS.find((b) => b.id === GARVINOES_BRAND_ID) ?? BRAND_BRAIN_PRESETS[0];

  return {
    ...preset,
    targetAudience: {
      ...preset.targetAudience,
      corePainPoints: [...preset.targetAudience.corePainPoints],
    },
    toneOfVoice: {
      ...preset.toneOfVoice,
      doUse: [...preset.toneOfVoice.doUse],
      avoidWords: [...preset.toneOfVoice.avoidWords],
    },
    competitors: [...preset.competitors],
    visualIdentity: preset.visualIdentity ? { ...preset.visualIdentity } : undefined,
    showcaseProjects: preset.showcaseProjects?.map((p) => ({ ...p })),
    knowledgeDocs: preset.knowledgeDocs?.map((d) => ({
      ...d,
      brandValues: [...d.brandValues],
      taglines: [...d.taglines],
      keyProductsOrServices: [...d.keyProductsOrServices],
      keyFactsAndProofPoints: [...d.keyFactsAndProofPoints],
      uploadedAt: nowIso,
    })),
    updatedAt: nowIso,
  };
}

export function applyGarvinoesResearchUpgrade(existing: BrandBrain): BrandBrain {
  const fresh = buildGarvinoesBrandBrain();
  const existingDocs = existing.knowledgeDocs ?? [];
  const researchDoc = fresh.knowledgeDocs?.find((d) => d.id === GARVINOES_RESEARCH_DOC_ID);
  const nextDocs = researchDoc
    ? [
        ...existingDocs.filter((d) => d.id !== GARVINOES_RESEARCH_DOC_ID),
        researchDoc,
      ].slice(0, 10)
    : existingDocs;

  return {
    ...existing,
    productDetails: existing.productDetails.includes(GARVINOES_MASTER_ROADMAP_TAG)
      ? existing.productDetails
      : fresh.productDetails,
    usp: existing.usp.includes('hypoallergenic') ? existing.usp : fresh.usp,
    targetAudience: {
      ...existing.targetAudience,
      corePainPoints: mergeUniqueStrings(
        existing.targetAudience.corePainPoints,
        fresh.targetAudience.corePainPoints,
        15
      ),
    },
    toneOfVoice: {
      ...existing.toneOfVoice,
      doUse: mergeUniqueStrings(existing.toneOfVoice.doUse, fresh.toneOfVoice.doUse, 20),
      avoidWords: mergeUniqueStrings(
        existing.toneOfVoice.avoidWords,
        fresh.toneOfVoice.avoidWords,
        25
      ),
    },
    competitors: mergeUniqueStrings(existing.competitors, fresh.competitors, 20),
    knowledgeDocs: nextDocs,
    updatedAt: new Date().toISOString(),
  };
}

export function buildGarvinoesStarterQueueItems(): ContentQueueItem[] {
  const nowIso = new Date().toISOString();

  return [
    {
      id: GARVINOES_STARTER_QUEUE_IDS[0],
      brandName: 'GARVINOES',
      title:
        'GARVINOES: Bedah Lengkap Jam Tangan Kayu & Baja Yogyakarta — Filosofi, Positioning, Perbandingan 5 Brand Lokal & FAQ Pembeli',
      agentSource: 'seo',
      channel: 'Blog / Website',
      contentType: 'SEO Blog Article',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(1),
      scheduledTime: '10:00',
      metadataSummary:
        'Artikel Pilar SEO & Brand Brain GARVINOES berbasis riset Google Search Intent — merangkum Value Proposition, Positioning, Perbandingan 5 Kompetitor Lokal, FAQ Ulasan Pembeli & Koleksi.',
      body: [
        '# GARVINOES: Bedah Lengkap Jam Tangan Kayu & Stainless Steel Asal Yogyakarta — Filosofi, Value Proposition, Perbandingan 5 Brand Lokal & Panduan Pembeli',
        '',
        '**Meta Description:** Kenali GARVINOES Watch Co. (garvinoes.com), pelopor jam tangan kayu & stainless steel serta automatic wood watch asal Yogyakarta. Simak value proposition, perbandingan jujur vs 5 brand jam kayu lokal, kisaran harga, layanan ukir nama ±1 hari, hingga FAQ ketahanan air & perawatan kayu.',
        '**Target Keyword (Search Intent Google):** jam tangan kayu stainless steel Indonesia, jam tangan kayu automatic, kado anniversary jam tangan ukir nama, perbandingan jam tangan kayu lokal, cara merawat jam tangan kayu, Garvinoes Yogyakarta',
        '',
        '---',
        '',
        '## 1. Awal Cerita & Filosofi Nama: "Kebanggaan Nusantara" di Pergelangan Tangan',
        '',
        'Di tengah pasar aksesori yang didominasi jam tangan produksi massal dengan desain seragam, **GARVINOES Watch Co.** hadir dari Yogyakarta (di bawah naungan **PT Garvi Indonesia**) dengan satu keyakinan sederhana: **produk kriya lokal Indonesia layak dikenakan dengan rasa bangga dan berdiri sejajar dengan merek global.**',
        '',
        'Filosofi tersebut tertanam langsung pada namanya yang berakar dari bahasa Sanskerta:',
        '- **Garvi** berarti *kebanggaan*.',
        '- **Noes** adalah singkatan dari *Nusantara*.',
        '',
        'Bagi GARVINOES (`www.garvinoes.com` · `@garvinoes_id`), jam tangan bukan sekadar penunjuk waktu. Ia adalah pernyataan karakter (*personal statement*)—memadukan kehangatan serat kayu Nusantara dengan ketangguhan gaya hidup modern yang dinamis.',
        '',
        '---',
        '',
        '## 2. Value Proposition: 5 Alasan Kombinasi Kayu Alami & Stainless Steel Jadi Pembeda Utama',
        '',
        'Dari penelusuran ulasan pembeli marketplace Indonesia (Shopee & Tokopedia, rating **4.8–5.0★**) dan pertanyaan terbanyak di Google, calon pembeli jam tangan kayu biasanya menyukai tampilannya yang unik—tetapi ragu karena tiga hal klasik: *takut mudah retak, khawatir kebesaran di tangan, dan bingung apakah masuk ke acara formal kantor.*',
        '',
        'GARVINOES menjawab seluruh keraguan tersebut lewat **5 pilar Value Proposition utama**:',
        '',
        '1. **Pelopor Hibrida Kayu & Stainless Steel (3-Layer Integrated Steel Case)**',
        '   Alih-alih membuat seluruh struktur dari kayu yang rentan benturan, GARVINOES memadukan kayu eksotis pilihan dengan rangka *stainless steel*. Karakter etnik-modern tetap terjaga, tetapi jauh lebih kokoh dan rapi dipakai kerja maupun acara formal.',
        '2. **Serat Kayu *One-of-a-Kind*, Ultra-Ringan & *Hypoallergenic***',
        '   Menggunakan 100% kayu alami—**Ebony Ceylon, Zebrawood, Walnut, dan Bambu**—tanpa bahan kimia beracun. Pola serat setiap unit unik tidak ada duanya, bobotnya jauh lebih ringan dari jam besi penuh, dan nyaman bagi pemilik kulit sensitif atau alergi logam nikel.',
        '3. **Mesin Jepang & Inovasi *Automatic Wood Watch* Lokal**',
        '   Melalui seri *flagship* **Grainmaster Automatic**, GARVINOES menghadirkan jam tangan kayu otomatis tanpa baterai dengan rangka baja 3 lapis—mengangkat nilai koleksi jauh di atas jam fashion *alloy* murah.',
        '4. **Proporsi Ergonomis untuk Pergelangan Tangan Asia**',
        '   Diameter dan ketebalan casing dirancang proporsional sehingga pas di pergelangan pria maupun wanita Asia—tidak terasa *bulky* saat dipadukan dengan kemeja atau blazer.',
        '5. **Custom *Watch Engraving* (±1 Hari Kerja) & Garansi Resmi 1 Tahun**',
        '   Pembeli dapat mengukir nama, inisial, tanggal spesial, atau pesan personal di *caseback* dengan pengerjaan cepat (±1 hari kerja), dikemas dalam kotak eksklusif siap kado, dan dilindungi **Garansi Resmi 1 Tahun** untuk mesin serta cacat material.',
        '',
        '---',
        '',
        '## 3. Peta Positioning & Perbandingan Jujur 5 Brand Jam Tangan Kayu Lokal Indonesia',
        '',
        'Saat mencari *rekomendasi jam tangan kayu lokal* di Google, ada beberapa nama kuat dengan karakter berbeda. Berikut pemetaan jujur posisi **GARVINOES** di antara para pemain utama:',
        '',
        '| Brand Lokal | Kota Asal | Kisaran Harga | Karakter Material & Gaya | Pembeda Utama |',
        '| :--- | :--- | :--- | :--- | :--- |',
        '| **GARVINOES** | Yogyakarta | **Rp600 Rb – Rp2,5 Jt** | **Hibrida Kayu Alami + Stainless Steel** (3-layer) | **Pelopor hybrid Wood+Steel, punya lini Automatic Wood Watch, formal-ready, ukir nama ±1 hari** |',
        '| **Matoa Indonesia** | Bandung | Rp1,0 Jt – Rp3,6 Jt | Full-wood (Jati, Sonokeling, Maple), Miyota Quartz | Pionir full-wood mapan dengan pasar ekspor internasional |',
        '| **PALA Nusantara** | Bandung | Rp400 Rb – Rp3,7 Jt | Kayu + strap kulit kerbau, desain artistik budaya | Kuat di storytelling mitologi Nusantara & estetika artsy |',
        '| **Woodka** | Bandung | Rp300 Rb – Rp1,1 Jt | Kayu daur ulang + strap tenun/kulit *interchangeable* | Gaya kasual *playful* & ramah gaya anak muda |',
        '| **EBONI Watch** | Klaten | Rp200 Rb – Rp700 Rb | Minimalis ekonomis, kado ukir nama | Populer di segmen entry-level & pencarian kado ekonomis |',
        '| **Lima Watch** | Indonesia | Kelas Menengah | Minimalis geometris kayu + kulit | Estetika bersih, *timeless*, dan fokus koleksi *couple* |',
        '',
        '**Kesimpulan Positioning (*Quiet Craft Luxury*):** GARVINOES tidak bersaing di perang harga *entry-level*, dan tidak pula membatasi diri sebagai jam etnik santai. GARVINOES menempati ruang unik **Crafted Heritage Hybrid Watch**: satu jam tangan yang tetap berwibawa di ruang *meeting* eksekutif, nyaman dipakai seharian, dan penuh makna personal sebagai hadiah.',
        '',
        '---',
        '',
        '## 4. Rangkuman Koleksi Unggulan & Kisaran Harga GARVINOES',
        '',
        '- **Grainmaster Automatic (Flagship — normal ~Rp2,5 Jt / promo ~Rp1,885 Jt):** Jam tangan kayu otomatis lokal dengan *3-layer integrated steel case* dan ketahanan percikan air harian. Tersedia dalam varian *Ebonywood* dan *Zebrawood*.',
        '- **Grainmaster Quartz / Chrono 43 mm (normal ~Rp1,5 Jt / promo ~Rp845 Rb):** Dial & casing hitam elegan dipadukan strap kombinasi kayu-baja — paling fleksibel untuk gaya kantor hingga kasual akhir pekan.',
        '- **Koleksi Pria, Wanita & Couple (kisaran Rp600 Rb – Rp1,6 Jt):** Seri **Eboni Series, Gustav, Merian, Arfak, Cassia, dan Flora** dengan pilihan diameter ergonomis untuk pemakaian individu maupun pasangan.',
        '- **Layanan Tambahan *Watch Engraving*:** Personalisasi grafir *caseback* (±1 hari kerja) — favorit untuk kado *anniversary*, seserahan pernikahan, wisuda, dan *corporate gift*.',
        '',
        '---',
        '',
        '## 5. FAQ Jujur Pembeli (Berdasarkan Pencarian Google & Ulasan Marketplace)',
        '',
        'Agar calon pembeli merasa tenang sebelum memilih, berikut jawaban transparan atas 4 pertanyaan yang paling sering muncul di Google dan kolom ulasan:',
        '',
        '1. **Apakah jam tangan kayu GARVINOES tahan air (boleh kena wudhu atau hujan)?**',
        '   Ya, jam tangan GARVINOES dirancang *splash/water-resistant* untuk aktivitas harian seperti mencuci tangan, terkena percikan air wudhu, atau gerimis ringan. Namun karena memakai material kayu alami, **tidak disarankan untuk berenang, mandi air panas, menyelam, atau direndam air.**',
        '2. **Bagaimana jika kulit pergelangan saya sensitif atau alergi logam?**',
        '   Berdasarkan banyak ulasan pembeli di Shopee dan Tokopedia, kombinasi kayu alami bebas kimia beracun dan bobotnya yang ringan menjadikan GARVINOES jauh lebih ramah (*hypoallergenic*) dan tidak cepat bikin pegal dibanding jam berbahan logam penuh.',
        '3. **Bagaimana cara memotong/mengecilkan ukuran rantai (strap) kayu agar tidak retak?**',
        '   Strap kayu membutuhkan ketelitian saat melepas pin penyambung. Jika belum terbiasa memakai *pin pusher*, sangat disarankan meminta bantuan tukang jam terdekat atau mengikuti panduan resmi CS GARVINOES agar link kayu tidak tertekan miring dan retak.',
        '4. **Bagaimana cara merawat jam tangan kayu agar warnanya tetap hangat dan tidak kusam?**',
        '   Cukup lap dengan kain mikrofiber lembut yang kering setelah dipakai, hindari semprotan langsung parfum/losion/*hand sanitizer* ke permukaan kayu, simpan di dalam kotak jam di tempat kering, dan oleskan *wood beeswax* tipis secara berkala agar kelembapan alami kayu terjaga.',
        '',
        '---',
        '',
        '## 6. Identitas Visual, Tone of Voice & Pilar Strategi Konten GARVINOES',
        '',
        'Untuk menjaga konsistensi komunikasi di `garvinoes.com`, Instagram `@garvinoes_id`, dan marketplace resmi:',
        '',
        '- **Tone of Voice:** Hangat, elegan, edukatif-jujur, dan percaya diri seperti bercerita langsung dari *workshop* pengrajin Yogyakarta—menghindari bahasa diskon agresif.',
        '- **Identitas Visual:** Palet natural luxury (*Warm Sand* `#FAF6F0`, *Soft Wood Beige* `#EDE4D7`, aksen *Teak Bronze* `#9A6324`, dan *Ebony Charcoal* `#1F1A17`) dengan fotografi makro tekstur kayu & baja.',
        '- **4 Pilar Konten Berbasis Search Intent:**',
        '  1. *Craft & Hybrid Comparison* (kenapa Wood + 3-Layer Steel lebih kokoh, edukasi kayu Eboni/Zebrawood, komparasi jujur jam kayu lokal).',
        '  2. *Gifting & Custom Engraving* (menangkap intent tinggi kado *anniversary*, pernikahan, & *couple* ukir nama ±1 hari kerja).',
        '  3. *Buyer FAQ & Wood Care Education* (edukasi wudhu/*splash-resistant*, kulit sensitif/*hypoallergenic*, cara *resize* strap & perawatan *beeswax*).',
        '  4. *Executive Styling & After-Sales Trust* (padupadan jam kayu-baja di ruang kantor + bukti garansi resmi 1 tahun & ulasan 4.8–5.0★).',
        '',
        '---',
        '',
        '## Penutup: Lebih dari Sekadar Penunjuk Waktu',
        '',
        'GARVINOES membuktikan bahwa tradisi kriya alam Nusantara dan rekayasa desain modern bukan dua hal yang saling bertolak belakang—melainkan pasangan yang saling menguatkan. Ketika serat kayu alami bertemu ketangguhan *stainless steel*, lahirlah jam tangan yang tidak hanya mencatat waktu, tetapi juga membawa cerita, kenyamanan, dan kebanggaan pemakainya.',
        '',
        'Jelajahi koleksi lengkap, panduan ukuran, hingga layanan *custom watch engraving* langsung di website resmi **[www.garvinoes.com](https://www.garvinoes.com/)** dan ikuti kisah terbarunya di Instagram **[@garvinoes_id](https://www.instagram.com/garvinoes_id/)**.',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: GARVINOES_STARTER_QUEUE_IDS[1],
      brandName: 'GARVINOES',
      title:
        'Kenapa Jam Tangan Kayu Biasa Rentan Retak? 4 Alasan GARVINOES Memadukan Kayu Eboni & Baja',
      agentSource: 'copywriter',
      channel: 'Instagram',
      contentType: 'Instagram Carousel (4:5)',
      mediaType: 'carousel',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(2),
      scheduledTime: '19:00',
      leadCtaKeyword: 'KATALOG',
      metadataSummary:
        'Pilar Craft & Durability · Carousel 4:5 edukasi positioning hibrida kayu + stainless steel, hypoallergenic & splash-resistant GARVINOES untuk magnet Save.',
      body: [
        '[HOOK] Tertarik jam tangan kayu, tapi takut gampang retak, kebesaran, atau bingung kena air wudhu? Ini bedanya konsep hibrida GARVINOES.',
        '',
        'Slide 1 (Cover): Kenapa Jam Tangan Kayu Biasa Rentan? 4 Alasan Kayu Eboni + Stainless Steel Lebih Tangguh.',
        '',
        'Slide 2 (Masalah Klasik Pembeli): Jam full-kayu konvensional memang unik, tapi sering terlalu tebal di pergelangan tangan Asia dan lebih sensitif terhadap benturan harian.',
        '',
        'Slide 3 (Inovasi Hibrida 3-Layer Steel): GARVINOES asal Yogyakarta memelopori perpaduan 100% kayu alami (Ebony Ceylon, Zebrawood, Walnut) dengan rangka stainless steel + mesin Jepang—etnik namun tetap kokoh & formal-ready.',
        '',
        'Slide 4 (Ringan, Hypoallergenic & Aman Percikan Harian): Bobotnya ringan, ramah kulit sensitif logam (rating pembeli 4.8–5.0★), dan splash-resistant untuk cuci tangan/wudhu/gerimis (tetap lepas saat berenang).',
        '',
        'Slide 5 (One of a Kind + Garansi Resmi 1 Tahun): Tidak ada dua serat kayu yang sama. Bebas bahan kimia beracun, bisa ukir nama ±1 hari kerja, dan bergaransi resmi 1 tahun.',
        '',
        'Slide 6 (CTA): Simpan postingan ini sebagai panduan memilih jam tangan kayu, atau komen "KATALOG" untuk melihat seri Grainmaster Automatic & Eboni di garvinoes.com.',
        '',
        'VISUAL DIRECTION: Rasio 4:5 Minimal Editorial. Kanvas #FAF6F0, teks arang eboni #1F1A17, aksen cokelat jati #9A6324. Gunakan foto close-up pertemuan serat kayu Ebony dan rangka stainless steel pada Slide 1 & Slide 3.',
        'HASHTAGS: #GARVINOES #JamTanganKayu #BrandLokalIndonesia #CraftedInYogyakarta #Grainmaster #JamTanganLokal',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: GARVINOES_STARTER_QUEUE_IDS[2],
      brandName: 'GARVINOES',
      title:
        '[REELS 45s] Di Balik Serat Kayu Eboni: Tidak Ada Dua Jam GARVINOES yang Sama di Dunia',
      agentSource: 'copywriter',
      channel: 'Instagram Reels & TikTok',
      contentType: 'Instagram Reels / TikTok Script (45s)',
      mediaType: 'video',
      imageAspectRatio: '9:16',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(4),
      scheduledTime: '19:30',
      leadCtaKeyword: 'UKIR',
      metadataSummary:
        'Pilar Brand Story & Gifting · Script video 45 detik menonjolkan serat kayu one-of-a-kind, bobot ringan hypoallergenic, & custom engraving ±1 hari.',
      body: [
        '[HOOK 0-3s]',
        'VISUAL: Extreme close-up dua jam tangan kayu GARVINOES berdampingan di meja kayu natural, cahaya matahari pagi menyorot urat kayu yang berbeda.',
        'VOICEOVER: "Tahukah kamu, dari ribuan jam tangan yang dibuat GARVINOES, nggak ada dua jam yang coraknya benar-benar sama?"',
        '',
        '[STORY 3-18s]',
        'VISUAL: Transisi makro ke Grainmaster Automatic Ebonywood yang diputar pelan memperlihatkan 3-layer integrated steel case & jarum bergerak halus.',
        'VOICEOVER: "Karena GARVINOES memakai 100% kayu alami—mulai dari Ebony Ceylon sampai Zebrawood—yang dipadukan dengan rangka stainless steel dan mesin Jepang. Nama GARVINOES sendiri berasal dari bahasa Sanskerta: Garvi berarti kebanggaan, dan Noes berarti Nusantara."',
        '',
        '[VALUE & DETAIL 18-33s]',
        'VISUAL: Shot pergelangan tangan memakai kemeja kerja, lalu cut ke detail caseback yang diukir inisial & tanggal spesial.',
        'VOICEOVER: "Hasilnya? Super ringan dan nyaman buat kulit sensitif, tapi tetap kokoh dan rapi dipakai meeting sampai acara formal. Bahkan bagian belakangnya bisa di-engraving nama atau pesan personal dalam 1 hari kerja—pas banget buat kado anniversary yang nggak pasaran."',
        '',
        '[CTA 33-45s]',
        'VISUAL: Jam dimasukkan ke kotak eksklusif GARVINOES, teks layar: "Garansi Resmi 1 Tahun · garvinoes.com".',
        'VOICEOVER: "Penasaran seri mana yang paling cocok di pergelangan tanganmu? Komen UKIR atau cek langsung link di bio @garvinoes_id."',
        '',
        'HASHTAGS: #GARVINOES #JamTanganKayu #KadoUnik #CustomEngraving #BanggaBuatanIndonesia #YogyakartaCraft',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
    {
      id: GARVINOES_STARTER_QUEUE_IDS[3],
      brandName: 'GARVINOES',
      title:
        'Meta Ads (PAS) · Kado Personal Anti-Mainstream: Jam Tangan Kayu & Baja + Ukir Nama 1 Hari',
      agentSource: 'ads',
      channel: 'Meta Ads',
      contentType: 'Meta Ads Copy (PAS Framework)',
      mediaType: 'image',
      imageAspectRatio: '4:5',
      status: 'Draft',
      scheduledFor: getIsoDateOffset(6),
      scheduledTime: '11:00',
      leadCtaKeyword: 'KADO',
      metadataSummary:
        'Pilar Conversion / Gifting · Copy iklan Meta Ads (PAS) menangkap intent kado anniversary ukir nama dengan pembeda hybrid wood+steel, hypoallergenic & garansi 1 tahun.',
      body: [
        'HEADLINE: Kado yang Dipakai Setiap Hari — Bisa Ukir Nama di Belakang Jam (±1 Hari)',
        '',
        'PRIMARY TEXT (PAS FRAMEWORK):',
        '[PROBLEM] Bingung cari kado anniversary, ulang tahun, atau pernikahan yang benar-benar berkesan—bukan barang pasaran yang cuma disimpan di lemari?',
        '',
        '[AGITATE] Jam tangan fashion biasa terasa seragam dan sering bikin pegal atau iritasi di kulit sensitif. Sementara jam full-kayu konvensional kerap terlalu tebal untuk dipakai ke acara formal kantor.',
        '',
        '[SOLUTION] Kenalkan GARVINOES — pelopor jam tangan kombinasi kayu alami Nusantara & stainless steel asal Yogyakarta (rating pembeli 4.8–5.0★).',
        '• Serat kayu alami One-of-a-Kind (Ebony, Zebrawood, Walnut) + 3-layer steel case & mesin Jepang.',
        '• Sangat ringan, ramah kulit sensitif (hypoallergenic), dan proporsional untuk pria, wanita, maupun seri couple.',
        '• Layanan Custom Watch Engraving (ukir nama, inisial, atau tanggal spesial di caseback — ±1 hari kerja) dalam kotak eksklusif siap kado.',
        '• Bebas bahan kimia beracun + Garansi Resmi 1 Tahun untuk mesin & material.',
        '',
        'CTA BUTTON: Shop Now / Pelajari Selengkapnya → https://www.garvinoes.com/',
        'VISUAL BRIEF: Split-frame elegan 4:5 — sisi atas foto jam GARVINOES di pergelangan tangan (pencahayaan hangat), sisi bawah close-up ukiran nama di caseback dengan badge bersih "Custom Engraving ±1 Hari · Garansi 1 Tahun".',
      ].join('\n'),
      revisionCount: 0,
      updatedAt: nowIso,
    },
  ];
}
