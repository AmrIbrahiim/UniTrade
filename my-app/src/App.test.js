import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';

const marketplaceItem = {
  _id: 'item-1',
  title: 'Intro to Physics',
  price: 120,
  quantity: 2,
  category: 'Textbooks',
  condition: 'Good',
  description: 'First-year course book',
  sellerEmail: 'seller@university.edu',
  reviews: [{
    reviewerEmail: 'reviewer@university.edu',
    reviewerName: 'Campus Student',
    rating: 5,
    comment: 'Very useful'
  }]
};

beforeEach(() => {
  localStorage.clear();
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ success: true, items: [marketplaceItem] })
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('shows marketplace listings, item details, reviews, and cart selection', async () => {
  render(<App />);

  expect(await screen.findByText('Intro to Physics')).toBeInTheDocument();
  expect(screen.getByLabelText('Marketplace overview')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'View Details' }));
  expect(screen.getByRole('dialog')).toHaveTextContent('Reviews (1)');
  expect(screen.getByText('Very useful')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Close details' }));
  fireEvent.click(screen.getByRole('button', { name: 'Add to Cart' }));
  fireEvent.click(screen.getByRole('button', { name: 'Review Cart (1)' }));
  expect(screen.getByRole('dialog')).toHaveTextContent('Intro to Physics');
  expect(screen.getByText('Estimated total: 120 EGP')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
  await waitFor(() => expect(screen.getByText(/your cart is empty/i)).toBeInTheDocument());
});

test('reserves one copy from the cart and keeps any remaining quantity in the cart', async () => {
  const buyerEmail = 'buyer@university.edu';
  localStorage.setItem('user', JSON.stringify({
    email: buyerEmail,
    fullName: 'Campus Buyer',
    token: 'buyer-token'
  }));
  let isReserved = false;
  global.fetch = jest.fn((url) => {
    if (url === 'http://localhost:5000/api/orders/reserve') {
      isReserved = true;
      return Promise.resolve({ ok: true, json: async () => ({ success: true }) });
    }
    return Promise.resolve({
      ok: true,
      json: async () => ({
        success: true,
        items: [{
          ...marketplaceItem,
          quantity: isReserved ? 1 : 2,
          requests: isReserved ? [{ buyerEmail, status: 'pending' }] : []
        }]
      })
    });
  });

  render(<App />);
  const addToCartButton = await screen.findByRole('button', { name: 'Add to Cart' });
  fireEvent.click(addToCartButton);
  fireEvent.click(addToCartButton);
  fireEvent.click(screen.getByRole('button', { name: 'Review Cart (2)' }));
  fireEvent.click(screen.getByRole('button', { name: 'Reserve 1' }));

  await waitFor(() => {
    expect(screen.getByRole('button', { name: 'Review Cart (1)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '1 copy reserved' })).toBeDisabled();
  });
  expect(global.fetch).toHaveBeenCalledWith(
    'http://localhost:5000/api/orders/reserve',
    expect.objectContaining({
      method: 'POST',
      headers: expect.objectContaining({ Authorization: 'Bearer buyer-token' }),
      body: JSON.stringify({ itemId: 'item-1', buyerEmail })
    })
  );
});

test('switches and remembers the selected color theme', async () => {
  render(<App />);
  expect(await screen.findByText('Intro to Physics')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }));

  expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeInTheDocument();
  expect(localStorage.getItem('unitrade-theme')).toBe('dark');
});

test('calculates profile statistics from the signed-in user listings', async () => {
  const userEmail = 'seller@university.edu';
  localStorage.setItem('user', JSON.stringify({
    email: userEmail,
    fullName: 'Campus Seller',
    studentId: '123456'
  }));
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      success: true,
      items: [{
        ...marketplaceItem,
        sellerEmail: userEmail,
        quantity: 3,
        requests: [
          { buyerEmail: 'buyer@university.edu', status: 'completed' },
          { buyerEmail: 'another@university.edu', status: 'pending' }
        ],
        reviews: [
          { reviewerEmail: 'one@university.edu', rating: 5 },
          { reviewerEmail: 'two@university.edu', rating: 4 }
        ]
      }]
    })
  });

  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Profile' }));

  await waitFor(() => {
    expect(screen.getByText('Active Listings').previousSibling).toHaveTextContent('1');
    expect(screen.getByText('Completed Exchanges').previousSibling).toHaveTextContent('1');
    expect(screen.getByText('Seller Rating').previousSibling).toHaveTextContent('4.5 / 5');
  });
});

