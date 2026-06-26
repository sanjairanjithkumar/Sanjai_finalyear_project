export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                'soc': {
                    bg: '#0a0e1a',
                    card: '#111827',
                    border: '#1e293b',
                    accent: '#3b82f6',
                    'accent-hover': '#2563eb',
                    success: '#10b981',
                    warning: '#f59e0b',
                    danger: '#ef4444',
                    muted: '#6b7280',
                    text: '#e5e7eb',
                    'text-dim': '#9ca3af',
                }
            },
            animation: {
                'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                'glow': 'glow 2s ease-in-out infinite alternate',
            },
            keyframes: {
                glow: {
                    '0%': { boxShadow: '0 0 5px rgba(59, 130, 246, 0.3)' },
                    '100%': { boxShadow: '0 0 20px rgba(59, 130, 246, 0.6)' },
                }
            }
        },
    },
    plugins: [],
}
