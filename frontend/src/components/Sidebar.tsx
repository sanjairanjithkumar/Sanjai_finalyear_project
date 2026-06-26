import React from 'react';
import { NavLink } from 'react-router-dom';
import {
    LayoutDashboard, Shield, DollarSign, Swords,
    ScrollText, Server, Activity
} from 'lucide-react';

const navItems = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/risks', icon: Shield, label: 'API Risks' },
    { to: '/cost', icon: DollarSign, label: 'Cost Analytics' },
    { to: '/defense', icon: Swords, label: 'Defense Center' },
    { to: '/logs', icon: ScrollText, label: 'Logs' },
    { to: '/system', icon: Server, label: 'System' },
];

const Sidebar: React.FC = () => {
    return (
        <aside className="fixed left-0 top-0 h-screen w-64 bg-[#0d1117] border-r border-soc-border flex flex-col z-50">
            {/* Logo */}
            <div className="p-5 border-b border-soc-border">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                        <Activity className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-sm font-bold text-white leading-tight">AI Security</h1>
                        <p className="text-[10px] text-soc-text-dim uppercase tracking-widest">SOC Platform</p>
                    </div>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
                {navItems.map(({ to, icon: Icon, label }) => (
                    <NavLink
                        key={to}
                        to={to}
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${isActive
                                ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                                : 'text-soc-text-dim hover:text-white hover:bg-white/5'
                            }`
                        }
                    >
                        <Icon className="w-4.5 h-4.5" />
                        <span>{label}</span>
                    </NavLink>
                ))}
            </nav>

            {/* Footer */}
            <div className="p-4 border-t border-soc-border">
                <div className="flex items-center gap-2">
                    <div className="pulse-dot bg-emerald-500" />
                    <span className="text-xs text-soc-text-dim">System Online</span>
                </div>
                <p className="text-[10px] text-soc-muted mt-1">v1.0.0 — Single Admin</p>
            </div>
        </aside>
    );
};

export default Sidebar;
