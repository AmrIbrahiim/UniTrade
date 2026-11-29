import React, { useState } from 'react';

export default function Register({ onNavigate }) {
  const [formData, setFormData] = useState({
    fullName: '',
    universityEmail: '',
    studentId: '',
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
        const response = await fetch('http://localhost:5000/api/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: formData.fullName,
            email: formData.universityEmail,
            studentId: formData.studentId,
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
        alert('تأكد إن سيرفر الباك إند شغال على بورت 5000');
      }
    }
  };
//------------------------------------------------------
  return (
    <div style={styles.container}>
      <h2 style={styles.title}>UniTrade - Student Registration</h2>
      <p style={styles.subtitle}>Create your campus marketplace account</p>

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
  );
}

const styles = {
  container: { maxWidth: '440px', margin: '40px auto', padding: '24px', border: '1px solid #ddd', borderRadius: '10px', fontFamily: 'sans-serif', backgroundColor: '#fff' },
  title: { margin: '0 0 6px', fontSize: '22px', color: '#1e293b' },
  subtitle: { margin: '0 0 20px', fontSize: '14px', color: '#64748b' },
  form: { display: 'flex', flexDirection: 'column', gap: '14px' },
  field: { display: 'flex', flexDirection: 'column', gap: '4px' },
  label: { fontSize: '13px', fontWeight: '600', color: '#334155' },
  input: { padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '14px' },
  error: { color: '#dc2626', fontSize: '12px' },
  button: { marginTop: '8px', padding: '12px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '15px', fontWeight: '600', cursor: 'pointer' },
  successBox: { padding: '10px 14px', backgroundColor: '#dcfce7', color: '#166534', borderRadius: '6px', marginBottom: '16px', fontSize: '14px' },
  footerText: { marginTop: '16px', textAlign: 'center', fontSize: '13px', color: '#475569' },
  linkBtn: { background: 'none', border: 'none', color: '#2563eb', fontWeight: '600', cursor: 'pointer', textDecoration: 'underline' },
};
