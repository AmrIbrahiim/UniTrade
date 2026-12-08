import React, { useState, useEffect } from 'react';
import { API_URL } from './api';

export default function Marketplace({ onNavigate }) {
  const savedUser = JSON.parse(localStorage.getItem('user'));
  const isLoggedIn = Boolean(savedUser && savedUser.email);
  const isAdmin = isLoggedIn && savedUser.role === 'admin';
  const authHeaders = () => ({ Authorization: `Bearer ${savedUser?.token || ''}` });

  const [items, setItems] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [editingId, setEditingId] = useState(null);
  const [detailItemId, setDetailItemId] = useState(null);
  const [itemContacts, setItemContacts] = useState(null);
  const [contactError, setContactError] = useState('');
  const [showCart, setShowCart] = useState(false);
  const [cart, setCart] = useState(() => {
    try {
      const savedCart = JSON.parse(localStorage.getItem(`unitrade-cart:${savedUser?.email || 'guest'}`) || '[]');
      return Array.isArray(savedCart) ? savedCart : [];
    } catch (error) {
      console.error('Unable to load saved cart:', error);
      return [];
    }
  });
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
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

  // Load listings from the backend.
  const fetchItems = async () => {
    try {
      const res = await fetch(`${API_URL}/api/items`);
      if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
      const data = await res.json();
      if (!data.success) throw new Error(data.message || 'Unable to load items');
      setItems(data.items);
      setLoadError('');
    } catch (err) {
      console.error('Error fetching items:', err);
      setLoadError('Unable to load marketplace items. Check that the backend and database are running.');
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  useEffect(() => {
    localStorage.setItem(`unitrade-cart:${savedUser?.email || 'guest'}`, JSON.stringify(cart));
  }, [cart, savedUser?.email]);

  useEffect(() => {
    let active = true;
    setItemContacts(null);
    setContactError('');

    if (!detailItemId || !isLoggedIn) return () => { active = false; };

    const fetchContacts = async () => {
      try {
        const response = await fetch(`${API_URL}/api/items/${detailItemId}/contacts`, {
          headers: { Authorization: `Bearer ${savedUser?.token || ''}` }
        });
        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.message || 'Unable to load WhatsApp contact details.');
        }
        if (active) setItemContacts(data);
      } catch (error) {
        console.error('Unable to load WhatsApp contacts:', error);
        if (active) setContactError('WhatsApp contact details are unavailable right now.');
      }
    };

    fetchContacts();
    return () => { active = false; };
  }, [detailItemId, isLoggedIn, savedUser?.token]);

  const detailItem = items.find((item) => item._id === detailItemId);
  const cartItems = cart
    .map((entry) => ({ ...entry, item: items.find((item) => item._id === entry.itemId) }))
    .filter((entry) => entry.item);
  const cartCount = cartItems.reduce((sum, entry) => sum + entry.quantity, 0);
  const cartTotal = cartItems.reduce((sum, entry) => sum + entry.item.price * entry.quantity, 0);

  const updateCartQuantity = (item, quantity) => {
    const availableQuantity = Number(item.quantity ?? 1);
    if (quantity <= 0) {
      setCart((current) => current.filter((entry) => entry.itemId !== item._id));
      return;
    }
    if (quantity > availableQuantity) return alert('That quantity is no longer available.');
    setCart((current) => {
      const existing = current.find((entry) => entry.itemId === item._id);
      return existing
        ? current.map((entry) => entry.itemId === item._id ? { ...entry, quantity } : entry)
        : [...current, { itemId: item._id, quantity }];
    });
  };

  const handleSubmitReview = async (item) => {
    if (!isLoggedIn) return alert('Sign in to leave a review.');
    if (item.sellerEmail === savedUser.email) return alert('You cannot review your own listing.');

    const reviews = item.reviews || [];
    const review = {
      reviewerEmail: savedUser.email,
      reviewerName: savedUser.fullName || savedUser.email,
      rating: Number(reviewRating),
      comment: reviewComment.trim()
    };
    const existingIndex = reviews.findIndex((entry) => entry.reviewerEmail === savedUser.email);
    const updatedReviews = [...reviews];
    if (existingIndex >= 0) updatedReviews[existingIndex] = { ...updatedReviews[existingIndex], ...review };
    else updatedReviews.push(review);

    try {
      const response = await fetch(`${API_URL}/api/items/${item._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ reviews: updatedReviews })
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Unable to save review');
      setReviewComment('');
      await fetchItems();
    } catch (error) {
      console.error('Error submitting review:', error);
      alert('Unable to save your review. Please try again.');
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Resize uploaded images and store them as Base64.
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return alert('Please choose an image file.');

    const reader = new FileReader();
    reader.onerror = () => alert('Unable to read the selected image.');
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => alert('Unable to process the selected image.');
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

  // Create or update a listing.
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isLoggedIn) return alert('Sign in with your university account to list an item.');
    if (!formData.title.trim() || !Number.isFinite(Number(formData.price)) || Number(formData.price) <= 0) {
      return alert('Enter an item title and a price greater than zero.');
    }

    const itemBeingEdited = editingId
      ? items.find((item) => item._id === editingId)
      : null;
    const url = editingId
      ? `${API_URL}/api/items/${editingId}`
      : `${API_URL}/api/items`;
    const method = editingId ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          ...formData,
          price: Number(formData.price),
          quantity: Number(formData.quantity) || 1,
          sellerEmail: itemBeingEdited ? itemBeingEdited.sellerEmail : savedUser.email
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || `Request failed with status ${res.status}`);
      setFormData({ title: '', price: '', quantity: 1, category: 'Textbooks', condition: 'Good', description: '', image: '' });
      setEditingId(null);
      await fetchItems();
    } catch (err) {
      console.error('Error saving item:', err);
      alert(err.message || 'Unable to save the item. Check that the backend is running.');
    }
  };

  // Reserve or cancel a copy.
  const handleReserveToggle = async (item) => {
    if (!isLoggedIn) return alert('Sign in to request a copy.');
    const currentRequests = item.requests || [];
    const isReservedByMe = currentRequests.some((r) => r.buyerEmail === savedUser.email);

    try {
      const res = await fetch(`${API_URL}/api/orders/${isReservedByMe ? 'cancel' : 'reserve'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ itemId: item._id, buyerEmail: savedUser.email })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Unable to update reservation');
      await fetchItems();
    } catch (err) {
      console.error('Error updating reservation:', err);
      alert(err.message || 'Unable to update the reservation.');
    }
  };

  const handleReserveFromCart = async (item) => {
    if (!isLoggedIn) return alert('Sign in to request a copy.');

    try {
      const res = await fetch(`${API_URL}/api/orders/reserve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ itemId: item._id, buyerEmail: savedUser.email })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Unable to reserve this item');

      setCart((current) => current.flatMap((entry) => {
        if (entry.itemId !== item._id) return [entry];
        return entry.quantity > 1 ? [{ ...entry, quantity: entry.quantity - 1 }] : [];
      }));
      await fetchItems();
    } catch (err) {
      console.error('Error reserving cart item:', err);
      alert(err.message || 'Unable to reserve this item.');
    }
  };

  // Reply to a buyer request.
  const handleSendReply = async (item, buyerEmail) => {
    const key = `${item._id}_${buyerEmail}`;
    const message = replyText[key];
    if (!message || !message.trim()) return alert('Enter a reply or pickup location first.');

    const updatedRequests = (item.requests || []).map((r) =>
      r.buyerEmail === buyerEmail ? { ...r, sellerReply: message.trim() } : r
    );

    try {
      const res = await fetch(`${API_URL}/api/items/${item._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ requests: updatedRequests })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Unable to send reply');
      setReplyText({ ...replyText, [key]: '' });
      await fetchItems();
    } catch (err) {
      console.error('Error sending seller reply:', err);
      alert('Unable to send the reply.');
    }
  };

  // Decline a request and return the reserved copy to inventory.
  const handleRejectRequest = async (item, buyerEmail) => {
    const updatedRequests = (item.requests || []).filter((r) => r.buyerEmail !== buyerEmail);
    const updatedQty = (item.quantity ?? 0) + 1;

    try {
      const res = await fetch(`${API_URL}/api/items/${item._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ quantity: updatedQty, requests: updatedRequests })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Unable to decline request');
      await fetchItems();
    } catch (err) {
      console.error('Error declining request:', err);
      alert('Unable to decline the request.');
    }
  };

  const handleMarkExchangeComplete = async (item, buyerEmail) => {
    const updatedRequests = (item.requests || []).map((request) =>
      request.buyerEmail === buyerEmail ? { ...request, status: 'completed' } : request
    );

    try {
      const response = await fetch(`${API_URL}/api/items/${item._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ requests: updatedRequests })
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Unable to complete exchange');
      await fetchItems();
    } catch (error) {
      console.error('Error completing exchange:', error);
      alert('Unable to mark the exchange as complete.');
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

  // Delete a listing after confirmation.
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this listing? This action cannot be undone.')) return;
    try {
      const res = await fetch(`${API_URL}/api/items/${id}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Unable to delete item');
      await fetchItems();
    } catch (err) {
      console.error('Error deleting item:', err);
      alert('Unable to delete the listing.');
    }
  };

  // Count incoming seller requests and buyer reservations.
  const incomingRequestsCount = isLoggedIn
    ? items
        .filter((i) => isAdmin || i.sellerEmail === savedUser.email)
        .reduce((sum, i) => sum + (i.requests ? i.requests.length : 0), 0)
    : 0;

  const myRequestsCount = isLoggedIn
    ? items.filter((i) => (i.requests || []).some((r) => r.buyerEmail === savedUser.email)).length
    : 0;

  const categories = ['All', 'Textbooks', 'Electronics', 'Lab & Engineering Tools', 'Supplies'];
  if (isLoggedIn) {
    categories.push(isAdmin ? 'Manage Listings' : 'My Listings');
    categories.push('My Requests');
  }

  // Filter and sort listings.
  const filteredItems = items
    .filter((item) => {
      const matchesSearch =
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(search.toLowerCase()));

      if (selectedCategory === 'Manage Listings') {
        return matchesSearch && isAdmin;
      }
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
        <div className="marketplace-hero" style={styles.headerBox}>
          <div className="hero-copy">
            <span className="hero-kicker">THE CAMPUS CIRCULAR · VOL. 01</span>
            <h1 style={styles.heading}>Good finds.<br /><span className="hero-highlight">New owners.</span></h1>
            <p style={styles.subHeading}>A student-powered exchange for the things we need, share, and pass along.</p>
          </div>
          <div className="hero-route" aria-label="Campus meetup map">
            <div className="route-heading"><span>TRADE ROUTE / 01</span><span>ON CAMPUS</span></div>
            <svg className="route-map" viewBox="0 0 320 118" role="img" aria-label="A route from the library to the student hub">
              <rect x="14" y="12" width="72" height="38" rx="3" />
              <rect x="119" y="67" width="82" height="38" rx="3" />
              <rect x="232" y="17" width="74" height="42" rx="3" />
              <text x="50" y="34">LIBRARY</text>
              <text x="160" y="90">MAIN QUAD</text>
              <text x="269" y="42">STUDENT HUB</text>
              <path d="M50 50 C52 82 92 94 145 85 S210 70 268 39" />
              <circle cx="50" cy="50" r="6" />
              <circle cx="268" cy="39" r="6" />
            </svg>
            <div className="route-footer"><span>MEET ALONG THE WAY</span><strong>Library · Main Quad · Student Hub</strong></div>
          </div>
        </div>

        <section style={styles.dashboard} aria-label="Marketplace overview">
          <div>
            <strong style={styles.dashboardValue}>{items.length}</strong>
            <span>Listings</span>
          </div>
          <div>
            <strong style={styles.dashboardValue}>{items.reduce((sum, item) => sum + Number(item.quantity || 0), 0)}</strong>
            <span>Copies available</span>
          </div>
          <div>
            <strong style={styles.dashboardValue}>{new Set(items.map((item) => item.category)).size}</strong>
            <span>Categories</span>
          </div>
          <button type="button" onClick={() => setShowCart(true)} style={styles.cartButton}>
            Review Cart ({cartCount})
          </button>
        </section>

        {loadError && <div role="alert" style={styles.errorBanner}>{loadError}</div>}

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
              <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '17px' }}>
                {editingId ? 'Edit Your Listing' : 'List a New Item'}
              </h3>
              <span style={styles.sellerPill}>Seller: {savedUser.fullName || savedUser.email}</span>
            </div>

            {/* Listing title and available quantity */}
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                name="title"
                required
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
                  required
                  value={formData.quantity}
                  onChange={handleChange}
                  style={styles.qtyInput}
                />
              </div>
            </div>

            {/* Price, category, and condition */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
              <input
                name="price"
                type="number"
                min="0.01"
                step="0.01"
                required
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

            {/* Description and preferred pickup location */}
            <input
              name="description"
              placeholder="Short description & preferred campus pickup spot (e.g. Science Building Gate)..."
              value={formData.description}
              onChange={handleChange}
              style={styles.input}
            />

            {/* Image upload and preview */}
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
        <div className="browse-heading">
          <h2>Pinboard finds</h2>
          <p>Listed by students, traded around campus.</p>
        </div>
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
              if (cat === (isAdmin ? 'Manage Listings' : 'My Listings')) badgeCount = incomingRequestsCount;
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
              {loadError ? 'Marketplace items could not be loaded.' : `No matching items found in "${selectedCategory}".`}
            </div>
          ) : (
            filteredItems.map((item) => {
              const isOwner = isLoggedIn && savedUser.email === item.sellerEmail;
              const canManageItem = isOwner || isAdmin;
              const qty = item.quantity ?? 1;
              const requests = item.requests || [];
              const reviews = item.reviews || [];
              const averageRating = reviews.length
                ? (reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length).toFixed(1)
                : null;
              const myRequest = isLoggedIn ? requests.find((r) => r.buyerEmail === savedUser.email) : null;
              const isOutOfStock = qty <= 0;

              return (
                <div
                  key={item._id}
                  style={{
                    ...styles.card,
                    borderTop: canManageItem ? '3px solid var(--accent)' : '3px solid var(--brand)',
                    opacity: isOutOfStock && !canManageItem && !myRequest ? 0.72 : 1
                  }}
                >
                  <div>
                    {/* Listing image */}
                    {item.image ? (
                      <div style={styles.photoStage}>
                        <img src={item.image} alt={item.title} style={styles.productPhoto} />
                        <span style={styles.photoLabel}>STUDENT LISTING</span>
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
                    <div style={styles.ratingSummary}>
                      {averageRating ? `★ ${averageRating} (${reviews.length} ${reviews.length === 1 ? 'review' : 'reviews'})` : 'No reviews yet'}
                    </div>
                    <p style={styles.desc}>{item.description || 'No additional description provided.'}</p>

                    <div style={styles.sellerLine}>
                      <span>Seller:</span>
                      <strong style={{ color: isOwner ? '#2563eb' : 'var(--text-primary)' }}>
                        {isOwner ? 'You' : item.sellerEmail}
                      </strong>
                    </div>

                    {/* Seller request controls */}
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
                                <div style={{ marginTop: '4px', color: 'var(--green-text)', fontSize: '12px' }}>
                                  Your Reply: <strong>{req.sellerReply}</strong>
                                </div>
                              )}
                              {req.status === 'completed' ? (
                                <div style={styles.completedBadge}>Exchange completed</div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleMarkExchangeComplete(item, req.buyerEmail)}
                                  style={styles.completeBtn}
                                >
                                  Mark exchange complete
                                </button>
                              )}
                              {req.status !== 'completed' && (
                                <>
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
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Buyer request status */}
                    {myRequest && (
                      <div style={styles.sellerReplyBox}>
                        {myRequest.status === 'completed' ? (
                          <>Exchange completed</>
                        ) : myRequest.sellerReply ? (
                          <>Seller Reply: <strong>{myRequest.sellerReply}</strong></>
                        ) : (
                          <>1 copy reserved for you. Waiting for seller reply...</>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Listing actions */}
                  <div style={styles.actions}>
                    <button type="button" onClick={() => setDetailItemId(item._id)} style={styles.detailBtn}>
                      View Details
                    </button>
                    {canManageItem ? (
                      <>
                        <button onClick={() => handleEdit(item)} style={styles.editBtn}>Edit</button>
                        <button onClick={() => handleDelete(item._id)} style={styles.deleteBtn}>Delete</button>
                      </>
                    ) : myRequest && myRequest.status === 'completed' ? (
                      <button disabled style={styles.disabledBtn}>Exchange Completed</button>
                    ) : myRequest ? (
                      <button onClick={() => handleReserveToggle(item)} style={styles.cancelReserveBtn}>
                        Reserved 1 Copy (Cancel)
                      </button>
                    ) : isOutOfStock ? (
                      <button disabled style={styles.disabledBtn}>Out of Stock</button>
                    ) : (
                      <>
                        <button
                          onClick={() => updateCartQuantity(item, (cart.find((entry) => entry.itemId === item._id)?.quantity || 0) + 1)}
                          style={styles.cartAddBtn}
                        >
                          Add to Cart
                        </button>
                        <button onClick={() => handleReserveToggle(item)} style={styles.buyBtn}>Request a Copy</button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {detailItem && (
          <div style={styles.modalBackdrop} role="presentation" onClick={() => setDetailItemId(null)}>
            <section
              style={styles.modal}
              role="dialog"
              aria-modal="true"
              aria-labelledby="item-detail-title"
              onClick={(event) => event.stopPropagation()}
            >
              <button type="button" style={styles.modalClose} onClick={() => setDetailItemId(null)} aria-label="Close details">×</button>
              <h2 id="item-detail-title" style={styles.modalTitle}>{detailItem.title}</h2>
              {detailItem.image && <img src={detailItem.image} alt={detailItem.title} style={styles.detailImage} />}
              <p><strong>{detailItem.price} EGP</strong> · {detailItem.category} · {detailItem.condition}</p>
              <p>{detailItem.description || 'No additional description provided.'}</p>
              <p>Seller: {detailItem.sellerEmail} · {detailItem.quantity ?? 1} available</p>
              <section style={styles.contactSection} aria-label="WhatsApp contact options">
                <h3 style={styles.contactHeading}>WhatsApp</h3>
                {!isLoggedIn && <p style={styles.mutedText}>Sign in to view contact options.</p>}
                {contactError && <p role="alert" style={styles.contactError}>{contactError}</p>}
                {isLoggedIn && !itemContacts && !contactError && <p style={styles.mutedText}>Loading contact options...</p>}
                {itemContacts && detailItem.sellerEmail !== savedUser.email && (
                  itemContacts.seller?.whatsappNumber ? (
                    <WhatsAppContactLink
                      phoneNumber={itemContacts.seller.whatsappNumber}
                      label={`Message ${itemContacts.seller.fullName} on WhatsApp`}
                      message={`Hi, I am interested in ${detailItem.title}.`}
                    />
                  ) : (
                    <p style={styles.mutedText}>
                      {itemContacts.seller?.fullName || 'The seller'} has not added a WhatsApp number yet.
                    </p>
                  )
                )}
                {itemContacts && detailItem.sellerEmail === savedUser.email && (
                  itemContacts.buyers.length ? (
                    <div style={styles.contactList}>
                      {itemContacts.buyers.map((buyer) => (
                        <div key={buyer.email} style={styles.contactPerson}>
                          <strong>{buyer.fullName}</strong>
                          {buyer.whatsappNumber ? (
                            <WhatsAppContactLink
                              phoneNumber={buyer.whatsappNumber}
                              label={`Message ${buyer.fullName} on WhatsApp`}
                              message={`Hi ${buyer.fullName}, I am contacting you about ${detailItem.title}.`}
                            />
                          ) : (
                            <span style={styles.mutedText}>No WhatsApp number added.</span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={styles.mutedText}>Buyer WhatsApp contacts appear here after they reserve this item.</p>
                  )
                )}
              </section>
              <hr style={styles.divider} />
              <h3>Reviews ({(detailItem.reviews || []).length})</h3>
              {(detailItem.reviews || []).length ? (
                <div style={styles.reviewList}>
                  {detailItem.reviews.map((review) => (
                    <article key={review.reviewerEmail} style={styles.review}>
                      <strong>{review.reviewerName || review.reviewerEmail}</strong>
                      <span>{'★'.repeat(Number(review.rating) || 0)}{'☆'.repeat(5 - (Number(review.rating) || 0))}</span>
                      <p>{review.comment || 'No written comment.'}</p>
                    </article>
                  ))}
                </div>
              ) : <p style={styles.mutedText}>No reviews yet. Be the first to share feedback.</p>}
              {isLoggedIn && savedUser.email !== detailItem.sellerEmail && (
                <div style={styles.reviewForm}>
                  <h3>Leave a review</h3>
                  <label style={styles.fieldLabel}>
                    Rating
                    <select value={reviewRating} onChange={(event) => setReviewRating(event.target.value)} style={styles.input}>
                      {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} stars</option>)}
                    </select>
                  </label>
                  <textarea
                    value={reviewComment}
                    onChange={(event) => setReviewComment(event.target.value)}
                    placeholder="Share your experience (optional)"
                    rows="3"
                    style={styles.input}
                  />
                  <button type="button" onClick={() => handleSubmitReview(detailItem)} style={styles.primaryBtn}>Submit Review</button>
                </div>
              )}
              {!isLoggedIn && <p style={styles.mutedText}>Sign in to leave a review.</p>}
            </section>
          </div>
        )}

        {showCart && (
          <div style={styles.modalBackdrop} role="presentation" onClick={() => setShowCart(false)}>
            <section
              style={styles.modal}
              role="dialog"
              aria-modal="true"
              aria-labelledby="cart-title"
              onClick={(event) => event.stopPropagation()}
            >
              <button type="button" style={styles.modalClose} onClick={() => setShowCart(false)} aria-label="Close cart">×</button>
              <h2 id="cart-title" style={styles.modalTitle}>Review Your Cart</h2>
              {cartItems.length === 0 ? (
                <p style={styles.mutedText}>Your cart is empty. Add an item from the marketplace to get started.</p>
              ) : (
                <>
                  <div style={styles.cartList}>
                    {cartItems.map(({ item, quantity }) => {
                      const alreadyReserved = isLoggedIn && (item.requests || [])
                        .some((request) => request.buyerEmail === savedUser.email);
                      const isOwnListing = isLoggedIn && item.sellerEmail === savedUser.email;
                      const cannotReserve = alreadyReserved || isOwnListing || (item.quantity ?? 1) <= 0;
                      const reserveLabel = isOwnListing
                        ? 'Your listing'
                        : alreadyReserved
                          ? '1 copy reserved'
                          : (item.quantity ?? 1) <= 0
                            ? 'Out of stock'
                            : 'Reserve 1';

                      return (
                        <article key={item._id} style={styles.cartRow}>
                          <div>
                            <strong>{item.title}</strong>
                            <div>{item.price} EGP each · {item.price * quantity} EGP</div>
                            {quantity > (item.quantity ?? 1) && <span style={styles.stockWarning}>Only {item.quantity ?? 1} currently available</span>}
                          </div>
                          <div style={styles.quantityControls}>
                            <button type="button" onClick={() => updateCartQuantity(item, quantity - 1)} aria-label={`Remove one ${item.title}`}>−</button>
                            <span>{quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item, quantity + 1)}
                              disabled={quantity >= (item.quantity ?? 1)}
                              aria-label={`Add one ${item.title}`}
                            >+</button>
                            <button type="button" onClick={() => updateCartQuantity(item, 0)} style={styles.removeCartBtn}>Remove</button>
                            <button
                              type="button"
                              onClick={() => handleReserveFromCart(item)}
                              disabled={cannotReserve}
                              style={cannotReserve ? styles.cartReserveDisabledBtn : styles.cartReserveBtn}
                            >
                              {reserveLabel}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                  <div style={styles.cartTotal}>Estimated total: {cartTotal} EGP</div>
                  <p style={styles.mutedText}>Reserve one copy here to send a request to the seller. That copy will be removed from your cart.</p>
                </>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

function WhatsAppContactLink({ phoneNumber, label, message }) {
  const phoneDigits = phoneNumber.replace(/\D/g, '');
  const href = `https://wa.me/${phoneDigits}?text=${encodeURIComponent(message)}`;

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" style={styles.whatsAppLink}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="currentColor" />
        <path
          d="M8.2 6.9c-.4 0-.8.2-1 .6-.4.5-.8 1.2-.8 2.2 0 1.2.8 2.5 1 2.8.2.3 1.7 2.8 4.2 3.8 2 .8 2.4.7 2.8.6.4-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1-.1-.1-.3-.2-.6-.3l-1.8-.9c-.2-.1-.4-.1-.6.2l-.8 1c-.2.2-.3.2-.6.1-.3-.1-1.2-.4-2.2-1.3-.8-.7-1.3-1.6-1.5-1.9-.2-.3 0-.4.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.8-1.9c-.2-.5-.4-.5-.6-.5h-.6Z"
          fill="white"
        />
      </svg>
      <span>{label}</span>
    </a>
  );
}

const styles = {
  pageWrapper: { backgroundColor: 'var(--page-bg)', minHeight: '100vh', padding: '32px 0 56px', fontFamily: 'system-ui, -apple-system, sans-serif' },
  container: { maxWidth: '1120px', margin: '0 auto', padding: '0 22px' },
  headerBox: { textAlign: 'left', marginBottom: '24px' },
  heading: { color: 'var(--text-primary)', margin: '0 0 6px', fontSize: 'clamp(28px, 5vw, 42px)', fontWeight: '850', letterSpacing: '-0.04em' },
  subHeading: { color: 'var(--text-secondary)', margin: 0, fontSize: '14px' },
  dashboard: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', padding: '16px 18px', marginBottom: '22px', borderRadius: '16px', backgroundColor: 'var(--surface)', border: '1px solid var(--border)', boxShadow: 'var(--shadow)' },
  dashboardValue: { display: 'block', fontSize: '22px', color: 'var(--text-primary)' },
  cartButton: { padding: '10px 16px', backgroundColor: 'var(--brand)', color: '#ffffff', border: 'none', borderRadius: '5px 12px 5px 12px', cursor: 'pointer', fontWeight: '700' },
  errorBanner: { padding: '12px 16px', marginBottom: '18px', border: '1px solid var(--red-soft)', borderRadius: '8px', backgroundColor: 'var(--red-soft)', color: 'var(--red-text)' },
  guestBanner: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', padding: '18px 22px', backgroundColor: 'var(--blue-soft)', border: '1px solid var(--border)', borderRadius: '12px', marginBottom: '24px', color: 'var(--blue-text)' },
  form: { display: 'flex', flexDirection: 'column', gap: '12px', padding: '22px', border: '1px solid var(--border)', borderRadius: '16px', backgroundColor: 'var(--surface)', boxShadow: 'var(--shadow)', marginBottom: '26px' },
  formHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', borderBottom: '1px solid var(--border)', paddingBottom: '10px' },
  sellerPill: { fontSize: '12px', backgroundColor: 'var(--blue-soft)', color: 'var(--blue-text)', padding: '4px 10px', borderRadius: '999px', fontWeight: '600' },
  input: { padding: '11px 13px', borderRadius: '8px', border: '1px solid var(--border-strong)', fontSize: '14px', outline: 'none', backgroundColor: 'var(--surface-soft)', color: 'var(--text-primary)' },
  qtyBox: { display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'var(--surface-soft)', border: '1px solid var(--border-strong)', borderRadius: '8px', padding: '4px 10px' },
  qtyLabel: { fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', whiteSpace: 'nowrap' },
  qtyInput: { width: '56px', padding: '6px', border: 'none', backgroundColor: 'transparent', color: 'var(--text-primary)', fontSize: '14px', fontWeight: '700', textAlign: 'center', outline: 'none' },
  uploadRow: { display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' },
  uploadLabel: { padding: '9px 14px', backgroundColor: 'var(--surface-soft)', border: '1px dashed var(--border-strong)', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)' },
  previewImg: { width: '54px', height: '54px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--border-strong)' },
  removeImgBtn: { padding: '5px 10px', backgroundColor: 'var(--red-soft)', color: 'var(--red-text)', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' },
  primaryBtn: { padding: '11px 20px', backgroundColor: 'var(--brand)', color: '#fff', border: 'none', borderRadius: '5px 12px 5px 12px', cursor: 'pointer', fontWeight: '700', fontSize: '14px' },
  cancelBtn: { padding: '11px 18px', backgroundColor: '#64748b', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', fontSize: '14px' },
  filterSection: { display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' },
  searchSortRow: { display: 'flex', gap: '10px', flexWrap: 'wrap' },
  searchInput: { flex: '1 1 260px', padding: '12px 16px', borderRadius: '10px', border: '1px solid var(--border-strong)', fontSize: '14px', color: 'var(--text-primary)', backgroundColor: 'var(--surface)', boxShadow: '0 2px 6px rgba(0,0,0,0.03)', outline: 'none' },
  sortSelect: { padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--border-strong)', fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)', backgroundColor: 'var(--surface)', cursor: 'pointer', outline: 'none' },
  tabsRow: { display: 'flex', gap: '8px', flexWrap: 'wrap' },
  tabBtn: { display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 14px', borderRadius: '999px', border: '1px solid var(--border-strong)', backgroundColor: 'var(--surface)', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '600', cursor: 'pointer' },
  activeTab: { display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 14px', borderRadius: '4px 12px 4px 12px', border: '1px solid var(--brand)', backgroundColor: 'var(--brand)', color: '#ffffff', fontSize: '13px', fontWeight: '600', cursor: 'pointer' },
  countBadge: { backgroundColor: '#ef4444', color: '#ffffff', fontSize: '11px', fontWeight: '700', padding: '1px 6px', borderRadius: '999px' },
  activeBadge: { backgroundColor: 'var(--surface)', color: 'var(--blue-text)', fontSize: '11px', fontWeight: '700', padding: '1px 6px', borderRadius: '999px' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '18px' },
  emptyState: { gridColumn: '1 / -1', textAlign: 'center', padding: '40px', backgroundColor: 'var(--surface)', borderRadius: '12px', color: 'var(--text-secondary)', border: '1px dashed var(--border-strong)' },
  card: { display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '13px', border: '1px solid var(--border)', borderRadius: '6px 16px 6px 16px', backgroundColor: 'var(--surface)', boxShadow: 'var(--shadow)' },
  photoStage: { position: 'relative', display: 'flex', height: '218px', overflow: 'hidden', justifyContent: 'center', alignItems: 'center', backgroundColor: 'var(--surface-soft)', borderRadius: '4px 12px 4px 12px', marginBottom: '14px' },
  productPhoto: { display: 'block', width: '100%', height: '100%', objectFit: 'cover' },
  photoLabel: { position: 'absolute', left: '10px', bottom: '10px', padding: '5px 8px', border: '1px solid rgba(255,255,255,0.5)', borderRadius: '2px 7px 2px 7px', color: '#fff', backgroundColor: 'rgba(27, 55, 42, 0.82)', fontSize: '9px', fontWeight: '800', letterSpacing: '0.1em' },
  imagePlaceholder: { width: '100%', height: '210px', borderRadius: '8px', marginBottom: '12px', backgroundColor: 'var(--surface-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '600' },
  cardTopRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', flexWrap: 'wrap' },
  badge: { fontSize: '11px', color: 'var(--blue-text)', fontWeight: '700', backgroundColor: 'var(--blue-soft)', padding: '4px 9px', borderRadius: '6px' },
  availableTag: { fontSize: '11px', color: 'var(--green-text)', fontWeight: '700', backgroundColor: 'var(--green-soft)', padding: '4px 9px', borderRadius: '6px' },
  reservedTag: { fontSize: '11px', color: 'var(--yellow-text)', fontWeight: '700', backgroundColor: 'var(--yellow-soft)', padding: '4px 9px', borderRadius: '6px' },
  cardTitle: { margin: '10px 0 4px', fontSize: '18px', color: 'var(--text-primary)', fontWeight: '700' },
  price: { fontSize: '20px', fontWeight: '800', color: '#16a34a', margin: '4px 0 8px' },
  ratingSummary: { color: '#a16207', fontSize: '12px', fontWeight: '700', marginBottom: '8px' },
  desc: { fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 12px', lineHeight: '1.5' },
  sellerLine: { display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-secondary)', paddingTop: '10px', borderTop: '1px solid var(--border)' },
  buyerNotice: { padding: '10px', backgroundColor: 'var(--yellow-soft)', border: '1px solid var(--border-strong)', color: 'var(--yellow-text)', borderRadius: '8px' },
  replyInput: { width: '100%', boxSizing: 'border-box', marginTop: '6px', padding: '7px 9px', borderRadius: '6px', border: '1px solid var(--border-strong)', fontSize: '12px', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' },
  sellerReplyBox: { marginTop: '10px', padding: '9px 11px', backgroundColor: 'var(--blue-soft)', border: '1px solid var(--border-strong)', color: 'var(--blue-text)', fontSize: '12px', borderRadius: '8px' },
  replyBtn: { flex: 1, padding: '6px', backgroundColor: 'var(--brand)', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' },
  rejectBtn: { padding: '6px 10px', backgroundColor: '#64748b', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' },
  completeBtn: { marginTop: '8px', padding: '6px 9px', backgroundColor: 'var(--brand)', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: '700' },
  completedBadge: { display: 'inline-block', marginTop: '8px', padding: '5px 8px', borderRadius: '6px', backgroundColor: 'var(--green-soft)', color: 'var(--green-text)', fontSize: '12px', fontWeight: '700' },
  actions: { display: 'flex', gap: '8px', marginTop: '14px', flexWrap: 'wrap' },
  detailBtn: { flex: '1 1 100%', padding: '9px', backgroundColor: '#e0f2fe', color: '#075985', border: '1px solid #bae6fd', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '13px' },
  cartAddBtn: { flex: 1, padding: '9px', backgroundColor: '#0f766e', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '13px' },
  editBtn: { flex: 1, padding: '9px', backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '5px 10px 5px 10px', cursor: 'pointer', fontWeight: '700', fontSize: '13px' },
  deleteBtn: { flex: 1, padding: '9px', backgroundColor: '#dc2626', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '13px' },
  buyBtn: { flex: 1, padding: '9px', backgroundColor: 'var(--brand)', color: '#fff', border: 'none', borderRadius: '5px 10px 5px 10px', cursor: 'pointer', fontWeight: '700', fontSize: '13px' },
  cancelReserveBtn: { flex: 1, padding: '9px', backgroundColor: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '5px 10px 5px 10px', cursor: 'pointer', fontWeight: '700', fontSize: '13px' },
  disabledBtn: { flex: 1, padding: '9px', backgroundColor: '#94a3b8', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'not-allowed', fontWeight: '700', fontSize: '13px' },
  modalBackdrop: { position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '18px', backgroundColor: 'rgba(15, 23, 42, 0.62)' },
  modal: { position: 'relative', width: 'min(640px, 100%)', maxHeight: '90vh', overflowY: 'auto', boxSizing: 'border-box', padding: '26px', borderRadius: '14px', backgroundColor: 'var(--surface)', color: 'var(--text-primary)', boxShadow: '0 20px 60px rgba(0,0,0,0.25)' },
  modalClose: { position: 'absolute', top: '12px', right: '14px', width: '34px', height: '34px', border: 'none', borderRadius: '50%', backgroundColor: 'var(--surface-soft)', color: 'var(--text-primary)', fontSize: '24px', cursor: 'pointer' },
  modalTitle: { margin: '0 42px 14px 0', fontSize: '23px' },
  detailImage: { display: 'block', maxWidth: '100%', maxHeight: '260px', margin: '0 auto 16px', objectFit: 'contain', borderRadius: '8px' },
  divider: { border: 0, borderTop: '1px solid var(--border)', margin: '20px 0' },
  reviewList: { display: 'grid', gap: '10px' },
  review: { display: 'grid', gridTemplateColumns: '1fr auto', gap: '6px 12px', padding: '12px', border: '1px solid var(--border)', borderRadius: '8px', backgroundColor: 'var(--surface-soft)' },
  reviewForm: { display: 'grid', gap: '10px', marginTop: '20px' },
  contactSection: { display: 'grid', gap: '8px', margin: '14px 0', padding: '12px', border: '1px solid var(--border)', borderRadius: '8px', backgroundColor: 'var(--surface-soft)' },
  contactHeading: { margin: 0, fontSize: '15px', color: 'var(--text-primary)' },
  contactList: { display: 'grid', gap: '8px' },
  contactPerson: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' },
  contactError: { margin: 0, color: 'var(--red-text)', fontSize: '13px' },
  whatsAppLink: { display: 'inline-flex', alignItems: 'center', gap: '7px', width: 'fit-content', padding: '7px 10px', borderRadius: '7px', backgroundColor: '#16a34a', color: '#fff', fontSize: '13px', fontWeight: '700', textDecoration: 'none' },
  fieldLabel: { display: 'grid', gap: '6px', color: 'var(--text-primary)', fontWeight: '600', fontSize: '13px' },
  mutedText: { color: 'var(--text-secondary)', fontSize: '13px' },
  cartList: { display: 'grid', gap: '10px' },
  cartRow: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', padding: '12px', border: '1px solid var(--border)', borderRadius: '8px', backgroundColor: 'var(--surface-soft)' },
  quantityControls: { display: 'flex', alignItems: 'center', gap: '8px' },
  cartReserveBtn: { padding: '7px 10px', border: 'none', borderRadius: '6px', backgroundColor: 'var(--brand)', color: '#fff', cursor: 'pointer', fontWeight: '700', whiteSpace: 'nowrap' },
  cartReserveDisabledBtn: { padding: '7px 10px', border: 'none', borderRadius: '6px', backgroundColor: '#94a3b8', color: '#fff', cursor: 'not-allowed', fontWeight: '700', whiteSpace: 'nowrap' },
  removeCartBtn: { padding: '6px 9px', border: 'none', borderRadius: '6px', backgroundColor: 'var(--red-soft)', color: 'var(--red-text)', cursor: 'pointer' },
  stockWarning: { display: 'block', color: 'var(--red-text)', fontSize: '12px' },
  cartTotal: { marginTop: '16px', textAlign: 'right', fontSize: '18px', fontWeight: '800' }
};