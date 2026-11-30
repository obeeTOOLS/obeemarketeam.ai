import { CheckCircle2, Loader2, Send, Webhook, XCircle } from 'lucide-react';
import { useState } from 'react';
import type {
  BrandBrain,
  ContentQueueItem,
  WebhookAuthHeader,
  WebhookConfig,
  WebhookDispatchLog,
  WebhookProvider,
} from '../shared/marketingTypes';

interface WebhookPublishPanelProps {
  activeBrand: BrandBrain;
  config: WebhookConfig;
  authToken: string;
  onChangeConfig: (next: WebhookConfig) => void;
  onChangeAuthToken: (token: string) => void;
  readyItems: ContentQueueItem[];
  logs: WebhookDispatchLog[];
  isSending: boolean;
  onSendTestPing: () => Promise<void>;
  onSendBatchReady: () => Promise<void>;
}

const PROVIDERS: Array<{ id: WebhookProvider; label: string; placeholder: string; note: string }> = [
  {
    id: 'make',
    label: 'Make.com',
    placeholder: 'https://hook.eu2.make.com/xxxxxxxxxxxxxxxxxxxxxxxx',
    note: 'Buat modul "Webhooks > Custom webhook" di Make.com lalu hubungkan ke Instagram Business, Meta Ads, Notion, atau Google Sheets.',
  },
  {
    id: 'n8n',
    label: 'n8n',
    placeholder: 'https://n8n.domainanda.com/webhook/marketeam-publish',
    note: 'Gunakan node Webhook (method POST) di workflow n8n Anda untuk meneruskan konten otomatis ke Buffer, WordPress, atau Telegram/WhatsApp.',
  },
  {
    id: 'zapier',
    label: 'Zapier',
    placeholder: 'https://hooks.zapier.com/hooks/catch/123456/abcdef/',
    note: 'Pilih trigger "Webhooks by Zapier > Catch Hook" lalu arahkan ke kanal sosial media atau email marketing pilihan Anda.',
  },
  {
    id: 'custom',
    label: 'Custom HTTPS',
    placeholder: 'https://api.domainanda.com/webhooks/marketeam',
    note: 'Endpoint server HTTPS milik Anda sendiri yang menerima JSON POST payload terstruktur.',
  },
];

