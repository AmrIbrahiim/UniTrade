import React, { useState } from 'react';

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
      const res = await fetch('http://localhost:5000/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();

      if (data.success) {
        localStorage.setItem('user', JSON.stringify(data.user));
        setIsError(false);
        setMessage('تم تسجيل الدخول بنجاح!');
        if (onNavigate) onNavigate('marketplace');
      } else {
        setIsError(true);
        setMessage(data.message || 'بيانات الدخول غير صحيحة');
      }
    } catch (err) {
      setIsError(true);
      setMessage('تأكد إن سيرفر الباك إند شغال على بورت 5000');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setMessage('');

    try {
      const res = await fetch('http://localhost:5000/api/reset-password', {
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
      setMessage('تأكد إن سيرفر الباك إند شغال على بورت 5000');
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h2 style={styles.title}>
          {isResetMode ? 'UniTrade - Reset Password' : 'UniTrade - Student Login'}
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
  container: { maxWidth: '420px', margin: '40px auto', padding: '0 16px', fontFamily: 'system-ui, -apple-system, sans-serif' },
  card: { padding: '28px', backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(15, 23, 42, 0.06)' },
  title: { margin: '0 0 6px', fontSize: '22px', color: '#0f172a', fontWeight: '800' },
  subtitle: { margin: '0 0 20px', fontSize: '13px', color: '#64748b' },
  form: { display: 'flex', flexDirection: 'column', gap: '14px' },
  field: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '13px', fontWeight: '700', color: '#334155' },
  input: { padding: '11px 13px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', backgroundColor: '#f8fafc', outline: 'none' },
  forgotLink: { fontSize: '12px', color: '#2563eb', fontWeight: '600', cursor: 'pointer', textDecoration: 'underline' },
  primaryBtn: { marginTop: '4px', padding: '12px', backgroundColor: '#1d4ed8', color: '#ffffff', border: 'none', borderRadius: '8px', fontSize: '15px', fontWeight: '700', cursor: 'pointer' },
  footerText: { textAlign: 'center', fontSize: '13px', color: '#475569', marginTop: '8px' },
  link: { color: '#2563eb', fontWeight: '700', cursor: 'pointer', textDecoration: 'underline' },
  errorAlert: { padding: '10px 12px', backgroundColor: '#fee2e2', color: '#b91c1c', borderRadius: '8px', fontSize: '13px', marginBottom: '14px', fontWeight: '600' },
  successAlert: { padding: '10px 12px', backgroundColor: '#dcfce7', color: '#15803d', borderRadius: '8px', fontSize: '13px', marginBottom: '14px', fontWeight: '600' }
};