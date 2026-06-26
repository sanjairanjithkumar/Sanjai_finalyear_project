import React, { useEffect, useState } from 'react';
import { fetchCostPrediction, CostPrediction } from '../services/api';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, Legend, Area, AreaChart
} from 'recharts';
import { DollarSign, TrendingUp, AlertTriangle, Activity } from 'lucide-react';

const CostAnalytics: React.FC = () => {
    const [data, setData] = useState<CostPrediction | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadData = async () => {
        try {
            setError(null);
            const res = await fetchCostPrediction();
            setData(res.data);
        } catch {
            setError('Failed to load cost data.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
        const interval = setInterval(loadData, 30000);
        return () => clearInterval(interval);
    }, []);

    const getTrendColor = (trend: string) => {
        switch (trend) {
            case 'spiking': return 'text-red-400';
            case 'rising': return 'text-amber-400';
            default: return 'text-emerald-400';
        }
    };

    const getTrendIcon = (trend: string) => {
        switch (trend) {
            case 'spiking': return '🔴';
            case 'rising': return '🟡';
            default: return '🟢';
        }
    };

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="grid grid-cols-3 gap-4">
                    {[...Array(3)].map((_, i) => <div key={i} className="skeleton h-28 rounded-xl" />)}
                </div>
                <div className="skeleton h-80 rounded-xl" />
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

    const chartData = data?.data_points.map(dp => ({
        time: dp.timestamp.split(' ')[1] || dp.timestamp,
        actual: dp.actual_cost,
        predicted: dp.predicted_cost || null,
    })) || [];

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold gradient-text">Cost Analytics</h1>
                <p className="text-sm text-soc-text-dim mt-1">API usage cost monitoring & prediction</p>
            </div>

            {/* Spike Alert */}
            {data?.spike_alert && (
                <div className="glass-card border-red-500/30 p-4 flex items-center gap-3">
                    <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 animate-pulse" />
                    <div>
                        <p className="text-sm font-medium text-red-400">Cost Spike Detected!</p>
                        <p className="text-xs text-soc-muted">Costs are rising rapidly. Predicted next hour: ${data.predicted_next_hour_cost.toFixed(2)}</p>
                    </div>
                </div>
            )}

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="glass-card card-hover p-5">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-medium text-soc-text-dim uppercase tracking-wide">Current Total Cost</p>
                            <p className="text-3xl font-bold text-white mt-1">${data?.current_total_cost.toFixed(2)}</p>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                            <DollarSign className="w-5 h-5 text-white" />
                        </div>
                    </div>
                </div>

                <div className="glass-card card-hover p-5">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-medium text-soc-text-dim uppercase tracking-wide">Predicted Next Hour</p>
                            <p className="text-3xl font-bold text-white mt-1">${data?.predicted_next_hour_cost.toFixed(2)}</p>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                            <TrendingUp className="w-5 h-5 text-white" />
                        </div>
                    </div>
                </div>

                <div className="glass-card card-hover p-5">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-medium text-soc-text-dim uppercase tracking-wide">Cost Trend</p>
                            <p className={`text-3xl font-bold mt-1 ${getTrendColor(data?.cost_trend || 'stable')}`}>
                                {getTrendIcon(data?.cost_trend || 'stable')} {data?.cost_trend?.toUpperCase() || 'STABLE'}
                            </p>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
                            <Activity className="w-5 h-5 text-white" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Chart */}
            <div className="glass-card p-5">
                <h3 className="text-sm font-semibold text-soc-text-dim uppercase tracking-wide mb-4">
                    Cost Over Time — Actual vs Predicted
                </h3>
                {chartData.length === 0 ? (
                    <div className="h-72 flex items-center justify-center text-soc-muted">
                        Not enough data for visualization. Simulate some traffic first.
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height={360}>
                        <AreaChart data={chartData}>
                            <defs>
                                <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                </linearGradient>
                                <linearGradient id="colorPredicted" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                            <XAxis dataKey="time" tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={{ stroke: '#1e293b' }} />
                            <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={{ stroke: '#1e293b' }} tickFormatter={(v) => `$${v}`} />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#111827',
                                    border: '1px solid #1e293b',
                                    borderRadius: '8px',
                                    color: '#e5e7eb',
                                    fontSize: '12px',
                                }}
                            />
                            <Legend />
                            <Area type="monotone" dataKey="actual" name="Actual Cost" stroke="#3b82f6" fill="url(#colorActual)" strokeWidth={2} />
                            <Area type="monotone" dataKey="predicted" name="Predicted Cost" stroke="#f59e0b" fill="url(#colorPredicted)" strokeWidth={2} strokeDasharray="5 5" />
                        </AreaChart>
                    </ResponsiveContainer>
                )}
            </div>
        </div>
    );
};

export default CostAnalytics;
