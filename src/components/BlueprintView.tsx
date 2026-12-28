import { onAuthStateChanged } from 'firebase/auth';
import { Check, Copy, Download, Loader2, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchBlueprint } from '../lib/apiClient';
import { exportJsonFile } from '../lib/exporters';
import { auth } from '../lib/firebase';
import type { BlueprintPayload } from '../shared/marketingTypes';

export function BlueprintView() {
  const [blueprint, setBlueprint] = useState<BlueprintPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<'prompts' | 'brandSchema' | 'campaignSchema'>(
    'prompts'
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const load = () => {
      fetchBlueprint()
        .then((data) => {
          if (mounted) {
            setBlueprint(data);
            setError(null);
          }
        })
        .catch((err) => {
          if (mounted) {
            setError(err instanceof Error ? err.message : 'Gagal memuat blueprint sistem.');
          }
        });
    };

    const unsubscribe = onAuthStateChanged(auth, () => {
      load();
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  function handleCopy(key: string, value: string) {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1600);
  }

  return (
    <div className="w-full space-y-6">
      <section className="bg-white border border-[#E6DFD5] rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(22,42,71,0.05)]">
        <div className="bg-[#162A47] px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              Agent System Prompts & JSON Schemas
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Dokumentasi arsitektur agen yang aktif digunakan oleh Orchestrator, 5 sub-agen spesialis, dan kontrak output terstruktur.
            </p>
          </div>

          {blueprint && (
            <button
              type="button"
              aria-label="Unduh Blueprint JSON"
              onClick={() => exportJsonFile(blueprint, 'marketeam-ai-blueprint.json')}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#DF5B42] hover:bg-[#C94B33] rounded-lg whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Unduh Blueprint JSON</span>
            </button>
          )}
        </div>

        <div className="px-6 py-3.5 bg-[#FAF6F0] border-b border-[#E6DFD5]">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-[#E6DFD5] rounded-lg w-fit">
            <button
              type="button"
              aria-label="Tampilkan System Prompts"
              onClick={() => setActiveSection('prompts')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeSection === 'prompts'
                  ? 'bg-[#162A47] text-white'
                  : 'text-[#475569] hover:text-[#162A47]'
              }`}
            >
              System Prompts (Orchestrator + 5 Agen)
            </button>
            <button
              type="button"
              aria-label="Tampilkan Brand Brain JSON Schema"
              onClick={() => setActiveSection('brandSchema')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeSection === 'brandSchema'
                  ? 'bg-[#162A47] text-white'
                  : 'text-[#475569] hover:text-[#162A47]'
              }`}
            >
              Brand Brain JSON Schema
            </button>
            <button
              type="button"
              aria-label="Tampilkan Multi-Agent Output Schemas"
              onClick={() => setActiveSection('campaignSchema')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeSection === 'campaignSchema'
                  ? 'bg-[#162A47] text-white'
                  : 'text-[#475569] hover:text-[#162A47]'
              }`}
            >
              Multi-Agent Output Schemas
            </button>
          </div>
        </div>

        <div className="p-6">
          {error && (
            <div className="p-4 bg-[#FEF2F0] border border-[#DF5B42]/40 rounded-lg text-sm text-[#9A3422]">
              {error}
            </div>
          )}

          {!blueprint && !error && (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#475569]">
              <Loader2 className="w-4 h-4 animate-spin text-[#E87D1E]" aria-hidden="true" />
              <span>Memuat blueprint dari server...</span>
            </div>
          )}

          {blueprint?.isRedacted && (
            <div className="mb-4 p-3.5 bg-[#FAF6F0] border border-[#1A7A62]/30 rounded-xl flex items-start gap-2.5 text-xs text-[#162A47]">
              <ShieldCheck className="w-4 h-4 text-[#1A7A62] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Mode ringkasan publik aktif. Teks prompt inti dan detail model internal hanya tampil penuh saat Anda masuk menggunakan akun Super Admin.
              </span>
            </div>
          )}

          {blueprint && activeSection === 'prompts' && (
            <div className="space-y-4">
              {blueprint.prompts.map((agent, idx) => (
                <div
                  key={agent.key}
                  className={`bg-white border rounded-xl p-5 space-y-3 ${
                    idx % 2 === 0 ? 'border-[#1A7A62]/45' : 'border-[#E87D1E]/55'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-mono">
                        <span
                          aria-hidden="true"
                          className={`inline-block w-5 h-1 rounded-full ${
                            idx % 2 === 0 ? 'bg-[#1A7A62]' : 'bg-[#E87D1E]'
                          }`}
                        />
                        <span className="text-[#64748B]">0{idx}</span>
                        <span aria-hidden="true" className="text-[#CBD5E1]">
                          ·
                        </span>
                        <span className="text-[#1A7A62] font-semibold">{agent.model}</span>
                      </div>
                      <h2 className="text-base font-bold text-[#162A47] mt-1">{agent.title}</h2>
                      <p className="text-xs text-[#475569] mt-0.5">{agent.roleSummary}</p>
                    </div>

                    {!blueprint.isRedacted && (
                      <button
                        type="button"
                        aria-label={`Salin prompt ${agent.title}`}
                        onClick={() => handleCopy(agent.key, agent.systemPrompt)}
                        className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] hover:bg-[#F2EAE0] rounded-md whitespace-nowrap shrink-0"
                      >
                        {copiedKey === agent.key ? (
                          <Check className="w-3.5 h-3.5 text-[#1A7A62]" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{copiedKey === agent.key ? 'Disalin' : 'Salin Prompt'}</span>
                      </button>
                    )}
                  </div>

                  <pre className="p-4 bg-[#FAF6F0]/70 border border-[#E6DFD5] rounded-lg text-xs font-mono text-[#162A47] whitespace-pre-wrap leading-relaxed overflow-x-auto">
                    {agent.systemPrompt}
                  </pre>
                </div>
              ))}
            </div>
          )}

          {blueprint && activeSection === 'brandSchema' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-bold text-[#162A47]">
                  Brand Brain JSON Contract (Contoh Lengkap)
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      'brandSchema',
                      JSON.stringify(blueprint.brandBrainSchemaExample, null, 2)
                    )
                  }
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] hover:bg-[#F2EAE0] rounded-md whitespace-nowrap"
                >
                  {copiedKey === 'brandSchema' ? (
                    <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'brandSchema' ? 'Disalin' : 'Salin JSON'}</span>
                </button>
              </div>
              <pre className="p-4 bg-[#FAF6F0]/70 border border-[#E6DFD5] rounded-lg text-xs font-mono text-[#162A47] overflow-x-auto leading-relaxed">
                {JSON.stringify(blueprint.brandBrainSchemaExample, null, 2)}
              </pre>
            </div>
          )}

          {blueprint && activeSection === 'campaignSchema' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-bold text-[#162A47]">
                  Multi-Agent Gemini Structured Output Schemas (Type Definitions)
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      'campaignSchema',
                      JSON.stringify(blueprint.campaignOutputSchemaOutline, null, 2)
                    )
                  }
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] hover:bg-[#F2EAE0] rounded-md whitespace-nowrap"
                >
                  {copiedKey === 'campaignSchema' ? (
                    <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'campaignSchema' ? 'Disalin' : 'Salin Schema'}</span>
                </button>
              </div>
              <pre className="p-4 bg-[#FAF6F0]/70 border border-[#E6DFD5] rounded-lg text-xs font-mono text-[#162A47] overflow-x-auto leading-relaxed max-h-[640px]">
                {JSON.stringify(blueprint.campaignOutputSchemaOutline, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