export function WebhookPublishPanel({
  activeBrand,
  config,
  authToken,
  onChangeConfig,
  onChangeAuthToken,
  readyItems,
  logs,
  isSending,
  onSendTestPing,
  onSendBatchReady,
}: WebhookPublishPanelProps) {
  const [showSamplePayload, setShowSamplePayload] = useState(false);
  const [guideTab, setGuideTab] = useState<'make' | 'n8n' | 'zapier'>('make');
  const activeProvider = PROVIDERS.find((p) => p.id === config.provider) ?? PROVIDERS[0];
  const readyWithVisualCount = readyItems.filter((item) => Boolean(item.imageUrl)).length;

  const samplePayload = {
    event: 'marketeam.content.publish',
    source: 'Marketeam AI',
    provider: config.provider,
    sentAt: new Date().toISOString(),
    brandName: activeBrand.brandName,
    itemCount: 1,
    items: [
      {
        id: 'q_example_01',
        title: `Promo & Edukasi — ${activeBrand.brandName}`,
        channel: 'Instagram',
        contentType: 'Feed / Ads',
        status: 'Scheduled',
        scheduledFor: '2026-12-01T19:00',
        body: '[HOOK] ... naskah konten siap tayang ...',
        metadataSummary: 'Campaign Kit / Kalender 30 Hari',
        imageUrl: 'https://your-marketeam-domain/api/media/3f9a1c2d-....png',
        imageAspectRatio: '4:5',
      },
    ],
  };

  return (
    <div className="p-6 space-y-6">
      <div className="p-5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <Webhook className="w-4 h-4 text-[#1A7A62] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-[#162A47]">
                Webhook Auto-Publish (Make.com · n8n · Zapier · Custom HTTPS)
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Kirim konten berstatus Approved/Scheduled dari Content Queue langsung ke alur otomatisasi publikasi Anda melalui proxy server HTTPS yang aman.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowSamplePayload((prev) => !prev)}
            className="text-xs font-semibold text-[#1A7A62] hover:underline whitespace-nowrap shrink-0 self-start"
          >
            {showSamplePayload ? 'Tutup Contoh JSON' : 'Lihat Format JSON Payload'}
          </button>
        </div>

        {/* Provider Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#475569]">Platform target:</span>
          {PROVIDERS.map((p) => {
            const active = config.provider === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onChangeConfig({ ...config, provider: p.id })}
                className={`h-8 px-3 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#162A47] text-white border-[#162A47]'
                    : 'bg-white text-[#475569] border-[#DDD4C7] hover:text-[#162A47]'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-[#475569]">{activeProvider.note}</p>

        {/* URL & Optional Session Auth Header */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6">
            <label htmlFor="wh-url" className="block text-xs font-semibold text-[#162A47] mb-1">
              URL Webhook Target (Wajib HTTPS)
            </label>
            <input
              id="wh-url"
              type="url"
              value={config.url}
              onChange={(e) => onChangeConfig({ ...config, url: e.target.value })}
              placeholder={activeProvider.placeholder}
              className="w-full h-10 px-3 font-mono text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="wh-auth-header" className="block text-xs font-semibold text-[#162A47] mb-1">
              Header Autentikasi (Opsional)
            </label>
            <select
              id="wh-auth-header"
              value={config.authHeader}
              onChange={(e) =>
                onChangeConfig({ ...config, authHeader: e.target.value as WebhookAuthHeader })
              }
              className="w-full h-10 px-3 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
            >
              <option value="none">Tanpa Header Auth</option>
              <option value="Authorization">Authorization (Bearer)</option>
              <option value="X-API-Key">X-API-Key</option>
              <option value="X-Webhook-Secret">X-Webhook-Secret</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="wh-token" className="block text-xs font-semibold text-[#162A47] mb-1">
              Token / Secret (Memori Sesi)
            </label>
            <input
              id="wh-token"
              type="password"
              disabled={config.authHeader === 'none'}
              value={authToken}
              onChange={(e) => onChangeAuthToken(e.target.value)}
              placeholder={
                config.authHeader === 'none'
                  ? 'Pilih header auth dulu'
                  : 'Hanya disimpan di sesi ini'
              }
              className="w-full h-10 px-3 font-mono text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none disabled:opacity-50"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E6DFD5]">
          <span className="text-xs text-[#64748B]">
            URL Webhook disimpan di browser Anda; token auth hanya di memori sesi.{' '}
            {readyItems.length > 0 && (
              <strong className="text-[#162A47]">
                ({readyWithVisualCount}/{readyItems.length} item siap kirim sudah punya imageUrl)
              </strong>
            )}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isSending || !config.url.trim()}
              onClick={onSendTestPing}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isSending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>Kirim Tes Ping</span>
            </button>

            <button
              type="button"
              disabled={isSending || !config.url.trim() || readyItems.length === 0}
              onClick={onSendBatchReady}
              className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isSending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>Kirim Semua Approved &amp; Scheduled ({readyItems.length})</span>
            </button>
          </div>
        </div>

        {showSamplePayload && (
          <pre className="p-4 bg-white border border-[#E6DFD5] rounded-lg font-mono text-xs text-[#162A47] overflow-x-auto leading-relaxed">
            {JSON.stringify(samplePayload, null, 2)}
          </pre>
        )}
      </div>

      {/* Step-by-step Connection Guide: Make.com (Recommended), n8n, Zapier */}
      <div className="p-5 bg-white border border-[#E6DFD5] rounded-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#162A47]">
              Panduan Koneksi Otomasi (Make.com · n8n · Zapier)
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Rekomendasi utama: <strong>Make.com</strong> (paling cepat untuk Instagram Business, Meta Ads &amp; WordPress) atau <strong>n8n</strong> (biaya paling hemat untuk skala besar).
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg self-start">
            <button
              type="button"
              onClick={() => setGuideTab('make')}
              className={`px-3 py-1 text-xs font-semibold rounded-md ${
                guideTab === 'make' ? 'bg-[#162A47] text-white' : 'text-[#475569]'
              }`}
            >
              Make.com (Rekomendasi)
            </button>
            <button
              type="button"
              onClick={() => setGuideTab('n8n')}
              className={`px-3 py-1 text-xs font-semibold rounded-md ${
                guideTab === 'n8n' ? 'bg-[#162A47] text-white' : 'text-[#475569]'
              }`}
            >
              n8n
            </button>
            <button
              type="button"
              onClick={() => setGuideTab('zapier')}
              className={`px-3 py-1 text-xs font-semibold rounded-md ${
                guideTab === 'zapier' ? 'bg-[#162A47] text-white' : 'text-[#475569]'
              }`}
            >
              Zapier
            </button>
          </div>
        </div>

        {guideTab === 'make' && (
          <ol className="text-xs text-[#334155] space-y-2 list-decimal pl-5 leading-relaxed">
            <li>
              Buat Scenario baru di <strong>Make.com</strong>, tambahkan modul <strong>Webhooks &gt; Custom webhook</strong>, salin URL HTTPS-nya, tempel di atas lalu klik <strong>Kirim Tes Ping</strong> agar Make mengenali struktur JSON.
            </li>
            <li>
              Tambahkan modul <strong>Flow Control &gt; Iterator</strong> dengan Array = <code className="font-mono text-[#162A47]">items[]</code> agar pengiriman massal diproses satu per satu.
            </li>
            <li>
              Tambahkan <strong>Router</strong> berdasarkan <code className="font-mono text-[#162A47]">channel</code>:
              <span className="block mt-1 text-[#475569]">
                • <strong>Instagram:</strong> Modul <em>Instagram for Business &gt; Create a Photo Post</em> — isi <strong>Photo URL</strong> = <code className="font-mono">imageUrl</code> dan <strong>Caption</strong> = <code className="font-mono">body</code>.<br />
                • <strong>Website / SEO:</strong> Modul <em>WordPress &gt; Create a Post</em> — isi <strong>Title</strong> = <code className="font-mono">title</code>, <strong>Content</strong> = <code className="font-mono">body</code>.<br />
                • <strong>Jadwal 30 Hari / TikTok / Meta Ads:</strong> Simpan dulu ke <strong>Google Sheets / Notion / Buffer</strong> menggunakan <code className="font-mono">scheduledFor</code> + <code className="font-mono">imageUrl</code>.
              </span>
            </li>
          </ol>
        )}

        {guideTab === 'n8n' && (
          <ol className="text-xs text-[#334155] space-y-2 list-decimal pl-5 leading-relaxed">
            <li>
              Tambahkan node <strong>Webhook</strong> (HTTP Method: <code className="font-mono">POST</code>, Header Auth opsional <code className="font-mono">X-Webhook-Secret</code>), salin Production URL HTTPS-nya ke form di atas.
            </li>
            <li>
              Tambahkan node <strong>Split Out</strong> pada field <code className="font-mono text-[#162A47]">body.items</code> agar tiap konten di antrean menjadi satu item terpisah.
            </li>
            <li>
              Hubungkan ke node <strong>Switch</strong> berdasarkan <code className="font-mono text-[#162A47]">{'{{ $json.channel }}'}</code> lalu teruskan <code className="font-mono">{'{{ $json.imageUrl }}'}</code> dan <code className="font-mono">{'{{ $json.body }}'}</code> ke node <strong>Meta Graph API (HTTP Request)</strong>, <strong>WordPress</strong>, <strong>Buffer</strong>, atau <strong>Google Sheets</strong>.
            </li>
          </ol>
        )}

        {guideTab === 'zapier' && (
          <ol className="text-xs text-[#334155] space-y-2 list-decimal pl-5 leading-relaxed">
            <li>
              Buat Zap baru dengan trigger <strong>Webhooks by Zapier &gt; Catch Hook</strong>, salin URL-nya ke Marketeam AI lalu klik <strong>Kirim Tes Ping</strong> (memerlukan paket berbayar Zapier untuk Webhooks).
            </li>
            <li>
              Gunakan <strong>Looping by Zapier</strong> pada array <code className="font-mono text-[#162A47]">items</code>, lalu tambahkan <strong>Paths</strong> berdasarkan <code className="font-mono">channel</code>.
            </li>
            <li>
              Petakan field <code className="font-mono text-[#162A47]">imageUrl</code> ke kolom Photo/Image URL dan <code className="font-mono text-[#162A47]">body</code> ke kolom Caption pada action <strong>Instagram for Business</strong>, <strong>Buffer</strong>, atau <strong>WordPress</strong>.
            </li>
          </ol>
        )}
      </div>

      {/* Dispatch Logs */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#162A47]">Riwayat Pengiriman Webhook</h3>
          <span className="font-mono text-xs text-[#64748B] tabular-nums">
            {logs.length} log terakhir
          </span>
        </div>

        {logs.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-[#DDD4C7] rounded-xl text-xs text-[#64748B]">
            Belum ada pengiriman webhook. Masukkan URL HTTPS Make.com / n8n / Zapier lalu klik <strong>Kirim Tes Ping</strong> untuk menguji koneksi.
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#E6DFD5] rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F7F3EC] border-b border-[#E6DFD5] text-[#475569]">
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Waktu</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Target</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Jumlah</th>
                  <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-4 font-semibold">Respons</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DFD5]">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAF6F0]/70">
                    <td className="py-2.5 px-4 font-mono tabular-nums text-[#475569] whitespace-nowrap">
                      {new Date(log.sentAt).toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#162A47] whitespace-nowrap">
                      [{log.provider}] {log.urlHost}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-[#162A47] whitespace-nowrap">
                      {log.isTest ? 'Tes Ping' : `${log.itemCount} item`}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      {log.ok ? (
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-[#1A7A62]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>HTTP {log.statusCode}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-[#DF5B42]">
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{log.statusCode > 0 ? `HTTP ${log.statusCode}` : 'Gagal'}</span>
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-[#334155] max-w-md truncate">{log.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
