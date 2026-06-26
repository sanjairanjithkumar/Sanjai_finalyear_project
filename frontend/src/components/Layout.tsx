import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';

const Layout: React.FC = () => {
    return (
        <div className="flex min-h-screen bg-soc-bg">
            <Sidebar />
            <main className="flex-1 ml-64 p-6 overflow-y-auto min-h-screen">
                <Outlet />
            </main>
        </div>
    );
};

export default Layout;
