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
