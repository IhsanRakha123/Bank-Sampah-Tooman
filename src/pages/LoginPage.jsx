import { useState } from 'react';
import { supabase } from '../lib/supabase';
import logo from '../assets/logo-tooman.png';

export default function LoginPage({ onLoginSuccess }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleLogin = async (e) => {
        e.preventDefault();

        setLoading(true);
        setError('');

        const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
        });

        if (error) {
        setError(error.message);
        setLoading(false);
        return;
        }

        onLoginSuccess(data.session);
        setLoading(false);
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">
            <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto flex items-center justify-center rounded-2xl bg-emerald-100 mb-4">
            <img
                src={logo}
                alt="Logo Tooman"
                className="w-12 h-12 object-contain"
                />
            </div>

            <h1 className="text-2xl font-bold text-gray-800">
                Tooman
            </h1>

            <p className="text-gray-500 mt-2">
                Silakan login untuk mengakses dashboard admin
            </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                Email
                </label>

                <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Masukkan email admin"
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                Password
                </label>

                <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
            </div>

            {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3">
                {error === 'Invalid login credentials'
                    ? 'Email atau password salah.'
                    : error}
                </div>
            )}

            <button
                type="submit"
                disabled={loading}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-semibold py-3 rounded-lg transition-colors"
            >
                {loading ? 'Sedang login...' : 'Login'}
            </button>
            </form>

            <p className="text-center text-xs text-gray-400 mt-6">
            Sistem Informasi Manajemen Bank Sampah
            </p>
        </div>
        </div>
    );
}