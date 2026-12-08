import React, { useEffect, useState } from 'react';
import { API_URL } from './api';

export default function Profile() {
  const [isEditing, setIsEditing] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const [errors, setErrors] = useState({});
  const [items, setItems] = useState([]);
  const [statsError, setStatsError] = useState('');

  const savedUser = JSON.parse(localStorage.getItem('user')) || {};
  const userEmail = savedUser.email;

  useEffect(() => {
    const fetchItems = async () => {
      try {
        const response = await fetch(`${API_URL}/api/items`);
        if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
        const data = await response.json();
        if (!data.success) throw new Error(data.message || 'Unable to load marketplace statistics');
        setItems(data.items);
        setStatsError('');
      } catch (error) {
        console.error('Unable to load profile statistics:', error);
        setStatsError('Marketplace statistics are unavailable right now.');
      }
    };

    fetchItems();
  }, []);

  const myListings = items.filter((item) => item.sellerEmail === userEmail);
  const activeListings = myListings.filter((item) => Number(item.quantity ?? 1) > 0).length;
  const completedExchanges = items.reduce((total, item) => {
    const completedRequests = (item.requests || []).filter((request) =>
      request.status === 'completed' && (item.sellerEmail === userEmail || request.buyerEmail === userEmail)
    );
    return total + completedRequests.length;
  }, 0);
  const sellerReviews = myListings.flatMap((item) => item.reviews || []);
  const sellerRating = sellerReviews.length
    ? (sellerReviews.reduce((total, review) => total + Number(review.rating || 0), 0) / sellerReviews.length).toFixed(1)
    : '—';

  const [profile, setProfile] = useState({
    fullName: savedUser.fullName || '',
    universityEmail: savedUser.email || '',
    studentId: savedUser.studentId || '',
    faculty: 'Faculty of Science - CS & Math',
    phone: savedUser.whatsappNumber || '',
    campusLocation: 'Giza Campus',
    bio: '',
  });

  const [draft, setDraft] = useState(profile);

  const validate = () => {
    const newErrors = {};
    if (!draft.fullName.trim()) {
      newErrors.fullName = 'Full name cannot be empty.';
    }
    const phone = draft.phone.trim().replace(/[\s()-]/g, '');
    if (phone && !(/^01[0125]\d{8}$/.test(phone) || /^\+?[1-9]\d{7,14}$/.test(phone))) {
      newErrors.phone = 'Enter a valid number with country code, such as +201012345678.';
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

  const handleSave = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    setSaveError('');
    if (Object.keys(validationErrors).length > 0) return;

    try {
      const response = await fetch(`${API_URL}/api/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${savedUser.token || ''}`
        },
        body: JSON.stringify({ whatsappNumber: draft.phone })
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to save your WhatsApp number.');
      }

      const updatedProfile = { ...draft, phone: data.user.whatsappNumber };
      setProfile(updatedProfile);
      setDraft(updatedProfile);
      localStorage.setItem('user', JSON.stringify({
        ...savedUser,
        whatsappNumber: data.user.whatsappNumber
      }));
      setIsEditing(false);
      setSavedMessage('Profile updated successfully!');
      setTimeout(() => setSavedMessage(''), 3000);
    } catch (error) {
      console.error('Unable to save profile:', error);
      setSaveError(error.message || 'Unable to save your WhatsApp number.');
    }
  };

  const handleCancel = () => {
    setDraft(profile);
    setErrors({});
    setSaveError('');
    setIsEditing(false);
  };

  return (
    <div style={styles.container} className="profile-container">
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>Your exchange ledger</h2>
          <p style={styles.subtitle}>A record of what you list, pass on, and review around campus.</p>
        </div>
        {!isEditing && (
          <button type="button" onClick={() => setIsEditing(true)} style={styles.editBtn}>
            Edit Profile
          </button>
        )}
      </div>

      {savedMessage && <div style={styles.successBox}>{savedMessage}</div>}
      {saveError && <div role="alert" style={styles.errorBox}>{saveError}</div>}
      {statsError && <div role="alert" style={styles.errorBox}>{statsError}</div>}

      <div style={styles.statsRow}>
        <div style={styles.statCard}>
          <strong>{activeListings}</strong>
          <span>Active Listings</span>
        </div>
        <div style={styles.statCard}>
          <strong>{completedExchanges}</strong>
          <span>Completed Exchanges</span>
        </div>
        <div style={styles.statCard}>
          <strong>{sellerRating === '—' ? '— / 5' : `${sellerRating} / 5`}</strong>
          <span>Seller Rating</span>
          <small>{sellerReviews.length} {sellerReviews.length === 1 ? 'review' : 'reviews'}</small>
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
            style={{ ...styles.input, backgroundColor: isEditing ? 'var(--surface)' : 'var(--surface-soft)' }}
          />
          {errors.fullName && <span style={styles.error}>{errors.fullName}</span>}
        </div>

        <div style={styles.field}>
          <label style={styles.label}>University Email (Read-only)</label>
          <input
            type="email"
            value={profile.universityEmail}
            disabled
            style={{ ...styles.input, backgroundColor: 'var(--surface-soft)', color: 'var(--text-secondary)' }}
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Student ID (Read-only)</label>
          <input
            type="text"
            value={profile.studentId}
            disabled
            style={{ ...styles.input, backgroundColor: 'var(--surface-soft)', color: 'var(--text-secondary)' }}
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
            style={{ ...styles.input, backgroundColor: isEditing ? 'var(--surface)' : 'var(--surface-soft)' }}
          />
          {errors.faculty && <span style={styles.error}>{errors.faculty}</span>}
        </div>

        <div style={styles.field}>
          <label style={styles.label}>WhatsApp Number (Optional)</label>
          <input
            type="tel"
            name="phone"
            value={isEditing ? draft.phone : profile.phone}
            onChange={handleChange}
            disabled={!isEditing}
            placeholder="+201012345678"
            style={{ ...styles.input, backgroundColor: isEditing ? 'var(--surface)' : 'var(--surface-soft)' }}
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
            style={{ ...styles.input, backgroundColor: isEditing ? 'var(--surface)' : 'var(--surface-soft)' }}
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
            style={{ ...styles.input, backgroundColor: isEditing ? 'var(--surface)' : 'var(--surface-soft)' }}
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
  container: { maxWidth: '720px', margin: '40px auto', padding: 'clamp(18px, 4vw, 32px)', border: '1px solid var(--border)', borderRadius: '18px', fontFamily: 'sans-serif', backgroundColor: 'var(--surface)', boxShadow: 'var(--shadow)' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' },
  title: { margin: '0 0 4px', fontSize: '22px', color: 'var(--text-primary)' },
  subtitle: { margin: 0, fontSize: '14px', color: 'var(--text-secondary)' },
  editBtn: { padding: '8px 16px', backgroundColor: 'var(--brand)', color: '#fff', border: 'none', borderRadius: '4px 10px 4px 10px', cursor: 'pointer', fontWeight: '600' },
  statsRow: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px', marginBottom: '20px' },
  statCard: { minHeight: '100px', padding: '14px', backgroundColor: 'var(--surface-soft)', border: '1px solid var(--border)', borderRadius: '12px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px', fontSize: '13px', color: 'var(--text-secondary)', textAlign: 'center' },
  form: { display: 'flex', flexDirection: 'column', gap: '14px' },
  field: { display: 'flex', flexDirection: 'column', gap: '4px' },
  label: { fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)' },
  input: { padding: '10px', borderRadius: '6px', border: '1px solid var(--border-strong)', fontSize: '14px', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' },
  error: { color: '#dc2626', fontSize: '12px' },
  actionRow: { display: 'flex', gap: '10px', marginTop: '8px' },
  saveBtn: { flex: 1, padding: '11px', backgroundColor: 'var(--brand)', color: '#fff', border: 'none', borderRadius: '4px 10px 4px 10px', fontWeight: '600', cursor: 'pointer' },
  cancelBtn: { flex: 1, padding: '11px', backgroundColor: 'var(--surface-soft)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: '6px', fontWeight: '600', cursor: 'pointer' },
  successBox: { padding: '10px 14px', backgroundColor: 'var(--green-soft)', color: 'var(--green-text)', borderRadius: '6px', marginBottom: '16px', fontSize: '14px' },
  errorBox: { padding: '10px 14px', backgroundColor: 'var(--red-soft)', color: 'var(--red-text)', borderRadius: '6px', marginBottom: '16px', fontSize: '14px' },
};
