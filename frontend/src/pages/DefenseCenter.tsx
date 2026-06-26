import React, { useEffect, useState } from 'react';
import {
    fetchDefenseStatus, simulateAttack, blockKey, unblockKey, throttleKey,
    DefenseStatus
} from '../services/api';
import {
    Swords, Shield, Ban, Zap, Unlock, Clock,
    AlertTriangle, Play, Crosshair, DollarSign
} from 'lucide-react';

const DefenseCenter: React.FC = () => {
    const [data, setData] = useState<DefenseStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [simulating, setSimulating] = useState(false);
    const [simResult, setSimResult] = useState<string | null>(null);

    const loadData = async () => {
        try {
            setError(null);
            const res = await fetchDefenseStatus();
            setData(res.data);
        } catch {
            setError('Failed to load defense data.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
        const interval = setInterval(loadData, 15000);
        return () => clearInterval(interval);
    }, []);

    const handleSimulate = async (type: string) => {
        setSimulating(true);
        setSimResult(null);
        try {
            const res = await simulateAttack(type);
            setSimResult(`✅ ${type.replace('_', ' ')} attack simulated successfully!`);
            setTimeout(loadData, 1000);
        } catch {
            setSimResult('❌ Simulation failed.');
        } finally {
            setSimulating(false);
        }
    };

    const handleAction = async (key: string, action: string) => {
        try {
            if (action === 'block') await blockKey(key);
            else if (action === 'unblock') await unblockKey(key);
            else if (action === 'throttle') await throttleKey(key);
            loadData();
        } catch { }
    };

    const getActionColor = (action: string) => {
        if (action.includes('BLOCK')) return 'text-red-400';
        if (action.includes('THROTTLE')) return 'text-amber-400';
        if (action.includes('UNBLOCK')) return 'text-emerald-400';
        return 'text-blue-400';
    };

    if (loading) {
        return (
            <div className="space-y-6">
                {[...Array(3)].map((_, i) => <div key={i} className="skeleton h-40 rounded-xl" />)}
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
            <div>
                <h1 className="text-2xl font-bold gradient-text">Defense Center</h1>
                <p className="text-sm text-soc-text-dim mt-1">Active defense, attack simulation & policy management</p>
            </div>

            {/* Attack Simulation */}
            <div className="glass-card p-5">
                <h3 className="text-sm font-semibold text-soc-text-dim uppercase tracking-wide mb-4 flex items-center gap-2">
                    <Play className="w-4 h-4" /> Attack Simulation
                </h3>
                <p className="text-xs text-soc-muted mb-4">
                    Simulate attacks to test detection and auto-defense. Results will appear in the dashboard.
                </p>
                <div className="flex flex-wrap gap-3">
                    <button
                        onClick={() => handleSimulate('brute_force')}
                        disabled={simulating}
                        className="btn btn-danger flex items-center gap-2"
                    >
                        <Crosshair className="w-4 h-4" />
                        Brute Force Attack
                    </button>
                    <button
                        onClick={() => handleSimulate('cost_spike')}
                        disabled={simulating}
                        className="btn btn-warning flex items-center gap-2"
                    >
                        <DollarSign className="w-4 h-4" />
                        Cost Spike Attack
                    </button>
                    <button
                        onClick={() => handleSimulate('mixed')}
                        disabled={simulating}
                        className="btn btn-primary flex items-center gap-2"
                    >
                        <Swords className="w-4 h-4" />
                        Mixed Attack
                    </button>
                </div>
                {simResult && (
                    <p className="text-sm mt-3 text-soc-text">{simResult}</p>
                )}
            </div>

            {/* Key Status Lists */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Active */}
                <div className="glass-card p-5">
                    <h3 className="text-sm font-semibold text-emerald-400 uppercase tracking-wide mb-3 flex items-center gap-2">
                        <Shield className="w-4 h-4" /> Active ({data?.active_keys.length ?? 0})
                    </h3>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                        {(data?.active_keys || []).map(k => (
                            <div key={k} className="flex items-center justify-between p-2 rounded bg-white/[0.03] text-xs">
                                <span className="font-mono text-soc-text-dim truncate max-w-[120px]">{k}</span>
                                <div className="flex gap-1">
                                    <button onClick={() => handleAction(k, 'throttle')} className="btn btn-warning text-[10px] px-1.5 py-0.5">
                                        <Zap className="w-3 h-3" />
                                    </button>
                                    <button onClick={() => handleAction(k, 'block')} className="btn btn-danger text-[10px] px-1.5 py-0.5">
                                        <Ban className="w-3 h-3" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Throttled */}
                <div className="glass-card p-5">
                    <h3 className="text-sm font-semibold text-amber-400 uppercase tracking-wide mb-3 flex items-center gap-2">
                        <Zap className="w-4 h-4" /> Throttled ({data?.throttled_keys.length ?? 0})
                    </h3>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                        {(data?.throttled_keys || []).map(k => (
                            <div key={k} className="flex items-center justify-between p-2 rounded bg-white/[0.03] text-xs">
                                <span className="font-mono text-soc-text-dim truncate max-w-[120px]">{k}</span>
                                <div className="flex gap-1">
                                    <button onClick={() => handleAction(k, 'unblock')} className="btn btn-success text-[10px] px-1.5 py-0.5">
                                        <Unlock className="w-3 h-3" />
                                    </button>
                                    <button onClick={() => handleAction(k, 'block')} className="btn btn-danger text-[10px] px-1.5 py-0.5">
                                        <Ban className="w-3 h-3" />
                                    </button>
                                </div>
                            </div>
                        ))}
                        {(data?.throttled_keys || []).length === 0 && (
                            <p className="text-xs text-soc-muted text-center py-2">None</p>
                        )}
                    </div>
                </div>

                {/* Blocked */}
                <div className="glass-card p-5">
                    <h3 className="text-sm font-semibold text-red-400 uppercase tracking-wide mb-3 flex items-center gap-2">
                        <Ban className="w-4 h-4" /> Blocked ({data?.blocked_keys.length ?? 0})
                    </h3>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                        {(data?.blocked_keys || []).map(k => (
                            <div key={k} className="flex items-center justify-between p-2 rounded bg-white/[0.03] text-xs">
                                <span className="font-mono text-soc-text-dim truncate max-w-[120px]">{k}</span>
                                <button onClick={() => handleAction(k, 'unblock')} className="btn btn-success text-[10px] px-1.5 py-0.5">
                                    <Unlock className="w-3 h-3" />
                                </button>
                            </div>
                        ))}
                        {(data?.blocked_keys || []).length === 0 && (
                            <p className="text-xs text-soc-muted text-center py-2">None</p>
                        )}
                    </div>
                </div>
            </div>

            {/* Policy Rules */}
            <div className="glass-card p-5">
                <h3 className="text-sm font-semibold text-soc-text-dim uppercase tracking-wide mb-3 flex items-center gap-2">
                    <Shield className="w-4 h-4" /> Auto-Defense Policy Rules
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {(data?.policy_rules || []).map((pr, i) => (
                        <div key={i} className="p-3 rounded-lg bg-white/[0.03] border border-soc-border">
                            <p className="text-sm font-medium text-white">{pr.rule}</p>
                            <p className="text-xs text-soc-muted mt-1">
                                <span className="text-amber-400">IF</span> {pr.condition} <span className="text-emerald-400">→</span> {pr.action}
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Action Timeline */}
            <div className="glass-card p-5">
                <h3 className="text-sm font-semibold text-soc-text-dim uppercase tracking-wide mb-4 flex items-center gap-2">
                    <Clock className="w-4 h-4" /> Action Timeline
                </h3>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                    {(data?.recent_actions || []).length === 0 ? (
                        <p className="text-sm text-soc-muted text-center py-4">No actions recorded yet</p>
                    ) : (
                        (data?.recent_actions || []).map((a, i) => (
                            <div key={i} className="flex items-start gap-3 p-2 rounded bg-white/[0.02] text-xs">
                                <div className={`w-2 h-2 rounded-full mt-1 flex-shrink-0 ${a.action.includes('BLOCK') ? 'bg-red-400' :
                                        a.action.includes('THROTTLE') ? 'bg-amber-400' : 'bg-emerald-400'
                                    }`} />
                                <div className="flex-1 min-w-0">
                                    <p className="text-soc-text">
                                        <span className={`font-semibold ${getActionColor(a.action)}`}>{a.action}</span>
                                        {' — '}
                                        <span className="font-mono text-soc-muted">{a.api_key}</span>
                                    </p>
                                    <p className="text-soc-muted truncate">{a.reason}</p>
                                </div>
                                <span className="text-soc-muted flex-shrink-0">
                                    {a.timestamp ? new Date(a.timestamp).toLocaleTimeString() : ''}
                                </span>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

export default DefenseCenter;
