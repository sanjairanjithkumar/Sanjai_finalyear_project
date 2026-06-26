import React, { useEffect, useState } from 'react';
import { fetchSystemMetrics, fetchHealth, SystemMetrics, HealthData } from '../services/api';
import { Server, Clock, Zap, Shield, Database, AlertTriangle, Activity } from 'lucide-react';

const SystemDashboard: React.FC = () => {
    const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
    const [health, setHealth] = useState<HealthData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadData = async () => {
        try { setError(null); const [m, h] = await Promise.all([fetchSystemMetrics(), fetchHealth()]); setMetrics(m.data); setHealth(h.data); }
        catch { setError('Failed to load system data.'); }
        finally { setLoading(false); }
    };

    useEffect(() => { loadData(); const iv = setInterval(loadData, 15000); return () => clearInterval(iv); }, []);

    const fmtUptime = (s: number) => { const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); return `${h}h ${m}m ${Math.floor(s % 60)}s`; };

    if (loading) return <div className="space-y-4">{[...Array(4)].map((_, i) => <div key={i} className="skeleton h-28 rounded-xl" />)}</div>;
    if (error) return <div className="glass-card p-8 text-center"><AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" /><p className="text-soc-text-dim">{error}</p><button onClick={loadData} className="btn btn-primary mt-4">Retry</button></div>;

    const items = [
        { label: 'Status', value: metrics?.status?.toUpperCase() || 'N/A', icon: Activity, color: 'from-emerald-500 to-green-500', sub: health?.version || '' },
        { label: 'Environment', value: metrics?.environment?.toUpperCase() || 'LOCAL', icon: Server, color: 'from-blue-500 to-cyan-500', sub: `DB: ${metrics?.db_size_kb?.toFixed(1) || 0} KB` },
        { label: 'Uptime', value: fmtUptime(metrics?.uptime_seconds || 0), icon: Clock, color: 'from-purple-500 to-pink-500', sub: `Since start` },
        { label: 'Requests', value: metrics?.total_requests_processed || 0, icon: Zap, color: 'from-amber-500 to-orange-500', sub: `${metrics?.total_attacks_detected || 0} anomalies` },
        { label: 'Blocks', value: metrics?.total_blocks || 0, icon: Shield, color: 'from-red-500 to-rose-500', sub: `${metrics?.total_throttles || 0} throttles` },
        { label: 'Database', value: `${metrics?.db_size_kb?.toFixed(1) || 0} KB`, icon: Database, color: 'from-teal-500 to-emerald-500', sub: metrics?.last_analysis ? `Last: ${new Date(metrics.last_analysis).toLocaleTimeString()}` : 'No analysis yet' },
    ];

    return (
        <div className="space-y-6">
            <div><h1 className="text-2xl font-bold gradient-text">System Dashboard</h1><p className="text-sm text-soc-text-dim mt-1">Backend health, environment & performance counters</p></div>

            <div className="glass-card p-4 flex items-center gap-3">
                <div className={`pulse-dot ${health?.status === 'healthy' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                <div>
                    <p className="text-sm font-medium text-white">{health?.status === 'healthy' ? 'All Systems Operational' : 'System Issue Detected'}</p>
                    <p className="text-xs text-soc-muted">{health?.environment || 'local'} — v{health?.version || '1.0.0'}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((c, i) => (
                    <div key={i} className="glass-card card-hover p-5">
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-xs font-medium text-soc-text-dim uppercase tracking-wide">{c.label}</p>
                                <p className="text-2xl font-bold mt-1 text-white">{c.value}</p>
                                <p className="text-xs text-soc-muted mt-1">{c.sub}</p>
                            </div>
                            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${c.color} flex items-center justify-center`}>
                                <c.icon className="w-5 h-5 text-white" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default SystemDashboard;
