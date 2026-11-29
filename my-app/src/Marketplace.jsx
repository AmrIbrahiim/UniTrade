import React, { useState, useEffect } from 'react';

export default function Marketplace({ onNavigate }) {
  const savedUser = JSON.parse(localStorage.getItem('user'));
  const isLoggedIn = Boolean(savedUser && savedUser.email);

  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [editingId, setEditingId] = useState(null);
  const [replyText, setReplyText] = useState({});
  const [formData, setFormData] = useState({
    title: '',
    price: '',
    quantity: 1,
    category: 'Textbooks',
    condition: 'Good',
    description: '',
    image: ''
  });

  // 1. Read: جلب كل المنتجات من الباك إند
  const fetchItems = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/items');
      const data = await res.json();
      if (data.success) setItems(data.items);
    } catch (err) {
      console.error('Error fetching items:', err);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // ضغط الصورة تلقائياً وتحويلها لـ Base64
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 500;
        const scale = MAX_WIDTH / img.width;
        canvas.width = img.width > MAX_WIDTH ? MAX_WIDTH : img.width;
        canvas.height = img.width > MAX_WIDTH ? img.height * scale : img.height;

        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.75);
        setFormData((prev) => ({ ...prev, image: compressedBase64 }));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  // 2. Create & Update: إضافة منتج جديد أو تعديل منتج يملكه الطالب
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isLoggedIn) return alert('لازم تسجل دخول بحسابك الجامعي الأول!');
    if (!formData.title || !formData.price) return alert('اكتب اسم المنتج والسعر!');

    const url = editingId
      ? `http://localhost:5000/api/items/${editingId}`
      : 'http://localhost:5000/api/items';
    const method = editingId ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          price: Number(formData.price),
          quantity: Number(formData.quantity) || 1,
          sellerEmail: savedUser.email
        })
      });
      const data = await res.json();
      if (data.success) {
        setFormData({ title: '', price: '', quantity: 1, category: 'Textbooks', condition: 'Good', description: '', image: '' });
        setEditingId(null);
        fetchItems();
      }
    } catch (err) {
      alert('تأكد إن سيرفر الباك إند شغال على بورت 5000');
    }
  };

  // حجز نسخة من الكتاب أو إلغاء الحجز من قِبل المشتري
  const handleReserveToggle = async (item) => {
    if (!isLoggedIn) return alert('سجل دخولك الأول عشان تحجز نسخة!');
    const currentRequests = item.requests || [];
    const currentQty = item.quantity ?? 1;
    const isReservedByMe = currentRequests.some((r) => r.buyerEmail === savedUser.email);

    let updatedRequests;
    let updatedQty;

    if (isReservedByMe) {
      updatedRequests = currentRequests.filter((r) => r.buyerEmail !== savedUser.email);
      updatedQty = currentQty + 1;
    } else {
      if (currentQty <= 0) return alert('للأسف كل النسخ اتطلبت!');
      updatedRequests = [...currentRequests, { buyerEmail: savedUser.email, sellerReply: '' }];
      updatedQty = currentQty - 1;
    }

    try {
      const res = await fetch(`http://localhost:5000/api/items/${item._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quantity: updatedQty,
          requests: updatedRequests
        })
      });
      const data = await res.json();
      if (data.success) fetchItems();
    } catch (err) {
      alert('خطأ أثناء تحديث الحجز');
    }
  };

  // رد البائع على مشتري محدد
  const handleSendReply = async (item, buyerEmail) => {
    const key = `${item._id}_${buyerEmail}`;
    const message = replyText[key];
    if (!message || !message.trim()) return alert('اكتب ردك أو مكان التسليم الأول!');

    const updatedRequests = (item.requests || []).map((r) =>
      r.buyerEmail === buyerEmail ? { ...r, sellerReply: message.trim() } : r
    );

    try {
      const res = await fetch(`http://localhost:5000/api/items/${item._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests: updatedRequests })
      });
      const data = await res.json();
      if (data.success) {
        setReplyText({ ...replyText, [key]: '' });
        fetchItems();
      }
    } catch (err) {
      alert('خطأ أثناء إرسال الرد');
    }
  };

  // رفض البائع لطلب مشتري محدد وإرجاع نسخته للمتاح
  const handleRejectRequest = async (item, buyerEmail) => {
    const updatedRequests = (item.requests || []).filter((r) => r.buyerEmail !== buyerEmail);
    const updatedQty = (item.quantity ?? 0) + 1;

    try {
      const res = await fetch(`http://localhost:5000/api/items/${item._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity: updatedQty, requests: updatedRequests })
      });
      const data = await res.json();
      if (data.success) fetchItems();
    } catch (err) {
      alert('خطأ أثناء رفض الطلب');
    }
  };

  const handleEdit = (item) => {
    setEditingId(item._id);
    setFormData({
      title: item.title,
      price: item.price,
      quantity: item.quantity ?? 1,
      category: item.category,
      condition: item.condition,
      description: item.description || '',
      image: item.image || ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 3. Delete: حذف المنتج لصاحبه فقط
  const handleDelete = async (id) => {
    if (!window.confirm('متأكد إنك عاوز تمسح الإعلان ده نهائياً؟')) return;
    try {
      const res = await fetch(`http://localhost:5000/api/items/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) fetchItems();
    } catch (err) {
      alert('خطأ أثناء الحذف');
    }
  };

  // حساب عدد الطلبات الواردة للبائع وعدد حجوزات المشتري
  const incomingRequestsCount = isLoggedIn
    ? items
        .filter((i) => i.sellerEmail === savedUser.email)
        .reduce((sum, i) => sum + (i.requests ? i.requests.length : 0), 0)
    : 0;

  const myRequestsCount = isLoggedIn
    ? items.filter((i) => (i.requests || []).some((r) => r.buyerEmail === savedUser.email)).length
    : 0;

  const categories = ['All', 'Textbooks', 'Electronics', 'Lab & Engineering Tools', 'Supplies'];
  if (isLoggedIn) {
    categories.push('My Listings');
    categories.push('My Requests');
  }

  // الفلترة + الترتيب بالسعر أو الأحدث
  const filteredItems = items
    .filter((item) => {
      const matchesSearch =
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(search.toLowerCase()));

      if (selectedCategory === 'My Listings') {
        return matchesSearch && isLoggedIn && item.sellerEmail === savedUser.email;
      }
      if (selectedCategory === 'My Requests') {
        return (
          matchesSearch &&
          isLoggedIn &&
          (item.requests || []).some((r) => r.buyerEmail === savedUser.email)
        );
      }
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (sortBy === 'price-asc') return Number(a.price) - Number(b.price);
      if (sortBy === 'price-desc') return Number(b.price) - Number(a.price);
      return 0; // newest (default from backend)
    });

  return (
    <div style={styles.pageWrapper}>
      <div style={styles.container}>
        {/* Header Section */}
        <div style={styles.headerBox}>
          <h1 style={styles.heading}>UniTrade Campus Marketplace</h1>
          <p style={styles.subHeading}>Buy, sell & exchange textbooks, lab gear, and electronics safely inside campus</p>
        </div>

        {/* Add / Edit Form OR Guest Banner */}
        {!isLoggedIn ? (
          <div style={styles.guestBanner}>
            <div>
              <strong style={{ display: 'block', fontSize: '15px', marginBottom: '4px' }}>
                Browsing as a Guest
              </strong>
              <span style={{ fontSize: '13px' }}>
                Sign in with your university account to list your books or reserve items from fellow students.
              </span>
            </div>
            {onNavigate && (
              <button onClick={() => onNavigate('login')} style={styles.primaryBtn}>
                Login to Continue
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={styles.form}>
            <div style={styles.formHeader}>
              <h3 style={{ margin: 0, color: '#0f172a', fontSize: '17px' }}>
                {editingId ? 'Edit Your Listing' : 'List a New Item'}
              </h3>
              <span style={styles.sellerPill}>Seller: {savedUser.fullName || savedUser.email}</span>
            </div>

            {/* السطر الأول: اسم المنتج + عدد النسخ */}
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                name="title"
                placeholder="Item Title (e.g. Calculus Textbook, Arduino Kit...)"
                value={formData.title}
                onChange={handleChange}
                style={{ ...styles.input, flex: '1 1 280px' }}
              />
              <div style={styles.qtyBox}>
                <label style={styles.qtyLabel}>Copies:</label>
                <input
                  name="quantity"
                  type="number"
                  min="1"
                  value={formData.quantity}
                  onChange={handleChange}
                  style={styles.qtyInput}
                />
              </div>
            </div>

            {/* السطر التاني: السعر + الفئة + الحالة */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
              <input
                name="price"
                type="number"
                placeholder="Price (EGP)"
                value={formData.price}
                onChange={handleChange}
                style={styles.input}
              />
              <select name="category" value={formData.category} onChange={handleChange} style={styles.input}>
                <option value="Textbooks">Textbooks</option>
                <option value="Electronics">Electronics</option>
                <option value="Lab & Engineering Tools">Lab & Engineering Tools</option>
                <option value="Supplies">Supplies</option>
              </select>
              <select name="condition" value={formData.condition} onChange={handleChange} style={styles.input}>
                <option value="Like New">Like New</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
              </select>
            </div>

            {/* السطر التالت: الوصف ومكان التسليم */}
            <input
              name="description"
              placeholder="Short description & preferred campus pickup spot (e.g. Science Building Gate)..."
              value={formData.description}
              onChange={handleChange}
              style={styles.input}
            />

            {/* السطر الرابع: رفع صورة الكتاب + معاينة */}
            <div style={styles.uploadRow}>
              <label style={styles.uploadLabel}>
                📷 Upload Item Photo
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  style={{ display: 'none' }}
                />
              </label>
              {formData.image && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <img src={formData.image} alt="Preview" style={styles.previewImg} />
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, image: '' })}
                    style={styles.removeImgBtn}
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
              <button type="submit" style={styles.primaryBtn}>
                {editingId ? 'Save Changes' : '+ Publish Item'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setFormData({ title: '', price: '', quantity: 1, category: 'Textbooks', condition: 'Good', description: '', image: '' });
                  }}
                  style={styles.cancelBtn}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        )}

        {/* Search, Sort & Category Filter Bar */}
        <div style={styles.filterSection}>
          <div style={styles.searchSortRow}>
            <input
              type="text"
              placeholder="Search items by title or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={styles.searchInput}
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={styles.sortSelect}
            >
              <option value="newest">Sort: Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>

          <div style={styles.tabsRow}>
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat;
              let badgeCount = 0;
              if (cat === 'My Listings') badgeCount = incomingRequestsCount;
              if (cat === 'My Requests') badgeCount = myRequestsCount;

              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  style={isSelected ? styles.activeTab : styles.tabBtn}
                >
                  {cat}
                  {badgeCount > 0 && (
                    <span style={isSelected ? styles.activeBadge : styles.countBadge}>
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Items Grid */}
        <div style={styles.grid}>
          {filteredItems.length === 0 ? (
            <div style={styles.emptyState}>
              No matching items found in "{selectedCategory}".
            </div>
          ) : (
            filteredItems.map((item) => {
              const isOwner = isLoggedIn && savedUser.email === item.sellerEmail;
              const qty = item.quantity ?? 1;
              const requests = item.requests || [];
              const myRequest = isLoggedIn ? requests.find((r) => r.buyerEmail === savedUser.email) : null;
              const isOutOfStock = qty <= 0;

              return (
                <div
                  key={item._id}
                  style={{
                    ...styles.card,
                    borderTop: isOwner ? '4px solid #2563eb' : '4px solid #16a34a',
                    opacity: isOutOfStock && !isOwner && !myRequest ? 0.72 : 1
                  }}
                >
                  <div>
                    {/* عرض الغلاف كشكل كتاب 3D بزوايا هندسية مظبوطة */}
                    {item.image ? (
                      <div style={styles.bookStage}>
                        <div style={styles.bookWrapper}>
                          <div style={styles.bookSpine} />
                          <img src={item.image} alt={item.title} style={styles.bookCover} />
                          <div style={styles.bookPagesRight} />
                          <div style={styles.bookPagesBottom} />
                        </div>
                      </div>
                    ) : (
                      <div style={styles.imagePlaceholder}>
                        <span>📖 {item.category}</span>
                      </div>
                    )}

                    <div style={styles.cardTopRow}>
                      <span style={styles.badge}>{item.category} • {item.condition}</span>
                      <span style={isOutOfStock ? styles.reservedTag : styles.availableTag}>
                        {isOutOfStock ? 'Out of Stock' : `${qty} ${qty === 1 ? 'Copy' : 'Copies'} Left`}
                      </span>
                    </div>

                    <h3 style={styles.cardTitle}>{item.title}</h3>
                    <div style={styles.price}>{item.price} <span style={{ fontSize: '13px', fontWeight: '500' }}>EGP</span></div>
                    <p style={styles.desc}>{item.description || 'No additional description provided.'}</p>

                    <div style={styles.sellerLine}>
                      <span>Seller:</span>
                      <strong style={{ color: isOwner ? '#2563eb' : '#334155' }}>
                        {isOwner ? 'You' : item.sellerEmail}
                      </strong>
                    </div>

                    {/* صندوق البائع للرد على الطلبات */}
                    {isOwner && requests.length > 0 && (
                      <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {requests.map((req) => {
                          const replyKey = `${item._id}_${req.buyerEmail}`;
                          return (
                            <div key={req.buyerEmail} style={styles.buyerNotice}>
                              <div style={{ fontSize: '12px' }}>
                                Requested by: <strong>{req.buyerEmail}</strong>
                              </div>
                              {req.sellerReply && (
                                <div style={{ marginTop: '4px', color: '#15803d', fontSize: '12px' }}>
                                  Your Reply: <strong>{req.sellerReply}</strong>
                                </div>
                              )}
                              <input
                                type="text"
                                placeholder="Reply with pickup spot/time..."
                                value={replyText[replyKey] || ''}
                                onChange={(e) => setReplyText({ ...replyText, [replyKey]: e.target.value })}
                                style={styles.replyInput}
                              />
                              <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                                <button onClick={() => handleSendReply(item, req.buyerEmail)} style={styles.replyBtn}>
                                  Send Reply
                                </button>
                                <button onClick={() => handleRejectRequest(item, req.buyerEmail)} style={styles.rejectBtn}>
                                  Decline
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* صندوق المشتري لعرض رد البائع */}
                    {myRequest && (
                      <div style={styles.sellerReplyBox}>
                        {myRequest.sellerReply ? (
                          <>Seller Reply: <strong>{myRequest.sellerReply}</strong></>
                        ) : (
                          <>1 copy reserved for you. Waiting for seller reply...</>
                        )}
                      </div>
                    )}
                  </div>

                  {/* أزرار التحكم أسفل الكارت */}
                  <div style={styles.actions}>
                    {isOwner ? (
                      <>
                        <button onClick={() => handleEdit(item)} style={styles.editBtn}>Edit</button>
                        <button onClick={() => handleDelete(item._id)} style={styles.deleteBtn}>Delete</button>
                      </>
                    ) : myRequest ? (
                      <button onClick={() => handleReserveToggle(item)} style={styles.cancelReserveBtn}>
                        Reserved 1 Copy (Cancel)
                      </button>
                    ) : isOutOfStock ? (
                      <button disabled style={styles.disabledBtn}>
                        Out of Stock
                      </button>
                    ) : (
                      <button onClick={() => handleReserveToggle(item)} style={styles.buyBtn}>
                        Request a Copy
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  pageWrapper: { backgroundColor: '#f1f5f9', minHeight: '100vh', padding: '24px 0 50px', fontFamily: 'system-ui, -apple-system, sans-serif' },
  container: { maxWidth: '960px', margin: '0 auto', padding: '0 18px' },
  headerBox: { textAlign: 'center', marginBottom: '24px' },
  heading: { color: '#0f172a', margin: '0 0 6px', fontSize: '28px', fontWeight: '800' },
  subHeading: { color: '#64748b', margin: 0, fontSize: '14px' },
  guestBanner: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', padding: '18px 22px', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '12px', marginBottom: '24px', color: '#1e3a8a' },
  form: { display: 'flex', flexDirection: 'column', gap: '12px', padding: '22px', border: '1px solid #e2e8f0', borderRadius: '12px', backgroundColor: '#ffffff', boxShadow: '0 4px 12px rgba(15, 23, 42, 0.05)', marginBottom: '26px' },
  formHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', borderBottom: '1px solid #f1f5f9', paddingBottom: '10px' },
  sellerPill: { fontSize: '12px', backgroundColor: '#eff6ff', color: '#1d4ed8', padding: '4px 10px', borderRadius: '999px', fontWeight: '600' },
  input: { padding: '11px 13px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', outline: 'none', backgroundColor: '#f8fafc' },
  qtyBox: { display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '4px 10px' },
  qtyLabel: { fontSize: '13px', fontWeight: '700', color: '#334155', whiteSpace: 'nowrap' },
  qtyInput: { width: '56px', padding: '6px', border: 'none', backgroundColor: 'transparent', fontSize: '14px', fontWeight: '700', textAlign: 'center', outline: 'none' },
  uploadRow: { display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' },
  uploadLabel: { padding: '9px 14px', backgroundColor: '#f1f5f9', border: '1px dashed #94a3b8', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: '#334155' },
  previewImg: { width: '54px', height: '54px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #cbd5e1' },
  removeImgBtn: { padding: '5px 10px', backgroundColor: '#fee2e2', color: '#b91c1c', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' },
  primaryBtn: { padding: '11px 20px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '14px' },
  cancelBtn: { padding: '11px 18px', backgroundColor: '#64748b', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', fontSize: '14px' },
  filterSection: { display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' },
  searchSortRow: { display: 'flex', gap: '10px', flexWrap: 'wrap' },
  searchInput: { flex: '1 1 260px', padding: '12px 16px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', backgroundColor: '#ffffff', boxShadow: '0 2px 6px rgba(0,0,0,0.03)', outline: 'none' },
  sortSelect: { padding: '12px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', fontWeight: '600', color: '#334155', backgroundColor: '#ffffff', cursor: 'pointer', outline: 'none' },
  tabsRow: { display: 'flex', gap: '8px', flexWrap: 'wrap' },
  tabBtn: { display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 14px', borderRadius: '999px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '13px', fontWeight: '600', cursor: 'pointer' },
  activeTab: { display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 14px', borderRadius: '999px', border: '1px solid #2563eb', backgroundColor: '#2563eb', color: '#ffffff', fontSize: '13px', fontWeight: '600', cursor: 'pointer' },
  countBadge: { backgroundColor: '#ef4444', color: '#ffffff', fontSize: '11px', fontWeight: '700', padding: '1px 6px', borderRadius: '999px' },
  activeBadge: { backgroundColor: '#ffffff', color: '#2563eb', fontSize: '11px', fontWeight: '700', padding: '1px 6px', borderRadius: '999px' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '18px' },
  emptyState: { gridColumn: '1 / -1', textAlign: 'center', padding: '40px', backgroundColor: '#ffffff', borderRadius: '12px', color: '#64748b', border: '1px dashed #cbd5e1' },
  card: { display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '16px', border: '1px solid #e2e8f0', borderRadius: '12px', backgroundColor: '#ffffff', boxShadow: '0 4px 10px rgba(15, 23, 42, 0.04)' },
  bookStage: { display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px 0 24px', backgroundColor: '#f8fafc', borderRadius: '8px', marginBottom: '12px', perspective: '800px' },
  bookWrapper: { position: 'relative', display: 'inline-flex', transform: 'rotateY(-28deg)', transformStyle: 'preserve-3d', transition: 'transform 0.3s ease', boxShadow: '-10px 12px 22px rgba(15, 23, 42, 0.28)' },
  bookSpine: { position: 'absolute', top: 0, left: 0, bottom: 0, width: '14px', background: 'linear-gradient(to right, rgba(255,255,255,0.45) 0%, rgba(0,0,0,0.28) 45%, rgba(255,255,255,0.2) 80%, rgba(0,0,0,0.35) 100%)', zIndex: 3, pointerEvents: 'none', borderRadius: '2px 0 0 2px', transform: 'translateZ(10px)' },
  bookCover: { display: 'block', maxHeight: '220px', maxWidth: '170px', width: 'auto', height: 'auto', objectFit: 'contain', borderRadius: '2px 4px 4px 2px', position: 'relative', zIndex: 2, transform: 'translateZ(10px)' },
  bookPagesRight: { position: 'absolute', top: '3px', right: 0, bottom: '3px', width: '20px', background: 'repeating-linear-gradient(to right, #ffffff 0px, #ffffff 1.5px, #cbd5e1 1.5px, #cbd5e1 3px)', transform: 'rotateY(90deg) translateZ(10px)', transformOrigin: 'right center', borderTop: '1px solid #cbd5e1', borderBottom: '1px solid #cbd5e1', zIndex: 1 },
  bookPagesBottom: { display: 'none' },
  imagePlaceholder: { width: '100%', height: '210px', borderRadius: '8px', marginBottom: '12px', backgroundColor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '13px', fontWeight: '600' },
  cardTopRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', flexWrap: 'wrap' },
  badge: { fontSize: '11px', color: '#1d4ed8', fontWeight: '700', backgroundColor: '#eff6ff', padding: '4px 9px', borderRadius: '6px' },
  availableTag: { fontSize: '11px', color: '#15803d', fontWeight: '700', backgroundColor: '#dcfce7', padding: '4px 9px', borderRadius: '6px' },
  reservedTag: { fontSize: '11px', color: '#b45309', fontWeight: '700', backgroundColor: '#fef3c7', padding: '4px 9px', borderRadius: '6px' },
  cardTitle: { margin: '10px 0 4px', fontSize: '18px', color: '#0f172a', fontWeight: '700' },
  price: { fontSize: '20px', fontWeight: '800', color: '#16a34a', margin: '4px 0 8px' },
  desc: { fontSize: '13px', color: '#475569', margin: '0 0 12px', lineHeight: '1.5' },
  sellerLine: { display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#64748b', paddingTop: '10px', borderTop: '1px solid #f1f5f9' },
  buyerNotice: { padding: '10px', backgroundColor: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', borderRadius: '8px' },
  replyInput: { width: '100%', boxSizing: 'border-box', marginTop: '6px', padding: '7px 9px', borderRadius: '6px', border: '1px solid #fcd34d', fontSize: '12px', backgroundColor: '#ffffff' },
  sellerReplyBox: { marginTop: '10px', padding: '9px 11px', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e40af', fontSize: '12px', borderRadius: '8px' },
  replyBtn: { flex: 1, padding: '6px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' },
  rejectBtn: { padding: '6px 10px', backgroundColor: '#64748b', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' },
  actions: { display: 'flex', gap: '8px', marginTop: '14px' },
  editBtn: { flex: 1, padding: '9px', backgroundColor: '#f59e0b', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '13px' },
  deleteBtn: { flex: 1, padding: '9px', backgroundColor: '#dc2626', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '13px' },
  buyBtn: { flex: 1, padding: '9px', backgroundColor: '#16a34a', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '13px' },
  cancelReserveBtn: { flex: 1, padding: '9px', backgroundColor: '#d97706', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '13px' },
  disabledBtn: { flex: 1, padding: '9px', backgroundColor: '#94a3b8', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'not-allowed', fontWeight: '700', fontSize: '13px' }
};