test('marks a seller request as completed and refreshes the listing', async () => {
  const userEmail = 'seller@university.edu';
  localStorage.setItem('user', JSON.stringify({
    email: userEmail,
    fullName: 'Campus Seller',
    studentId: '123456'
  }));
  let items = [{
    ...marketplaceItem,
    sellerEmail: userEmail,
    requests: [{ buyerEmail: 'buyer@university.edu', sellerReply: 'Library entrance', status: 'pending' }]
  }];
  global.fetch = jest.fn((url, options = {}) => {
    if (options.method === 'PUT') {
      const updates = JSON.parse(options.body);
      items = items.map((item) => ({ ...item, ...updates }));
      return Promise.resolve({ ok: true, json: async () => ({ success: true, item: items[0] }) });
    }
    return Promise.resolve({ ok: true, json: async () => ({ success: true, items }) });
  });

  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'Mark exchange complete' }));

  expect(await screen.findByText('Exchange completed')).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith(
    'http://localhost:5000/api/items/item-1',
    expect.objectContaining({
      method: 'PUT',
      body: expect.stringContaining('"status":"completed"')
    })
  );
});

test('creates an order when a signed-in student reserves an item', async () => {
  localStorage.setItem('user', JSON.stringify({
    email: 'buyer@university.edu',
    fullName: 'Campus Buyer',
    studentId: '654321',
    token: 'buyer-token'
  }));
  global.fetch = jest.fn((url) => {
    if (url === 'http://localhost:5000/api/orders/reserve') {
      return Promise.resolve({ ok: true, json: async () => ({ success: true, order: { _id: 'order-1' } }) });
    }
    return Promise.resolve({
      ok: true,
      json: async () => ({ success: true, items: [marketplaceItem] })
    });
  });

  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'Request a Copy' }));

  await waitFor(() => {
    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:5000/api/orders/reserve',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ Authorization: 'Bearer buyer-token' }),
        body: JSON.stringify({ itemId: 'item-1', buyerEmail: 'buyer@university.edu' })
      })
    );
  });
});

test('allows an admin to manage listings owned by other users', async () => {
  localStorage.setItem('user', JSON.stringify({
    email: 'admin@university.edu',
    fullName: 'Campus Admin',
    role: 'admin',
    token: 'admin-token'
  }));
  let items = [marketplaceItem];
  global.fetch = jest.fn((url, options = {}) => {
    if (options.method === 'PUT') {
      const updates = JSON.parse(options.body);
      items = items.map((item) => ({ ...item, ...updates }));
      return Promise.resolve({ ok: true, json: async () => ({ success: true, item: items[0] }) });
    }
    return Promise.resolve({ ok: true, json: async () => ({ success: true, items }) });
  });

  render(<App />);

  expect(await screen.findByRole('button', { name: 'Edit' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Manage Listings' }));
  expect(screen.getByText('Intro to Physics')).toBeInTheDocument();
  jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
  fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

  await waitFor(() => {
    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:5000/api/items/item-1',
      expect.objectContaining({
        method: 'PUT',
        headers: expect.objectContaining({ Authorization: 'Bearer admin-token' }),
        body: expect.stringContaining('"sellerEmail":"seller@university.edu"')
      })
    );
  });
});

test('shows the seller WhatsApp link to a signed-in buyer in item details', async () => {
  localStorage.setItem('user', JSON.stringify({
    email: 'buyer@university.edu',
    fullName: 'Campus Buyer',
    token: 'buyer-token'
  }));
  global.fetch = jest.fn((url) => {
    if (url.endsWith('/contacts')) {
      return Promise.resolve({
        ok: true,
        json: async () => ({
          success: true,
          seller: { fullName: 'Campus Seller', whatsappNumber: '+201012345678' },
          buyers: []
        })
      });
    }
    return Promise.resolve({ ok: true, json: async () => ({ success: true, items: [marketplaceItem] }) });
  });

  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'View Details' }));

  const contactLink = await screen.findByRole('link', { name: 'Message Campus Seller on WhatsApp' });
  expect(contactLink).toHaveAttribute('href', expect.stringContaining('https://wa.me/201012345678'));
  expect(contactLink).toHaveAttribute('target', '_blank');
});

