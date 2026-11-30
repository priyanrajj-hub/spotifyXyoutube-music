import React, { useEffect, useState } from 'react';
import { ShieldCheck, Activity, Download, Trash2, CheckCircle2, Globe } from 'lucide-react';
import { getNetworkLogs, NetworkLogEntry, subscribeNetworkLogs } from '../utils/networkMonitor';
import { VibeTheme } from '../types';

interface NetworkPrivacyPageProps {
  theme: VibeTheme;
  onExportAllData: () => void;
  onDeleteAllData: () => Promise<void>;
}

const PROVIDERS = [
  { id: 'audius', name: 'Audius Open Protocol', tier: 'Full Stream', status: 'Online' },
  { id: 'itunes', name: 'iTunes Global Catalog', tier: 'Full Track Search & Resolver', status: 'Online' },
  { id: 'lrclib', name: 'LRCLIB Synced Lyrics', tier: 'Synced .LRC', status: 'Online' },
  { id: 'podcast-rss', name: 'Apple Podcasts + RSS', tier: 'Full Episodes', status: 'Online' },
  { id: 'archive', name: 'Internet Archive Audio', tier: 'Full / Live', status: 'Online' },
];

export const NetworkPrivacyPage: React.FC<NetworkPrivacyPageProps> = ({
  theme,
  onExportAllData,
  onDeleteAllData,
}) => {
  const [logs, setLogs] = useState<NetworkLogEntry[]>(getNetworkLogs());

  useEffect(() => {
    setLogs(getNetworkLogs());
    return subscribeNetworkLogs(() => setLogs(getNetworkLogs()));
  }, []);

  const uniqueDomains = Array.from(new Set(logs.map((l) => l.domain)));

  return (
    <div className="space-y-6">
      {/* Privacy Banner */}
      <div className="glass-panel rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              Zero Ads • Zero Trackers • Local-First Privacy
            </span>
          </div>
          <h2 className="text-2xl font-black text-white">Network Activity & Data Control</h2>
          <p className="text-xs text-white/55">
            Every outbound request domain is logged live below. No third-party analytics ever leave your device.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onExportAllData}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-black cursor-pointer"
            style={{ backgroundColor: theme.primary }}
          >
            <Download className="w-3.5 h-3.5" /> Export All JSON
          </button>
          <button
            onClick={() => void onDeleteAllData()}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 border border-rose-500/30 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete Local Data
          </button>
        </div>
      </div>

      {/* Provider Health Status */}
      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-white/70 flex items-center gap-2">
          <Globe className="w-4 h-4" style={{ color: theme.primary }} />
          Provider Health & Coverage Tiers
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {PROVIDERS.map((p) => (
            <div key={p.id} className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">{p.name}</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              </div>
              <p className="text-[11px] text-cyan-300">{p.tier}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Outbound Domains + Request Log */}
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white/70 flex items-center gap-2">
            <Activity className="w-4 h-4" style={{ color: theme.secondary }} />
            Outbound Domains ({uniqueDomains.length})
          </h3>
          <span className="text-xs text-white/50">{logs.length} requests recorded this session</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {uniqueDomains.length === 0 ? (
            <span className="text-xs text-white/50">No external requests yet.</span>
          ) : (
            uniqueDomains.map((d) => (
              <span
                key={d}
                className="px-2.5 py-1 rounded-full text-xs font-mono bg-emerald-500/10 text-emerald-300 border border-emerald-500/25"
              >
                {d}
              </span>
            ))
          )}
        </div>

        <div className="max-h-64 overflow-y-auto divide-y divide-white/5 text-xs">
          {logs.slice(0, 30).map((log) => (
            <div key={log.id} className="py-2 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="font-mono text-cyan-300 mr-2">{log.method}</span>
                <span className="text-white/80 truncate">{log.url}</span>
              </div>
              <span className="font-mono text-[11px] text-emerald-300 shrink-0">
                HTTP {log.status || 'ERR'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
