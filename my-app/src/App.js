import React, { useState } from 'react';
import Register from './Register';
import Login from './Login';
import Profile from './Profile';
import Marketplace from './Marketplace';

export default function App() {
  const [page, setPage] = useState('marketplace');
  const savedUser = JSON.parse(localStorage.getItem('user'));

  const handleLogout = () => {
    localStorage.removeItem('user');
    setPage('login');
  };

  return (
    <div>
      <nav style={{ display: 'flex', justifyContent: 'center', gap: '12px', padding: '16px', backgroundColor: '#1e293b' }}>
        <button onClick={() => setPage('marketplace')} style={navBtn}>Marketplace</button>
        {!savedUser ? (
          <>
            <button onClick={() => setPage('register')} style={navBtn}>Register</button>
            <button onClick={() => setPage('login')} style={navBtn}>Login</button>
          </>
        ) : (
          <>
            <button onClick={() => setPage('profile')} style={navBtn}>Profile</button>
            <button onClick={handleLogout} style={{ ...navBtn, backgroundColor: '#dc2626' }}>Logout</button>
          </>
        )}
      </nav>

      {page === 'marketplace' && <Marketplace onNavigate={setPage} />}
      {page === 'register' && <Register onNavigate={setPage} />}
      {page === 'login' && <Login onNavigate={setPage} onLoginSuccess={() => setPage('marketplace')} />}
      {page === 'profile' && <Profile />}
    </div>
  );
}

const navBtn = {
  padding: '8px 16px',
  backgroundColor: '#2563eb',
  color: '#fff',
  border: 'none',
  borderRadius: '6px',
  cursor: 'pointer',
  fontWeight: '600'
};