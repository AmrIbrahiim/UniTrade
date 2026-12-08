import React, { useEffect, useState } from 'react';
import Register from './Register';
import Login from './Login';
import Profile from './Profile';
import Marketplace from './Marketplace';
import Orders from './Orders';

export default function App() {
  const [page, setPage] = useState('marketplace');
  const [theme, setTheme] = useState(() => localStorage.getItem('unitrade-theme') || 'light');
  const savedUser = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    localStorage.setItem('unitrade-theme', theme);
  }, [theme]);

  const handleLogout = () => {
    localStorage.removeItem('user');
    setPage('login');
  };

  const navButtonClass = (buttonPage) => `nav-link${page === buttonPage ? ' nav-link-active' : ''}`;

  return (
    <div className="app-shell" data-theme={theme}>
      <nav className="topbar" aria-label="Main navigation">
        <button type="button" className="brand" onClick={() => setPage('marketplace')}>
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M5 8h13l-3-3M18 8l-3 3M19 16H6l3 3M6 16l3-3" />
            </svg>
          </span>
          <span className="brand-copy">
            <strong>UniTrade</strong>
            <small>Campus exchange</small>
          </span>
        </button>

        <div className="nav-actions">
          <button type="button" onClick={() => setPage('marketplace')} className={navButtonClass('marketplace')}>
            Marketplace
          </button>
          {!savedUser ? (
            <>
              <button type="button" onClick={() => setPage('register')} className={navButtonClass('register')}>
                Register
              </button>
              <button type="button" onClick={() => setPage('login')} className={navButtonClass('login')}>
                Login
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => setPage('orders')} className={navButtonClass('orders')}>
                Orders
              </button>
              <button type="button" onClick={() => setPage('profile')} className={navButtonClass('profile')}>
                Profile
              </button>
              <button type="button" onClick={handleLogout} className="nav-link nav-logout">
                Logout
              </button>
            </>
          )}
          <button
            type="button"
            className="theme-toggle"
            onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </nav>

      <main className="app-content">
        {page === 'marketplace' && <Marketplace onNavigate={setPage} />}
        {page === 'register' && <Register onNavigate={setPage} />}
        {page === 'login' && <Login onNavigate={setPage} onLoginSuccess={() => setPage('marketplace')} />}
        {page === 'profile' && <Profile />}
        {page === 'orders' && <Orders onNavigate={setPage} />}
      </main>
    </div>
  );
}
