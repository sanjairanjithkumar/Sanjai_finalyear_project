import React, { useEffect, useState } from 'react';
import {
    fetchResults, fetchExplain, blockKey, throttleKey, unblockKey,
    APIKeyResult, ExplainResult
} from '../services/api';
import {
    Shield, Search, Ban, Zap, Unlock, Info, X, AlertTriangle
} from 'lucide-react';

const ApiRisks: React.FC = () => {
    const [keys, setKeys] = useState<APIKeyResult[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [explainData, setExplainData] = useState<ExplainResult | null>(null);
    const [explaining, setExplaining] = useState(false);

    const loadData = async () => {
        try {
            setError(null);
            const res = await fetchResults();
            setKeys(res.data);
        } catch {
            setError('Failed to load API key data.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
        const interval = setInterval(loadData, 20000);
        return () => clearInterval(interval);
    }, []);

    const handleAction = async (key: string, action: string) => {
        try {
            if (action === 'block') await blockKey(key);
            else if (action === 'throttle') await throttleKey(key);
            else if (action === 'unblock') await unblockKey(key);
            loadData();
        } catch { }
    };

    const handleExplain = async (key: string) => {
        setExplaining(true);
        try {
            const res = await fetchExplain(key);
            setExplainData(res.data);
        } catch {
            setExplainData(null);
        } finally {
            setExplaining(false);
        }
    };

    const getBadgeClass = (val: string) => {
        switch (val) {
            case 'THREAT': return 'badge-threat';
            case 'SUSPICIOUS': return 'badge-suspicious';
            case 'SAFE': return 'badge-safe';
            case 'BLOCKED': return 'badge-blocked';
            case 'THROTTLED': return 'badge-throttled';
            case 'ACTIVE': return 'badge-active';
            default: return 'badge-safe';
        }
    };

    const getRiskColor = (score: number) => {
        if (score >= 80) return 'text-red-400';
        if (score >= 50) return 'text-amber-400';
        return 'text-emerald-400';
    };

    const filtered = keys.filter(k =>
        k.key.toLowerCase().includes(search.toLowerCase()) ||
        k.owner.toLowerCase().includes(search.toLowerCase())
    );

    if (loading) {
        return (
            <div className="space-y-4">
                <div className="skeleton h-10 w-full rounded-lg" />
                {[...Array(5)].map((_, i) => <div key={i} className="skeleton h-16 w-full rounded-lg" />)}
            </div>
        );
    }

    if (error) {
        return (
            <div className="glass-card p-8 text-center">
                <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
                <p className="text-soc-text-dim">{error}</p>
                <button onClick={loadData} className="btn btn-primary mt-4">Retry</button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold gradient-text">API Risk Analysis</h1>
                    <p className="text-sm text-soc-text-dim mt-1">{keys.length} API keys monitored</p>
                </div>
            </div>

            {/* Search */}
            <div className="glass-card p-3 flex items-center gap-3">
                <Search className="w-4 h-4 text-soc-muted" />
                <input
                    type="text"
                    placeholder="Search by key or owner..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="bg-transparent border-none outline-none text-sm text-white flex-1 placeholder:text-soc-muted"
                />
            </div>

            {/* Table */}
            <div className="glass-card overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-soc-border">
                                <th className="px-4 py-3 text-left text-xs font-semibold text-soc-text-dim uppercase tracking-wide">Owner / Key</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-soc-text-dim uppercase tracking-wide">Risk</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-soc-text-dim uppercase tracking-wide">Status</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-soc-text-dim uppercase tracking-wide">Class</th>
                                <th className="px-4 py-3 text-right text-xs font-semibold text-soc-text-dim uppercase tracking-wide">RPM</th>
                                <th className="px-4 py-3 text-right text-xs font-semibold text-soc-text-dim uppercase tracking-wide">Errors</th>
                                <th className="px-4 py-3 text-right text-xs font-semibold text-soc-text-dim uppercase tracking-wide">Cost</th>
                                <th className="px-4 py-3 text-center text-xs font-semibold text-soc-text-dim uppercase tracking-wide">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="px-4 py-8 text-center text-soc-muted">No API keys found</td>
                                </tr>
                            ) : (
                                filtered.map((k) => (
                                    <tr key={k.key} className="border-b border-soc-border/50 hover:bg-white/[0.02] transition-colors">
                                        <td className="px-4 py-3">
                                            <p className="font-medium text-white">{k.owner}</p>
                                            <p className="text-[11px] text-soc-muted font-mono truncate max-w-[200px]">{k.key}</p>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`text-lg font-bold ${getRiskColor(k.risk_score)}`}>{k.risk_score}</span>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`badge ${getBadgeClass(k.status)}`}>{k.status}</span>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`badge ${getBadgeClass(k.classification)}`}>{k.classification}</span>
                                        </td>
                                        <td className="px-4 py-3 text-right font-mono text-soc-text-dim">{k.rpm}</td>
                                        <td className="px-4 py-3 text-right font-mono text-soc-text-dim">{k.error_count}</td>
                                        <td className="px-4 py-3 text-right font-mono text-soc-text-dim">${k.cost_accrued.toFixed(2)}</td>
                                        <td className="px-4 py-3 text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                <button onClick={() => handleExplain(k.key)} className="btn btn-ghost text-xs px-2 py-1" title="Explain">
                                                    <Info className="w-3.5 h-3.5" />
                                                </button>
                                                {k.status !== 'BLOCKED' && (
                                                    <>
                                                        <button onClick={() => handleAction(k.key, 'block')} className="btn btn-danger text-xs px-2 py-1" title="Block">
                                                            <Ban className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button onClick={() => handleAction(k.key, 'throttle')} className="btn btn-warning text-xs px-2 py-1" title="Throttle">
                                                            <Zap className="w-3.5 h-3.5" />
                                                        </button>
                                                    </>
                                                )}
                                                {k.status === 'BLOCKED' && (
                                                    <button onClick={() => handleAction(k.key, 'unblock')} className="btn btn-success text-xs px-2 py-1" title="Unblock">
                                                        <Unlock className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Explain Modal */}
            {explainData && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
                    <div className="glass-card max-w-lg w-full p-6 relative">
                        <button onClick={() => setExplainData(null)} className="absolute top-4 right-4 text-soc-muted hover:text-white">
                            <X className="w-5 h-5" />
                        </button>
                        <h3 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
                            <Shield className="w-5 h-5 text-blue-400" /> Risk Explanation
                        </h3>
                        <p className="text-xs text-soc-muted font-mono mb-4">{explainData.api_key}</p>

                        <div className="flex items-center gap-4 mb-4">
                            <div className="text-center">
                                <p className={`text-3xl font-bold ${getRiskColor(explainData.risk_score)}`}>{explainData.risk_score}</p>
                                <p className="text-xs text-soc-muted">Risk Score</p>
                            </div>
                            <span className={`badge ${getBadgeClass(explainData.classification)}`}>{explainData.classification}</span>
                        </div>

                        <div className="p-3 rounded-lg bg-white/[0.03] mb-4">
                            <p className="text-sm text-soc-text">{explainData.reason}</p>
                        </div>

                        {explainData.breakdown.length > 0 && (
                            <div>
                                <h4 className="text-xs font-semibold text-soc-text-dim uppercase tracking-wide mb-2">Score Breakdown</h4>
                                <div className="space-y-2">
                                    {explainData.breakdown.map((b, i) => (
                                        <div key={i} className="flex items-start justify-between p-2 rounded bg-white/[0.02]">
                                            <div className="flex-1">
                                                <p className="text-xs font-medium text-white">{b.factor}</p>
                                                <p className="text-[11px] text-soc-muted">{b.detail}</p>
                                            </div>
                                            <span className="text-sm font-bold text-amber-400 ml-3">+{b.contribution}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ApiRisks;
