import React, { useState, useEffect } from 'react';
import { View, User } from './types';
import { useMockData } from './hooks/useMockData';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import PurchaseOrders from './components/PurchaseOrders';
import GradingForm from './components/GradingForm';
import Warehouse from './components/Warehouse';
import Suppliers from './components/Suppliers';
import RoastingForm from './components/RoastingForm';
import ExternalRoasting from './components/ExternalRoasting';
import CuppingForm from './components/CuppingForm';
import BlendingForm from './components/BlendingForm';
import Sales from './components/Sales';
import HPPCalculator from './components/HPPCalculator';
import FinancialManagement from './components/FinancialManagement';
import UserManagement from './components/UserManagement';
import LoginPage from './components/LoginPage';
import Settings from './components/Settings';
import { api, isSupabaseConfigured } from './services/supabaseService';
import type { Session } from '@supabase/supabase-js';

const App: React.FC = () => {
    if (!isSupabaseConfigured) {
        return (
            <div className="flex items-center justify-center h-screen bg-brand-brown-50">
                <div className="max-w-2xl p-8 bg-red-50 border-2 border-red-200 rounded-lg shadow-lg">
                    <h2 className="text-2xl font-bold text-red-800">Configuration Required</h2>
                    <p className="mt-4 text-red-700">
                        Welcome to Coffee ERP Pro! To get started, you need to connect the application to your Supabase database.
                    </p>
                    <div className="mt-4 p-4 bg-gray-100 rounded-md text-sm text-gray-800">
                        <p className="font-semibold">Action Required:</p>
                        <ol className="list-decimal list-inside mt-2 space-y-1">
                            <li>Open the file <code className="bg-gray-200 p-1 rounded">services/supabaseService.ts</code> in your project.</li>
                            <li>At the top of the file, replace the placeholder values for <code className="bg-gray-200 p-1 rounded">SUPABASE_URL</code> and <code className="bg-gray-200 p-1 rounded">SUPABASE_ANON_KEY</code> with your actual credentials from your Supabase project settings.</li>
                            <li>Save the file and reload this page.</li>
                        </ol>
                    </div>
                </div>
            </div>
        );
    }
    
    const [currentView, setCurrentView] = useState<View>('Dashboard');
    const [isSidebarOpen, setSidebarOpen] = useState(false);
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [authLoading, setAuthLoading] = useState(true);
    const mockData = useMockData();
    const { isLoading: isDataLoading, error } = mockData;

    useEffect(() => {
        const checkSession = async (session: Session | null) => {
            if (session?.user) {
                const profile = await api.auth.getUserProfile(session.user.id);
                setCurrentUser(profile);
            } else {
                setCurrentUser(null);
            }
            setAuthLoading(false);
        };
        
        api.auth.getSession().then(session => checkSession(session));

        const subscription = api.auth.onAuthStateChange((session) => {
            checkSession(session);
        });

        // Cleanup subscription on unmount
        return () => {
            subscription?.unsubscribe();
        };
    }, []);

    const handleLogout = async () => {
        await api.auth.signOut();
        setCurrentUser(null);
    };

    if (authLoading) {
        // Show a simple auth loading screen
        return (
             <div className="flex items-center justify-center h-screen bg-brand-brown-50">
                <div className="w-16 h-16 border-4 border-brand-brown-200 border-t-brand-brown-700 rounded-full animate-spin"></div>
            </div>
        )
    }

    if (!currentUser) {
        return <LoginPage />;
    }

    const renderView = () => {
        switch (currentView) {
            case 'Dashboard':
                return <Dashboard data={mockData} />;
            case 'Purchase Orders':
                return <PurchaseOrders data={mockData} />;
            case 'Grading Form':
                return <GradingForm data={mockData} />;
            case 'Warehouse':
                return <Warehouse data={mockData} />;
            case 'Suppliers':
                return <Suppliers data={mockData} />;
            case 'Roasting Form':
                return <RoastingForm data={mockData} />;
            case 'External Roasting':
                return <ExternalRoasting data={mockData} />;
            case 'Cupping Form':
                return <CuppingForm data={mockData} />;
            case 'Blending Form':
                return <BlendingForm data={mockData} />;
            case 'Sales':
                return <Sales data={mockData} />;
            case 'Kalkulator HPP':
                return <HPPCalculator data={mockData} />;
            case 'Financial Management':
                return <FinancialManagement data={mockData} currentUser={currentUser} />;
            case 'User Management':
                return <UserManagement data={mockData} currentUser={currentUser} />;
            case 'Settings':
                return <Settings />;
            default:
                return (
                    <div className="p-8 bg-white rounded-lg shadow-md">
                        <h1 className="text-2xl font-bold text-brand-brown-800">{currentView}</h1>
                        <p className="mt-4 text-gray-600">This feature is under construction.</p>
                        <img src="https://picsum.photos/800/400?grayscale" alt="Under Construction" className="mt-4 rounded-lg"/>
                    </div>
                );
        }
    };
    
    const MenuIcon = () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
        </svg>
    );
    
    const LogoutIcon = () => (
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
    );

    const LoadingSpinner = () => (
        <div className="flex items-center justify-center h-full">
            <div className="w-16 h-16 border-4 border-brand-brown-200 border-t-brand-brown-700 rounded-full animate-spin"></div>
        </div>
    );

    const ErrorDisplay = ({ message }: { message: string }) => (
        <div className="flex items-center justify-center h-full">
            <div className="max-w-2xl p-8 bg-red-50 border-2 border-red-200 rounded-lg shadow-lg">
                <h2 className="text-2xl font-bold text-red-800">Data Loading Error</h2>
                <p className="mt-4 text-red-700 whitespace-pre-wrap">{message}</p>
                <button
                    onClick={() => window.location.reload()}
                    className="mt-6 px-5 py-2 bg-red-600 text-white font-semibold rounded-lg shadow-md hover:bg-red-700 transition-colors"
                >
                    Retry
                </button>
            </div>
        </div>
    );

    return (
        <div className="flex h-screen bg-brand-brown-50 font-sans">
            <Sidebar currentView={currentView} setCurrentView={setCurrentView} isOpen={isSidebarOpen} setOpen={setSidebarOpen} currentUser={currentUser} />
            <main className="flex-1 flex flex-col overflow-hidden">
                <header className="flex items-center justify-between p-4 bg-white border-b border-brand-brown-200 lg:justify-end">
                     <button
                        onClick={() => setSidebarOpen(true)}
                        className="p-2 text-brand-brown-800 rounded-md lg:hidden"
                        aria-label="Open sidebar"
                    >
                       <MenuIcon/>
                    </button>
                    <h1 className="text-xl font-bold text-brand-brown-900 lg:hidden">{currentView}</h1>
                    <div className="flex items-center space-x-4">
                        <span className="text-brand-brown-700 font-medium hidden sm:block">Welcome, {currentUser.username}</span>
                        <img className="w-10 h-10 rounded-full" src={`https://i.pravatar.cc/150?u=${currentUser.id}`} alt={currentUser.username}/>
                        <button onClick={handleLogout} className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 bg-red-100 rounded-lg hover:bg-red-200 font-semibold transition-colors">
                            <LogoutIcon />
                            <span className="hidden md:inline">Logout</span>
                        </button>
                    </div>
                </header>
                <div className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto">
                    {isDataLoading ? <LoadingSpinner /> : error ? <ErrorDisplay message={error} /> : renderView()}
                </div>
            </main>
        </div>
    );
};

export default App;
