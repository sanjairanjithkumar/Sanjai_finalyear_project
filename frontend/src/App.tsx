import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import ApiRisks from './pages/ApiRisks';
import CostAnalytics from './pages/CostAnalytics';
import DefenseCenter from './pages/DefenseCenter';
import Logs from './pages/Logs';
import SystemDashboard from './pages/SystemDashboard';

const App: React.FC = () => {
    return (
        <BrowserRouter>
            <Routes>
                <Route element={<Layout />}>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/risks" element={<ApiRisks />} />
                    <Route path="/cost" element={<CostAnalytics />} />
                    <Route path="/defense" element={<DefenseCenter />} />
                    <Route path="/logs" element={<Logs />} />
                    <Route path="/system" element={<SystemDashboard />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
};

export default App;
