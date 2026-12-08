import React, { useEffect, useState } from 'react';
import { API_URL } from './api';

const statusStyles = {
  pending: { backgroundColor: 'var(--yellow-soft)', color: 'var(--yellow-text)' },
  completed: { backgroundColor: 'var(--green-soft)', color: 'var(--green-text)' },
  cancelled: { backgroundColor: 'var(--red-soft)', color: 'var(--red-text)' },
  declined: { backgroundColor: 'var(--red-soft)', color: 'var(--red-text)' }
};

export default function Orders({ onNavigate }) {
  const savedUser = JSON.parse(localStorage.getItem('user')) || {};
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;

    const loadOrders = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(`${API_URL}/api/orders/mine`, {
          headers: { Authorization: `Bearer ${savedUser.token || ''}` }
        });
        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.message || 'Unable to load your order history.');
        }
        if (!Array.isArray(data.orders)) {
          throw new Error('The order history response was invalid.');
        }
        if (active) setOrders(data.orders);
      } catch (requestError) {
        console.error('Unable to load order history:', requestError);
        if (active) setError(requestError.message || 'Unable to load your order history.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadOrders();
    return () => { active = false; };
  }, [savedUser.token, retryCount]);

  const normalizedSearch = search.trim().toLowerCase();
  const filteredOrders = orders.filter((order) => [
    order.itemTitle,
    order.buyerName,
    order.buyerEmail,
    order.sellerName,
    order.sellerEmail,
    order.status
  ].some((value) => String(value || '').toLowerCase().includes(normalizedSearch)));

  return (
    <section style={styles.page} aria-labelledby="orders-title">
      <header style={styles.header}>
        <div>
          <span style={styles.kicker}>THE CAMPUS CIRCULAR · YOUR EXCHANGE LEDGER</span>
          <h1 id="orders-title" style={styles.title}>Your order history</h1>
          <p style={styles.subtitle}>Track reservations you made as a buyer and requests received as a seller.</p>
        </div>
        <input
          type="search"
          aria-label="Search order history"
          placeholder="Search orders..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          style={styles.search}
        />
      </header>

      {loading && <p role="status" style={styles.message}>Loading your orders...</p>}
      {error && (
        <div role="alert" style={styles.error}>
          <span>{error}</span>
          <button type="button" onClick={() => setRetryCount((count) => count + 1)} style={styles.retryButton}>
            Try again
          </button>
        </div>
      )}
      {!loading && !error && filteredOrders.length === 0 && (
        <div style={styles.emptyState}>
          <h2>{orders.length ? 'No matching orders' : 'No orders yet'}</h2>
          <p>
            {orders.length
              ? 'Try another search term.'
              : 'Reservations you make or receive will appear here with their latest status.'}
          </p>
          {!orders.length && (
            <button type="button" onClick={() => onNavigate('marketplace')} style={styles.primaryButton}>
              Browse marketplace
            </button>
          )}
        </div>
      )}
      {!loading && !error && filteredOrders.length > 0 && (
        <div style={styles.grid}>
          {filteredOrders.map((order) => {
            const isBuyer = order.buyerEmail === savedUser.email;
            const otherParty = isBuyer
              ? { label: 'Seller', name: order.sellerName, email: order.sellerEmail }
              : { label: 'Buyer', name: order.buyerName, email: order.buyerEmail };
            const status = String(order.status || 'unknown');
            const orderDate = new Date(order.createdAt);

            return (
              <article key={order._id} style={styles.card}>
                <div style={styles.cardTop}>
                  <span style={styles.roleBadge}>{isBuyer ? 'You reserved' : 'Reservation received'}</span>
                  <span style={{ ...styles.statusBadge, ...statusStyles[status] }}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </span>
                </div>
                <h2 style={styles.itemTitle}>{order.itemTitle}</h2>
                <p style={styles.price}>{order.itemPrice} EGP</p>
                <p style={styles.party}>
                  {otherParty.label}: <strong>{otherParty.name}</strong>
                  <br />
                  <span>{otherParty.email}</span>
                </p>
                <time dateTime={order.createdAt} style={styles.date}>
                  Reserved {orderDate.toLocaleString()}
                </time>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

const styles = {
  page: { maxWidth: '1120px', margin: '0 auto', padding: '36px 22px 56px', color: 'var(--text-primary)' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'end', flexWrap: 'wrap', gap: '18px', marginBottom: '28px' },
  kicker: { color: 'var(--accent)', fontSize: '11px', fontWeight: '800', letterSpacing: '0.12em' },
  title: { margin: '8px 0 6px', fontSize: 'clamp(28px, 5vw, 40px)', letterSpacing: '-0.04em' },
  subtitle: { margin: 0, color: 'var(--text-secondary)', fontSize: '14px' },
  search: { width: 'min(320px, 100%)', padding: '11px 14px', border: '1px solid var(--border-strong)', borderRadius: '9px', backgroundColor: 'var(--surface)', color: 'var(--text-primary)', fontSize: '14px' },
  message: { color: 'var(--text-secondary)' },
  error: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', padding: '14px', border: '1px solid var(--red-soft)', borderRadius: '10px', backgroundColor: 'var(--red-soft)', color: 'var(--red-text)' },
  retryButton: { padding: '8px 12px', border: '1px solid currentColor', borderRadius: '7px', backgroundColor: 'transparent', color: 'inherit', fontWeight: '700', cursor: 'pointer' },
  emptyState: { padding: '38px 20px', textAlign: 'center', border: '1px dashed var(--border-strong)', borderRadius: '14px', backgroundColor: 'var(--surface)', color: 'var(--text-secondary)' },
  primaryButton: { marginTop: '10px', padding: '10px 16px', border: 0, borderRadius: '6px 12px 6px 12px', backgroundColor: 'var(--brand)', color: '#fff', fontWeight: '700', cursor: 'pointer' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' },
  card: { padding: '18px', border: '1px solid var(--border)', borderTop: '3px solid var(--brand)', borderRadius: '6px 16px 6px 16px', backgroundColor: 'var(--surface)', boxShadow: 'var(--shadow)' },
  cardTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' },
  roleBadge: { color: 'var(--blue-text)', backgroundColor: 'var(--blue-soft)', padding: '5px 9px', borderRadius: '999px', fontSize: '11px', fontWeight: '700' },
  statusBadge: { padding: '5px 9px', borderRadius: '6px', backgroundColor: 'var(--surface-soft)', color: 'var(--text-secondary)', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase' },
  itemTitle: { margin: '16px 0 4px', fontSize: '19px', color: 'var(--text-primary)' },
  price: { margin: '0 0 12px', color: 'var(--green-text)', fontWeight: '800' },
  party: { margin: 0, paddingTop: '12px', borderTop: '1px solid var(--border)', color: 'var(--text-secondary)', fontSize: '13px', lineHeight: 1.6 },
  date: { display: 'block', marginTop: '16px', color: 'var(--text-secondary)', fontSize: '12px' }
};
