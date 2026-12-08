import React, { useState } from 'react';
import { API_URL } from './api';

export default function Register({ onNavigate }) {
  const [formData, setFormData] = useState({
    fullName: '',
    universityEmail: '',
    studentId: '',
    whatsappNumber: '',
    role: 'buyer',
    password: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const validate = () => {
    const newErrors = {};
    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required.';
    }
    if (!formData.universityEmail.trim()) {
      newErrors.universityEmail = 'University email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.edu(\.eg)?$/i.test(formData.universityEmail)) {
      newErrors.universityEmail = 'Please use a valid university email (.edu or .edu.eg).';
    }
    if (!formData.studentId.trim()) {
      newErrors.studentId = 'Student ID is required.';
    } else if (!/^\d{5,12}$/.test(formData.studentId)) {
      newErrors.studentId = 'Student ID must be between 5 and 12 digits.';
    }
    const whatsappNumber = formData.whatsappNumber.trim().replace(/[\s()-]/g, '');
    if (whatsappNumber && !(/^01[0125]\d{8}$/.test(whatsappNumber) || /^\+?[1-9]\d{7,14}$/.test(whatsappNumber))) {
      newErrors.whatsappNumber = 'Enter a valid number with country code, such as +201012345678.';
    }
    if (!formData.password) {
      newErrors.password = 'Password is required.';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters.';
    }
    if (formData.confirmPassword !== formData.password) {
      newErrors.confirmPassword = 'Passwords do not match.';
    }
    return newErrors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };
//------------------------------------------------------
  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length === 0) {
      try {
        const response = await fetch(`${API_URL}/api/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: formData.fullName,
            email: formData.universityEmail,
            studentId: formData.studentId,
            whatsappNumber: formData.whatsappNumber,
            role: formData.role,
            password: formData.password
          })
        });

        const data = await response.json();

        if (data.success) {
          setSubmitted(true);
        } else {
          alert(data.message);
        }
      } catch (error) {
        alert('Unable to reach the server. Check that the backend is running on port 5000.');
      }
    }
  };
//------------------------------------------------------
  return (
    <div style={styles.container} className="auth-layout">
      <aside className="auth-story">
        <div className="auth-story-top">
          <span className="auth-story-kicker">PASS IT FORWARD</span>
          <h1>Your campus<br />has what you need.</h1>
          <p>Join the student exchange. Share useful things, find your next-semester essentials, and meet up on familiar ground.</p>
        </div>
        <div className="auth-story-bottom">
          <span className="auth-route-label"><span /> Library · Main Quad · Student Hub</span>
        </div>
      </aside>
      <div className="auth-card">
        <h2 style={styles.title}>Create your account</h2>
        <p style={styles.subtitle}>Join the campus exchange</p>

        {submitted && (
          <div style={styles.successBox}>
            Account created successfully for <strong>{formData.fullName}</strong>!
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate style={styles.form}>
        <div style={styles.field}>
          <label style={styles.label}>Full Name</label>
          <input
            type="text"
            name="fullName"
            value={formData.fullName}
            onChange={handleChange}
            placeholder="Enter your full name"
            style={styles.input}
          />
          {errors.fullName && <span style={styles.error}>{errors.fullName}</span>}
        </div>

        <div style={styles.field}>
          <label style={styles.label}>University Email</label>
          <input
            type="email"
            name="universityEmail"
            value={formData.universityEmail}
            onChange={handleChange}
            placeholder="Enter your university email"
            style={styles.input}
          />
          {errors.universityEmail && <span style={styles.error}>{errors.universityEmail}</span>}
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Student ID</label>
          <input
            type="text"
            name="studentId"
            value={formData.studentId}
            onChange={handleChange}
            placeholder="Enter your university ID"
            style={styles.input}
          />
          {errors.studentId && <span style={styles.error}>{errors.studentId}</span>}
        </div>

        <div style={styles.field}>
          <label style={styles.label}>WhatsApp Number (Optional)</label>
          <input
            type="tel"
            name="whatsappNumber"
            value={formData.whatsappNumber}
            onChange={handleChange}
            placeholder="+201012345678"
            style={styles.input}
          />
          {errors.whatsappNumber && <span style={styles.error}>{errors.whatsappNumber}</span>}
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Primary Role</label>
          <select name="role" value={formData.role} onChange={handleChange} style={styles.input}>
            <option value="buyer">Student Buyer</option>
            <option value="seller">Student Seller</option>
            <option value="both">Both (Buyer & Seller)</option>
          </select>
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Password</label>
          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Enter your password"
            style={styles.input}
          />
          {errors.password && <span style={styles.error}>{errors.password}</span>}
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Confirm Password</label>
          <input
            type="password"
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
            placeholder="Re-enter password"
            style={styles.input}
          />
          {errors.confirmPassword && <span style={styles.error}>{errors.confirmPassword}</span>}
        </div>

        <button type="submit" style={styles.button}>Register</button>
        </form>

        {onNavigate && (
          <p style={styles.footerText}>
            Already have an account?{' '}
            <button type="button" onClick={() => onNavigate('login')} style={styles.linkBtn}>
              Login here
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: { maxWidth: '940px', margin: '48px auto', padding: '0 20px', fontFamily: 'sans-serif' },
  title: { margin: '0 0 6px', fontSize: '22px', color: 'var(--text-primary)' },
  subtitle: { margin: '0 0 20px', fontSize: '14px', color: 'var(--text-secondary)' },
  form: { display: 'flex', flexDirection: 'column', gap: '14px' },
  field: { display: 'flex', flexDirection: 'column', gap: '4px' },
  label: { fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)' },
  input: { padding: '10px', borderRadius: '6px', border: '1px solid var(--border-strong)', fontSize: '14px', backgroundColor: 'var(--surface-soft)', color: 'var(--text-primary)' },
  error: { color: '#dc2626', fontSize: '12px' },
  button: { marginTop: '8px', padding: '12px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '15px', fontWeight: '600', cursor: 'pointer' },
  successBox: { padding: '10px 14px', backgroundColor: 'var(--green-soft)', color: 'var(--green-text)', borderRadius: '6px', marginBottom: '16px', fontSize: '14px' },
  footerText: { marginTop: '16px', textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)' },
  linkBtn: { background: 'none', border: 'none', color: 'var(--brand)', fontWeight: '600', cursor: 'pointer', textDecoration: 'underline' },
};