test('shows a reserving buyer WhatsApp link to the seller in item details', async () => {
  localStorage.setItem('user', JSON.stringify({
    email: marketplaceItem.sellerEmail,
    fullName: 'Campus Seller',
    token: 'seller-token'
  }));
  global.fetch = jest.fn((url) => {
    if (url.endsWith('/contacts')) {
      return Promise.resolve({
        ok: true,
        json: async () => ({
          success: true,
          seller: null,
          buyers: [{
            email: 'buyer@university.edu',
            fullName: 'Campus Buyer',
            whatsappNumber: '+201012345678'
          }]
        })
      });
    }
    return Promise.resolve({
      ok: true,
      json: async () => ({
        success: true,
        items: [{
          ...marketplaceItem,
          requests: [{ buyerEmail: 'buyer@university.edu', status: 'pending' }]
        }]
      })
    });
  });

  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'View Details' }));

  expect(await screen.findByRole('link', { name: 'Message Campus Buyer on WhatsApp' }))
    .toHaveAttribute('href', expect.stringContaining('https://wa.me/201012345678'));
});

test('saves an optional WhatsApp number from the profile', async () => {
  localStorage.setItem('user', JSON.stringify({
    email: 'buyer@university.edu',
    fullName: 'Campus Buyer',
    token: 'buyer-token'
  }));
  global.fetch = jest.fn((url) => {
    if (url === 'http://localhost:5000/api/profile') {
      return Promise.resolve({
        ok: true,
        json: async () => ({ success: true, user: { whatsappNumber: '+201012345678' } })
      });
    }
    return Promise.resolve({ ok: true, json: async () => ({ success: true, items: [marketplaceItem] }) });
  });

  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Profile' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Edit Profile' }));
  fireEvent.change(screen.getByPlaceholderText('+201012345678'), { target: { value: '+201012345678' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

  await waitFor(() => {
    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:5000/api/profile',
      expect.objectContaining({
        method: 'PUT',
        headers: expect.objectContaining({ Authorization: 'Bearer buyer-token' })
      })
    );
    expect(JSON.parse(localStorage.getItem('user')).whatsappNumber).toBe('+201012345678');
  });
});

test('shows buyer and seller order history with each reservation status', async () => {
  const buyerEmail = 'buyer@university.edu';
  localStorage.setItem('user', JSON.stringify({
    email: buyerEmail,
    fullName: 'Campus Buyer',
    token: 'buyer-token'
  }));
  const orders = [
    {
      _id: 'order-pending',
      itemTitle: 'Physics Book',
      itemPrice: 120,
      buyerName: 'Campus Buyer',
      buyerEmail,
      sellerName: 'Campus Seller',
      sellerEmail: 'seller@university.edu',
      status: 'pending',
      createdAt: '2026-01-10T10:00:00.000Z'
    },
    {
      _id: 'order-completed',
      itemTitle: 'Desk Lamp',
      itemPrice: 80,
      buyerName: 'Another Buyer',
      buyerEmail: 'another@university.edu',
      sellerName: 'Campus Buyer',
      sellerEmail: buyerEmail,
      status: 'completed',
      createdAt: '2026-01-09T10:00:00.000Z'
    },
    {
      _id: 'order-cancelled',
      itemTitle: 'Notebook',
      itemPrice: 25,
      buyerName: 'Campus Buyer',
      buyerEmail,
      sellerName: 'Campus Seller',
      sellerEmail: 'seller@university.edu',
      status: 'cancelled',
      createdAt: '2026-01-08T10:00:00.000Z'
    },
    {
      _id: 'order-declined',
      itemTitle: 'Calculator',
      itemPrice: 150,
      buyerName: 'Another Buyer',
      buyerEmail: 'another@university.edu',
      sellerName: 'Campus Buyer',
      sellerEmail: buyerEmail,
      status: 'declined',
      createdAt: '2026-01-07T10:00:00.000Z'
    }
  ];
  global.fetch = jest.fn((url) => {
    if (url === 'http://localhost:5000/api/orders/mine') {
      return Promise.resolve({ ok: true, json: async () => ({ success: true, orders }) });
    }
    return Promise.resolve({ ok: true, json: async () => ({ success: true, items: [marketplaceItem] }) });
  });

  render(<App />);
  expect(await screen.findByText('Intro to Physics')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Orders' }));

  expect(await screen.findByRole('heading', { name: 'Your order history' })).toBeInTheDocument();
  expect(await screen.findByText('Physics Book')).toBeInTheDocument();
  expect(screen.getByText('Desk Lamp')).toBeInTheDocument();
  expect(screen.getByText('Pending')).toBeInTheDocument();
  expect(screen.getByText('Completed')).toBeInTheDocument();
  expect(screen.getByText('Cancelled')).toBeInTheDocument();
  expect(screen.getByText('Declined')).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith(
    'http://localhost:5000/api/orders/mine',
    { headers: { Authorization: 'Bearer buyer-token' } }
  );
});
