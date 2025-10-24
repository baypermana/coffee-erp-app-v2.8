import React, { useState } from 'react';
import { api } from '../services/supabaseService';

const CoffeeIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-brand-brown-700">
        <path d="M10 21h4a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2Z" /><path d="M12 2v4" /><path d="M18 6h3a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-3" /><path d="M2 12h2a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2H2v6Z" />
    </svg>
);

const LoginPage: React.FC = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        const { error } = await api.auth.signIn(email, password);
        
        if (error) {
            setError(error.message || 'An unknown error occurred.');
        }
        // On success, the onAuthStateChange listener in App.tsx will handle the redirect.
        
        setIsLoading(false);
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-brand-brown-100">
            <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-2xl shadow-2xl">
                <div className="text-center">
                    <div className="flex justify-center mb-4">
                        <CoffeeIcon />
                    </div>
                    <h1 className="text-3xl font-bold text-brand-brown-900">Welcome to Coffee ERP</h1>
                    <p className="mt-2 text-gray-600">Please sign in to continue</p>
                </div>
                <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
                    <div className="rounded-md shadow-sm -space-y-px">
                        <div>
                            <input
                                id="email"
                                name="email"
                                type="email" // Use email for Supabase auth
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                className="appearance-none rounded-none relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-brand-brown-500 focus:border-brand-brown-500 focus:z-10 sm:text-sm"
                                placeholder="Email (e.g., admin@example.com)"
                            />
                        </div>
                        <div>
                            <input
                                id="password"
                                name="password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                className="appearance-none rounded-none relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-brand-brown-500 focus:border-brand-brown-500 focus:z-10 sm:text-sm"
                                placeholder="Password"
                            />
                        </div>
                    </div>

                    {error && (
                        <p className="text-sm text-red-600 text-center">{error}</p>
                    )}

                    <div>
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-brand-brown-700 hover:bg-brand-brown-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-brown-500 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                        >
                            {isLoading ? 'Signing in...' : 'Sign in'}
                        </button>
                    </div>
                     <div className="text-center text-xs text-gray-500">
                        <p>Note: Users must now be created via the Supabase dashboard.</p>
                        <p>The username in the app is separate from the login email.</p>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default LoginPage;