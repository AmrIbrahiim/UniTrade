import React, { useState } from 'react';

export default function Profile() {
  const [isEditing, setIsEditing] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');
  const [errors, setErrors] = useState({});

  const savedUser = JSON.parse(localStorage.getItem('user')) || {};

  const [profile, setProfile] = useState({
    fullName: savedUser.fullName || '',
    universityEmail: savedUser.email || '',
    studentId: savedUser.studentId || '',
    faculty: 'Faculty of Science - CS & Math',
    phone: '',
    campusLocation: 'Giza Campus',
    bio: '',
  });

  const [draft, setDraft] = useState(profile);

  const validate = () => {
    const newErrors = {};
    if (!draft.fullName.trim()) {
      newErrors.fullName = 'Full name cannot be empty.';
    }
    if (!/^01[0125]\d{8}$/.test(draft.phone)) {
      newErrors.phone = 'Enter a valid 11-digit Egyptian phone number.';
    }
    if (!draft.faculty.trim()) {
      newErrors.faculty = 'Faculty/Department is required.';
    }
    return newErrors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setDraft((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length === 0) {
      setProfile(draft);
      setIsEditing(false);
      setSavedMessage('Profile updated successfully!');
      setTimeout(() => setSavedMessage(''), 3000);
    }
  };

  const handleCancel = () => {
    setDraft(profile);
    setErrors({});
    setIsEditing(false);
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>Student Profile</h2>
          <p style={styles.subtitle}>Manage your UniTrade campus identity</p>
        </div>
        {!isEditing && (
          <button type="button" onClick={() => setIsEditing(true)} style={styles.editBtn}>
            Edit Profile
          </button>
        )}
      </div>

      {savedMessage && <div style={styles.successBox}>{savedMessage}</div>}

      <div style={styles.statsRow}>
        <div style={styles.statCard}>
          <strong>4</strong>
          <span>Active Listings</span>
        </div>
        <div style={styles.statCard}>
          <strong>9</strong>
          <span>Completed Exchanges</span>
        </div>
        <div style={styles.statCard}>
          <strong>4.9 / 5</strong>
          <span>Seller Rating</span>
        </div>
      </div>

      <form onSubmit={handleSave} style={styles.form}>
        <div style={styles.field}>
          <label style={styles.label}>Full Name</label>
          <input
            type="text"
            name="fullName"
            value={isEditing ? draft.fullName : profile.fullName}
            onChange={handleChange}
            disabled={!isEditing}
            style={{ ...styles.input, backgroundColor: isEditing ? '#fff' : '#f8fafc' }}
          />
          {errors.fullName && <span style={styles.error}>{errors.fullName}</span>}
        </div>

        <div style={styles.field}>
          <label style={styles.label}>University Email (Read-only)</label>
          <input
            type="email"
            value={profile.universityEmail}
            disabled
            style={{ ...styles.input, backgroundColor: '#f1f5f9', color: '#64748b' }}
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Student ID (Read-only)</label>
          <input
            type="text"
            value={profile.studentId}
            disabled
            style={{ ...styles.input, backgroundColor: '#f1f5f9', color: '#64748b' }}
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Faculty & Department</label>
          <input
            type="text"
            name="faculty"
            value={isEditing ? draft.faculty : profile.faculty}
            onChange={handleChange}
            disabled={!isEditing}
            style={{ ...styles.input, backgroundColor: isEditing ? '#fff' : '#f8fafc' }}
          />
          {errors.faculty && <span style={styles.error}>{errors.faculty}</span>}
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Phone Number (for buyer/seller contact)</label>
          <input
            type="text"
            name="phone"
            value={isEditing ? draft.phone : profile.phone}
            onChange={handleChange}
            disabled={!isEditing}
            style={{ ...styles.input, backgroundColor: isEditing ? '#fff' : '#f8fafc' }}
          />
          {errors.phone && <span style={styles.error}>{errors.phone}</span>}
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Preferred Campus Pickup Spot</label>
          <input
            type="text"
            name="campusLocation"
            value={isEditing ? draft.campusLocation : profile.campusLocation}
            onChange={handleChange}
            disabled={!isEditing}
            style={{ ...styles.input, backgroundColor: isEditing ? '#fff' : '#f8fafc' }}
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Bio</label>
          <textarea
            name="bio"
            rows="3"
            value={isEditing ? draft.bio : profile.bio}
            onChange={handleChange}
            disabled={!isEditing}
            style={{ ...styles.input, backgroundColor: isEditing ? '#fff' : '#f8fafc' }}
          />
        </div>

        {isEditing && (
          <div style={styles.actionRow}>
            <button type="submit" style={styles.saveBtn}>Save Changes</button>
            <button type="button" onClick={handleCancel} style={styles.cancelBtn}>Cancel</button>
          </div>
        )}
      </form>
    </div>
  );
}

const styles = {
  container: { maxWidth: '560px', margin: '40px auto', padding: '24px', border: '1px solid #ddd', borderRadius: '10px', fontFamily: 'sans-serif', backgroundColor: '#fff' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' },
  title: { margin: '0 0 4px', fontSize: '22px', color: '#1e293b' },
  subtitle: { margin: 0, fontSize: '14px', color: '#64748b' },
  editBtn: { padding: '8px 16px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' },
  statsRow: { display: 'flex', gap: '12px', marginBottom: '20px' },
  statCard: { flex: 1, padding: '12px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: '13px', color: '#475569' },
  form: { display: 'flex', flexDirection: 'column', gap: '14px' },
  field: { display: 'flex', flexDirection: 'column', gap: '4px' },
  label: { fontSize: '13px', fontWeight: '600', color: '#334155' },
  input: { padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '14px' },
  error: { color: '#dc2626', fontSize: '12px' },
  actionRow: { display: 'flex', gap: '10px', marginTop: '8px' },
  saveBtn: { flex: 1, padding: '11px', backgroundColor: '#16a34a', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: '600', cursor: 'pointer' },
  cancelBtn: { flex: 1, padding: '11px', backgroundColor: '#e2e8f0', color: '#334155', border: 'none', borderRadius: '6px', fontWeight: '600', cursor: 'pointer' },
  successBox: { padding: '10px 14px', backgroundColor: '#dcfce7', color: '#166534', borderRadius: '6px', marginBottom: '16px', fontSize: '14px' },
};
