import React, { useEffect, useState } from 'react';
import {
    fetchSummary, fetchResults, fetchLogs, fetchHealth,
    Summary, APIKeyResult, LogEntry, HealthData, blockKey, throttleKey, unblockKey
} from '../services/api';
import {
    Shield, AlertTriangle, DollarSign, Activity,
    Key, Zap, TrendingUp, Ban
} from 'lucide-react';

const Dashboard: React.FC = () => {
    const [summary, setSummary] = useState<Summary | null>(null);
    const [topKeys, setTopKeys] = useState<APIKeyResult[]>([]);
    const [recentLogs, setRecentLogs] = useState<LogEntry[]>([]);
    const [health, setHealth] = useState<HealthData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadData = async () => {
        try {
            setError(null);
            const [s, r, l, h] = await Promise.all([
                fetchSummary(), fetchResults(), fetchLogs(), fetchHealth()
            ]);
            setSummary(s.data);
            setTopKeys(r.data.slice(0, 5));
            setRecentLogs(l.data.audit_logs.slice(0, 8));
            setHealth(h.data);
        } catch (err) {
            setError('Failed to connect to backend. Is the server running?');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
        const interval = setInterval(loadData, 15000);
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

    const getBadgeClass = (classification: string) => {
        switch (classification) {
            case 'THREAT': return 'badge-threat';
            case 'SUSPICIOUS': return 'badge-suspicious';
            default: return 'badge-safe';
        }
    };

    const getSeverityColor = (severity: string) => {
        switch (severity) {
            case 'CRITICAL': return 'text-red-400';
            case 'WARN': return 'text-amber-400';
            default: return 'text-blue-400';
        }
    };

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[...Array(4)].map((_, i) => (
                        <div key={i} className="glass-card p-5 h-28 skeleton" />
                    ))}
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="glass-card p-8 text-center">
                <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
                <h2 className="text-xl font-semibold mb-2">Connection Error</h2>
                <p className="text-soc-text-dim">{error}</p>
                <button onClick={loadData} className="btn btn-primary mt-4">Retry</button>
            </div>
        );
    }

    const cards = [
        { label: 'API Keys', value: summary?.total_keys ?? 0, icon: Key, color: 'from-blue-500 to-cyan-500', sub: `${summary?.active_keys ?? 0} active` },
        { label: 'Avg Risk Score', value: summary?.avg_risk_score?.toFixed(1) ?? '0', icon: Shield, color: 'from-purple-500 to-pink-500', sub: `${summary?.threat_count ?? 0} threats` },
        { label: 'Total Cost', value: `$${summary?.total_cost?.toFixed(2) ?? '0'}`, icon: DollarSign, color: 'from-amber-500 to-orange-500', sub: `${summary?.total_requests ?? 0} requests` },
        { label: 'Anomalies', value: summary?.total_anomalies ?? 0, icon: Zap, color: 'from-red-500 to-rose-500', sub: `${summary?.blocked_keys ?? 0} blocked` },
    ];

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold gradient-text">Security Dashboard</h1>
                    <p className="text-sm text-soc-text-dim mt-1">Real-time API security monitoring & threat detection</p>
                </div>
                <div className="flex items-center gap-2">
                    <div className={`pulse-dot ${health?.status === 'healthy' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                    <span className="text-xs font-medium text-soc-text-dim">
                        {health?.status === 'healthy' ? 'All Systems Operational' : 'System Degraded'}
                    </span>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {cards.map((card, i) => (
                    <div key={i} className="glass-card card-hover p-5">
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-xs font-medium text-soc-text-dim uppercase tracking-wide">{card.label}</p>
                                <p className="text-2xl font-bold mt-1 text-white">{card.value}</p>
                                <p className="text-xs text-soc-muted mt-1">{card.sub}</p>
                            </div>
                            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center`}>
                                <card.icon className="w-5 h-5 text-white" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Alerts Strip */}
            {(summary?.threat_count ?? 0) > 0 && (
                <div className="glass-card border-red-500/30 p-4 flex items-center gap-3">
                    <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
                    <div>
                        <p className="text-sm font-medium text-red-400">
                            {summary!.threat_count} API key{summary!.threat_count > 1 ? 's' : ''} classified as THREAT
                        </p>
                        <p className="text-xs text-soc-muted">Auto-defense policies are active. Check Defense Center for details.</p>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Top 5 Risky Keys */}
                <div className="lg:col-span-2 glass-card p-5">
                    <h3 className="text-sm font-semibold text-soc-text-dim uppercase tracking-wide mb-4 flex items-center gap-2">
                        <TrendingUp className="w-4 h-4" /> Top 5 Risky API Keys
                    </h3>
                    <div className="space-y-3">
                        {topKeys.length === 0 ? (
                            <p className="text-sm text-soc-muted text-center py-4">No API keys detected yet</p>
                        ) : (
                            topKeys.map((k) => (
                                <div key={k.key} className="flex items-center justify-between p-3 rounded-lg bg-white/[0.03] hover:bg-white/[0.06] transition-colors">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-slate-700 to-slate-600 flex items-center justify-center flex-shrink-0">
                                            <Key className="w-4 h-4 text-slate-300" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium text-white truncate">{k.owner}</p>
                                            <p className="text-[11px] text-soc-muted truncate font-mono">{k.key}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 flex-shrink-0">
                                        <div className="text-right">
                                            <p className="text-sm font-bold text-white">{k.risk_score}</p>
                                            <span className={`badge ${getBadgeClass(k.classification)}`}>{k.classification}</span>
                                        </div>
                                        <div className="flex gap-1">
                                            {k.status !== 'BLOCKED' && (
                                                <button onClick={() => handleAction(k.key, 'block')} className="btn btn-danger text-xs px-2 py-1" title="Block">
                                                    <Ban className="w-3 h-3" />
                                                </button>
                                            )}
                                            {k.status === 'BLOCKED' && (
                                                <button onClick={() => handleAction(k.key, 'unblock')} className="btn btn-success text-xs px-2 py-1" title="Unblock">
                                                    Unblock
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Recent Actions Log */}
                <div className="glass-card p-5">
                    <h3 className="text-sm font-semibold text-soc-text-dim uppercase tracking-wide mb-4 flex items-center gap-2">
                        <Activity className="w-4 h-4" /> Recent Activity
                    </h3>
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                        {recentLogs.length === 0 ? (
                            <p className="text-sm text-soc-muted text-center py-4">No activity yet</p>
                        ) : (
                            recentLogs.map((log) => (
                                <div key={log.id} className="p-2 rounded-lg bg-white/[0.02] text-xs">
                                    <div className="flex items-center gap-2">
                                        <span className={`font-semibold ${getSeverityColor(log.severity)}`}>
                                            {log.severity}
                                        </span>
                                        <span className="text-soc-muted">
                                            {log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : ''}
                                        </span>
                                    </div>
                                    <p className="text-soc-text-dim mt-0.5 truncate">{log.event}: {log.details}</p>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
