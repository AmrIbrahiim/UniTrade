import React, { useState } from 'react';
import { API_URL } from './api';

export default function Login({ onNavigate }) {
  const [isResetMode, setIsResetMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [studentId, setStudentId] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setMessage('');

    try {
      const res = await fetch(`${API_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();

      if (data.success) {
        localStorage.setItem('user', JSON.stringify(data.user));
        setIsError(false);
        setMessage('Signed in successfully!');
        if (onNavigate) onNavigate('marketplace');
      } else {
        setIsError(true);
        setMessage(data.message || 'Email or password is incorrect.');
      }
    } catch (err) {
      setIsError(true);
      setMessage('Unable to reach the server. Check that the backend is running on port 5000.');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setMessage('');

    try {
      const res = await fetch(`${API_URL}/api/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, studentId, newPassword })
      });
      const data = await res.json();

      if (data.success) {
        setIsError(false);
        setMessage(data.message);
        setPassword('');
        setNewPassword('');
        setStudentId('');
        setIsResetMode(false);
      } else {
        setIsError(true);
        setMessage(data.message);
      }
    } catch (err) {
      setIsError(true);
      setMessage('Unable to reach the server. Check that the backend is running on port 5000.');
    }
  };

  return (
    <div style={styles.container} className="auth-layout">
      <aside className="auth-story">
        <div className="auth-story-top">
          <span className="auth-story-kicker">A CAMPUS, SHARED</span>
          <h1>Good things<br />come around.</h1>
          <p>Pass on what you no longer need. Find something useful for the semester ahead.</p>
        </div>
        <div className="auth-story-bottom">
          <span className="auth-route-label"><span /> Library · Main Quad · Student Hub</span>
        </div>
      </aside>
      <div style={styles.card} className="auth-card">
        <h2 style={styles.title}>
          {isResetMode ? 'Recover your account' : 'Welcome back'}
        </h2>
        <p style={styles.subtitle}>
          {isResetMode
            ? 'Verify your University Email & Student ID to set a new password'
            : 'Sign in to buy or list campus items'}
        </p>

        {message && (
          <div style={isError ? styles.errorAlert : styles.successAlert}>
            {message}
          </div>
        )}

        {!isResetMode ? (
          <form onSubmit={handleLogin} style={styles.form}>
            <div style={styles.field}>
              <label style={styles.label}>University Email</label>
              <input
                type="email"
                placeholder="student@cu.edu.eg"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={styles.input}
              />
            </div>

            <div style={styles.field}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label style={styles.label}>Password</label>
                <span
                  onClick={() => {
                    setIsResetMode(true);
                    setMessage('');
                  }}
                  style={styles.forgotLink}
                >
                  Forgot Password?
                </span>
              </div>
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={styles.input}
              />
            </div>

            <button type="submit" style={styles.primaryBtn}>
              Login
            </button>

            <p style={styles.footerText}>
              Don't have an account?{' '}
              <span onClick={() => onNavigate && onNavigate('register')} style={styles.link}>
                Register now
              </span>
            </p>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} style={styles.form}>
            <div style={styles.field}>
              <label style={styles.label}>University Email</label>
              <input
                type="email"
                placeholder="Enter your registered email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={styles.input}
              />
            </div>

            <div style={styles.field}>
              <label style={styles.label}>Student ID (for verification)</label>
              <input
                type="text"
                placeholder="Enter your Student ID"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                required
                style={styles.input}
              />
            </div>

            <div style={styles.field}>
              <label style={styles.label}>New Password</label>
              <input
                type="password"
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                style={styles.input}
              />
            </div>

            <button type="submit" style={styles.primaryBtn}>
              Update Password
            </button>

            <p style={styles.footerText}>
              Remembered your password?{' '}
              <span
                onClick={() => {
                  setIsResetMode(false);
                  setMessage('');
                }}
                style={styles.link}
              >
                Back to Login
              </span>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: { maxWidth: '940px', margin: '48px auto', padding: '0 20px', fontFamily: 'system-ui, -apple-system, sans-serif' },
  card: { padding: '28px', backgroundColor: 'var(--surface)', borderRadius: '0 18px 18px 0', border: '1px solid var(--border)', boxShadow: 'var(--shadow)' },
  title: { margin: '0 0 6px', fontSize: '22px', color: 'var(--text-primary)', fontWeight: '800' },
  subtitle: { margin: '0 0 20px', fontSize: '13px', color: 'var(--text-secondary)' },
  form: { display: 'flex', flexDirection: 'column', gap: '14px' },
  field: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)' },
  input: { padding: '11px 13px', borderRadius: '8px', border: '1px solid var(--border-strong)', fontSize: '14px', color: 'var(--text-primary)', backgroundColor: 'var(--surface-soft)', outline: 'none' },
  forgotLink: { fontSize: '12px', color: 'var(--brand)', fontWeight: '600', cursor: 'pointer', textDecoration: 'underline' },
  primaryBtn: { marginTop: '4px', padding: '12px', backgroundColor: '#1d4ed8', color: '#ffffff', border: 'none', borderRadius: '8px', fontSize: '15px', fontWeight: '700', cursor: 'pointer' },
  footerText: { textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)', marginTop: '8px' },
  link: { color: 'var(--brand)', fontWeight: '700', cursor: 'pointer', textDecoration: 'underline' },
  errorAlert: { padding: '10px 12px', backgroundColor: 'var(--red-soft)', color: 'var(--red-text)', borderRadius: '8px', fontSize: '13px', marginBottom: '14px', fontWeight: '600' },
  successAlert: { padding: '10px 12px', backgroundColor: 'var(--green-soft)', color: 'var(--green-text)', borderRadius: '8px', fontSize: '13px', marginBottom: '14px', fontWeight: '600' }
};