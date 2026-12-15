import { X } from 'lucide-react'

interface RiskRulesModalProps {
  open: boolean
  onClose: () => void
}

export function RiskRulesModal({ open, onClose }: RiskRulesModalProps) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">Weather Risk &amp; Load Rules</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close risk rules"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 font-semibold">Condition</th>
                <th className="py-2 px-2 font-semibold text-emerald-700">Low</th>
                <th className="py-2 px-2 font-semibold text-amber-700">Moderate</th>
                <th className="py-2 px-2 font-semibold text-orange-700">High</th>
                <th className="py-2 px-2 font-semibold text-red-700">Severe</th>
                <th className="py-2 pl-2 font-semibold text-purple-800">No Travel</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums text-slate-700">
              <tr>
                <td className="py-2 pr-3 font-semibold text-slate-900">Wind</td>
                <td className="py-2 px-2">&lt;25 mph</td>
                <td className="py-2 px-2">25–34</td>
                <td className="py-2 px-2">35–44</td>
                <td className="py-2 px-2">45–54</td>
                <td className="py-2 pl-2 font-semibold">&ge;55 mph</td>
              </tr>
              <tr>
                <td className="py-2 pr-3 font-semibold text-slate-900">Rain</td>
                <td className="py-2 px-2">&lt;0.10 in/hr</td>
                <td className="py-2 px-2">0.10–0.25</td>
                <td className="py-2 px-2">0.25–0.50</td>
                <td className="py-2 px-2">0.50–1.00</td>
                <td className="py-2 pl-2 font-semibold">&gt;1.00</td>
              </tr>
              <tr>
                <td className="py-2 pr-3 font-semibold text-slate-900">Snow</td>
                <td className="py-2 px-2">&lt;0.5 in/hr</td>
                <td className="py-2 px-2">0.5–1.0</td>
                <td className="py-2 px-2">1.0–2.0</td>
                <td className="py-2 px-2">2.0–3.0</td>
                <td className="py-2 pl-2 font-semibold">&gt;3.0</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700 space-y-1.5">
          <h3 className="font-semibold text-slate-900">Load Weight Escalations</h3>
          <ul className="list-disc pl-4 space-y-1">
            <li>
              <strong>&ge;55 mph</strong> wind &rarr; <strong>No Travel</strong> for any load
            </li>
            <li>
              <strong>45–54 mph</strong> wind + <strong>&gt;30,000 lb</strong> &rarr;{' '}
              <strong>No Travel</strong>
            </li>
            <li>
              <strong>35–44 mph</strong> wind + <strong>&gt;40,000 lb</strong> &rarr;{' '}
              <strong>Severe</strong>
            </li>
          </ul>
        </div>

        <div className="mt-3 text-xs text-slate-500">
          <strong>Route ranking priority:</strong> Fewest No Travel miles &rarr; Fewest Severe
          miles &rarr; Fewest High miles &rarr; Lowest average risk &rarr; Shortest travel time.
        </div>
      </div>
    </div>
  )
}
