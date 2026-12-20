import { CheckCircle2, Users, ShieldCheck } from 'lucide-react';
import type { ModelDiagnostics, SupportedLang } from '../types';
import { TRANSLATIONS } from '../i18n';

interface ModelAuditPanelProps {
  diagnostics: ModelDiagnostics;
  lang: SupportedLang;
}

const TEAM_MEMBERS = [
  { name: 'Duropati', isLeader: true, focus: 'Concept, project planning, system design, testing review, and PRD Product Lead' },
  { name: 'Devya Nand', isLeader: false, focus: '5-area weather feed, 10-zone farm data setup,  desert stress tracking, 2-step AI advice Implementation' },
  { name: 'Dr. Qurat ul ain Shaheen', isLeader: false, focus: 'PRD, project scoping, human validation, slides, and presentation' },
  { name: 'Priya Nand', isLeader: false, focus: 'UI design, crop photo checking, and English/Urdu/Sindhi layout' },
];

export default function ModelAuditPanel({ diagnostics, lang }: ModelAuditPanelProps) {
  const t = TRANSLATIONS[lang];

  return (
    <div className="space-y-6">
      {/* Anti-Overfitting / Anti-Underfitting Verification Card */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t.auditTitle}</h2>
            <p className="text-sm text-slate-600 mt-0.5">{t.auditSubtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Overfit Check: {diagnostics.fitCheck.overfitStatus}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              Underfit Check: {diagnostics.fitCheck.underfitStatus}
            </span>
          </div>
        </div>

        <p className="text-sm text-slate-700 bg-stone-50 border border-slate-200 rounded-xl p-4">
          {diagnostics.fitCheck.summary}
        </p>

        {/* Train / Val / Test Split Table */}
        <div className="overflow-x-auto" dir="ltr">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <th className="py-2.5 pr-4 font-semibold">Disjoint Split</th>
                <th className="py-2.5 px-3 font-semibold text-right">Samples</th>
                <th className="py-2.5 px-3 font-semibold text-right">Macro-F1</th>
                <th className="py-2.5 px-3 font-semibold text-right">Accuracy</th>
                <th className="py-2.5 px-3 font-semibold text-right">MAPE (%)</th>
                <th className="py-2.5 px-3 font-semibold text-right">RMSE (kg/ha)</th>
                <th className="py-2.5 px-3 font-semibold text-right">R²</th>
                <th className="py-2.5 pl-3 font-semibold text-right">80% PI Cov.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-xs tabular-nums">
              {diagnostics.splits.map((sp) => (
                <tr key={sp.splitName} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-4 font-sans font-semibold text-slate-800">{sp.splitName}</td>
                  <td className="py-3 px-3 text-right text-slate-600">{sp.samples}</td>
                  <td className="py-3 px-3 text-right font-semibold text-emerald-700">{sp.macroF1.toFixed(3)}</td>
                  <td className="py-3 px-3 text-right text-slate-700">{(sp.accuracy * 100).toFixed(1)}%</td>
                  <td className="py-3 px-3 text-right text-slate-700">{sp.mapePct.toFixed(2)}%</td>
                  <td className="py-3 px-3 text-right text-slate-700">{sp.rmseKgHa.toFixed(1)}</td>
                  <td className="py-3 px-3 text-right text-slate-700">{sp.r2.toFixed(3)}</td>
                  <td className="py-3 pl-3 text-right text-slate-700">{(sp.conformalCoverage80 * 100).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Modality Ablation + Confusion Matrix */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
          <div className="lg:col-span-6 space-y-3" dir="ltr">
            <h3 className="text-sm font-bold text-slate-900">Single-Modality vs Multimodal Fusion (Held-Out 2025)</h3>
            <div className="space-y-3">
              {diagnostics.ablation.map((ab) => (
                <div key={ab.modality} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{ab.modality}</span>
                    <span className="font-mono text-slate-700 tabular-nums">
                      F1 {ab.macroF1.toFixed(3)} · MAPE {ab.mapePct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="h-2 rounded-full bg-emerald-700"
                      style={{ width: `${Math.min(100, Math.round(ab.macroF1 * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-500 pt-2">
              {diagnostics.architecture} · {diagnostics.regularization}
            </p>
          </div>

          <div className="lg:col-span-6 space-y-3" dir="ltr">
            <h3 className="text-sm font-bold text-slate-900">Held-Out 2025 Confusion Matrix</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-1.5 pr-2 text-left font-sans">Actual \ Pred</th>
                    {diagnostics.confusionMatrix.labels.map((lbl) => (
                      <th key={lbl} className="py-1.5 px-2 text-right font-sans">
                        {lbl.split(' ')[0]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {diagnostics.confusionMatrix.matrix.map((row, rIdx) => (
                    <tr key={diagnostics.confusionMatrix.labels[rIdx]}>
                      <td className="py-2 pr-2 font-sans font-semibold text-slate-700">
                        {diagnostics.confusionMatrix.labels[rIdx]}
                      </td>
                      {row.map((val, cIdx) => (
                        <td
                          key={cIdx}
                          className={`py-2 px-2 text-right ${
                            rIdx === cIdx ? 'font-bold text-emerald-800 bg-emerald-50/70' : 'text-slate-600'
                          }`}
                        >
                          {val}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-500">{diagnostics.honestDisclosure}</p>
          </div>
        </div>
      </section>

      {/* Team Members Section */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
          <Users className="w-5 h-5 text-emerald-700" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t.teamTitle}</h2>
            <p className="text-xs text-slate-500">{t.teamSubtitle}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-5">
          {TEAM_MEMBERS.map((member) => (
            <div
              key={member.name}
              className="rounded-xl border border-slate-200 bg-stone-50/60 p-4 flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900">{member.name}</h3>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                      member.isLeader
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {member.isLeader ? t.teamLeaderRole : t.teamMemberRole}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{member.focus}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
