import React, { useEffect, useState } from 'react';
import { fetchLogs, LogsData } from '../services/api';
import { AlertTriangle, Filter } from 'lucide-react';

const Logs: React.FC = () => {
    const [data, setData] = useState<LogsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [tab, setTab] = useState<'audit' | 'usage'>('audit');
    const [severityFilter, setSeverityFilter] = useState('ALL');

    const loadData = async () => {
        try {
            setError(null);
            const res = await fetchLogs();
            setData(res.data);
        } catch { setError('Failed to load logs.'); }
        finally { setLoading(false); }
    };

    useEffect(() => {
        loadData();
        const iv = setInterval(loadData, 20000);
        return () => clearInterval(iv);
    }, []);

    const sevColor = (s: string) =>
        s === 'CRITICAL' ? 'text-red-400 bg-red-500/10' :
            s === 'WARN' ? 'text-amber-400 bg-amber-500/10' : 'text-blue-400 bg-blue-500/10';

    if (loading) return <div className="space-y-4">{[...Array(6)].map((_, i) => <div key={i} className="skeleton h-12 rounded-lg" />)}</div>;
    if (error) return <div className="glass-card p-8 text-center"><AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" /><p className="text-soc-text-dim">{error}</p><button onClick={loadData} className="btn btn-primary mt-4">Retry</button></div>;

    const audits = severityFilter === 'ALL' ? (data?.audit_logs || []) : (data?.audit_logs || []).filter(l => l.severity === severityFilter);

    return (
        <div className="space-y-6">
            <div><h1 className="text-2xl font-bold gradient-text">System Logs</h1><p className="text-sm text-soc-text-dim mt-1">Audit trail & usage logs</p></div>

            <div className="flex items-center gap-2 border-b border-soc-border pb-1">
                {(['audit', 'usage'] as const).map(t => (
                    <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${tab === t ? 'bg-blue-600/20 text-blue-400 border-b-2 border-blue-400' : 'text-soc-text-dim hover:text-white'}`}>
                        {t === 'audit' ? `Audit (${data?.audit_logs.length ?? 0})` : `Usage (${data?.usage_logs.length ?? 0})`}
                    </button>
                ))}
            </div>

            {tab === 'audit' && (
                <div className="space-y-4">
                    <div className="flex items-center gap-2">
                        <Filter className="w-4 h-4 text-soc-muted" />
                        {['ALL', 'INFO', 'WARN', 'CRITICAL'].map(s => (
                            <button key={s} onClick={() => setSeverityFilter(s)} className={`px-3 py-1 rounded-full text-xs font-medium ${severityFilter === s ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30' : 'text-soc-text-dim bg-white/5'}`}>{s}</button>
                        ))}
                    </div>
                    <div className="glass-card">{audits.length === 0 ? <div className="p-8 text-center text-soc-muted">No logs</div> : audits.map(l => (
                        <div key={l.id} className="flex items-start gap-3 p-3 border-b border-soc-border/30 hover:bg-white/[0.02]">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${sevColor(l.severity)}`}>{l.severity}</span>
                            <div className="flex-1 min-w-0"><p className="text-sm font-medium text-white">{l.event}</p><p className="text-xs text-soc-muted truncate">{l.details}</p></div>
                            <span className="text-[11px] text-soc-muted flex-shrink-0">{l.timestamp ? new Date(l.timestamp).toLocaleString() : ''}</span>
                        </div>
                    ))}</div>
                </div>
            )}

            {tab === 'usage' && (
                <div className="glass-card overflow-x-auto">
                    <table className="w-full text-xs">
                        <thead><tr className="border-b border-soc-border">
                            {['API Key', 'Endpoint', 'Status', 'Response', 'Cost', 'Anomaly', 'Time'].map(h => <th key={h} className="px-3 py-2 text-soc-text-dim font-semibold uppercase text-left">{h}</th>)}
                        </tr></thead>
                        <tbody>{(data?.usage_logs || []).map(l => (
                            <tr key={l.id} className={`border-b border-soc-border/20 hover:bg-white/[0.02] ${l.is_anomaly ? 'bg-red-500/[0.05]' : ''}`}>
                                <td className="px-3 py-2 font-mono text-soc-text-dim truncate max-w-[120px]">{l.api_key}</td>
                                <td className="px-3 py-2 text-soc-text-dim">{l.endpoint}</td>
                                <td className="px-3 py-2"><span className={l.status_code >= 400 ? 'text-red-400' : 'text-emerald-400'}>{l.status_code}</span></td>
                                <td className="px-3 py-2 font-mono text-soc-text-dim">{l.response_time_ms}ms</td>
                                <td className="px-3 py-2 font-mono text-soc-text-dim">${l.cost.toFixed(4)}</td>
                                <td className="px-3 py-2">{l.is_anomaly && <span className="text-red-400 font-bold">⚠</span>}</td>
                                <td className="px-3 py-2 text-soc-muted">{l.timestamp ? new Date(l.timestamp).toLocaleTimeString() : ''}</td>
                            </tr>
                        ))}</tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default Logs;
