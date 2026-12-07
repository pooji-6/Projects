import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';

const mockFirebase = { firebaseConfigured: true };
const mockRegisterAccount = jest.fn();
const mockLoginAccount = jest.fn();
const mockLogoutAccount = jest.fn();
const mockWatchAuth = jest.fn();
const mockWatchEquipment = jest.fn();
const mockWatchBookings = jest.fn();
const mockCreateEquipmentListing = jest.fn();
const mockCreateBooking = jest.fn();
let mockEquipmentListener;

jest.mock('./firebase', () => ({
  get firebaseConfigured() {
    return mockFirebase.firebaseConfigured;
  },
  registerAccount: (...args) => mockRegisterAccount(...args),
  loginAccount: (...args) => mockLoginAccount(...args),
  logoutAccount: (...args) => mockLogoutAccount(...args),
  watchAuth: (...args) => mockWatchAuth(...args),
  watchEquipment: (...args) => mockWatchEquipment(...args),
  watchBookings: (...args) => mockWatchBookings(...args),
  createEquipmentListing: (...args) => mockCreateEquipmentListing(...args),
  createBooking: (...args) => mockCreateBooking(...args),
}));

beforeEach(() => {
  mockFirebase.firebaseConfigured = true;
  mockEquipmentListener = null;
  mockRegisterAccount.mockReset();
  mockLoginAccount.mockReset();
  mockLogoutAccount.mockReset();
  mockWatchAuth.mockReset();
  mockWatchEquipment.mockReset();
  mockWatchBookings.mockReset();
  mockCreateEquipmentListing.mockReset();
  mockCreateBooking.mockReset();
  global.fetch = jest.fn();
  window.scrollTo = jest.fn();
  mockRegisterAccount.mockImplementation(({ name, email, role }) => (
    Promise.resolve({ uid: 'user-1', name, email, role })
  ));
  mockLoginAccount.mockImplementation(({ email, role }) => (
    Promise.resolve({ uid: 'user-1', name: 'Ravi Patel', email, role })
  ));
  mockLogoutAccount.mockResolvedValue();
  mockWatchAuth.mockReturnValue(jest.fn());
  mockWatchEquipment.mockImplementation((onItems) => {
    mockEquipmentListener = onItems;
    onItems([]);
    return jest.fn();
  });
  mockWatchBookings.mockImplementation((uid, onItems) => {
    onItems([]);
    return jest.fn();
  });
  mockCreateEquipmentListing.mockImplementation(async (item) => {
    mockEquipmentListener([{ ...item, id: 'listing-1' }]);
  });
  mockCreateBooking.mockResolvedValue();
});

test('creates an owner account, adds a Firestore listing, and checks role-specific sign-in', async () => {
  render(<App />);

  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  fireEvent.click(screen.getByRole('button', { name: 'Create an account' }));
  fireEvent.click(screen.getByRole('button', { name: /Equipment owner/ }));
  fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Ravi Patel' } });
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'ravi@example.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secure-pass-123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create owner account' }));

  await screen.findByRole('heading', { name: 'My equipment' });
  expect(mockRegisterAccount).toHaveBeenCalledWith({
    name: 'Ravi Patel',
    email: 'ravi@example.com',
    password: 'secure-pass-123',
    role: 'owner',
  });

  fireEvent.click(screen.getByRole('button', { name: 'Add equipment' }));
  fireEvent.change(screen.getByLabelText('Equipment name'), { target: { value: 'Ravi tractor' } });
  fireEvent.change(screen.getByLabelText('Daily rate (₹)'), { target: { value: '1500' } });
  fireEvent.change(screen.getByLabelText('Location'), { target: { value: 'Pune' } });
  fireEvent.change(screen.getByLabelText('Equipment image URL'), { target: { value: 'https://example.com/tractor.jpg' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add listing' }));
  expect(await screen.findByRole('status')).toHaveTextContent('Your equipment listing has been added.');
  expect(mockCreateEquipmentListing).toHaveBeenCalledWith(expect.objectContaining({
    name: 'Ravi tractor',
    ownerUid: 'user-1',
    image: 'https://example.com/tractor.jpg',
  }));
  expect(screen.getByRole('heading', { name: 'Ravi tractor' })).toBeInTheDocument();

  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    await Promise.resolve();
  });
  await screen.findByRole('button', { name: 'Sign in as farmer' });
  fireEvent.click(screen.getByRole('button', { name: /Farmer/ }));
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'ravi@example.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secure-pass-123' } });
  mockLoginAccount.mockRejectedValueOnce(new Error('No farmer account matches that email and password.'));
  fireEvent.click(screen.getByRole('button', { name: 'Sign in as farmer' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('No farmer account matches');

  fireEvent.click(screen.getByRole('button', { name: /Equipment owner/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Sign in as owner' }));
  await waitFor(() => expect(screen.getByRole('heading', { name: 'My equipment' })).toBeInTheDocument());
});

test('a farmer is routed to owner sign-in instead of the equipment listing page', async () => {
  render(<App />);

  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  fireEvent.click(screen.getByRole('button', { name: 'Create an account' }));
  fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Mina Farmer' } });
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'mina@example.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secure-pass-123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create farmer account' }));

  await screen.findByPlaceholderText('Search equipment, category, or location');
  fireEvent.click(screen.getByRole('button', { name: 'My equipment' }));

  expect(await screen.findByRole('button', { name: 'Sign in as owner' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Add equipment' })).not.toBeInTheDocument();
});

test('a farmer booking request is written with the signed-in farmer and listing identifiers', async () => {
  mockWatchEquipment.mockImplementation((onItems) => {
    mockEquipmentListener = onItems;
    onItems([{
      id: 'equipment-1',
      name: 'Demo tractor',
      category: 'Tractor',
      location: 'Pune',
      price: 1200,
      owner: 'Ravi Patel',
      ownerUid: 'owner-1',
      condition: 'Good',
      image: 'https://example.com/tractor.jpg',
    }]);
    return jest.fn();
  });
  render(<App />);

  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  fireEvent.click(screen.getByRole('button', { name: 'Create an account' }));
  fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Mina Farmer' } });
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'mina@example.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secure-pass-123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create farmer account' }));

  fireEvent.click(await screen.findByRole('button', { name: 'Request booking' }));
  expect(await screen.findByRole('status')).toHaveTextContent('Request sent for Demo tractor');
  expect(mockCreateBooking).toHaveBeenCalledWith({
    equipmentId: 'equipment-1',
    equipment: 'Demo tractor',
    owner: 'Ravi Patel',
    ownerUid: 'owner-1',
    location: 'Pune',
    dates: 'Dates to be arranged',
    total: 1200,
    status: 'Pending',
    farmerUid: 'user-1',
  });
});

test('does not enable account creation when Firebase is not configured', async () => {
  mockFirebase.firebaseConfigured = false;
  mockRegisterAccount.mockRejectedValue(new Error('Firebase is not configured. Add the REACT_APP_FIREBASE_* values from your Firebase web app to .env and restart the app.'));
  render(<App />);

  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  fireEvent.click(screen.getByRole('button', { name: 'Create an account' }));
  fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Mina Farmer' } });
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'mina@example.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secure-pass-123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create farmer account' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Firebase is not configured');
  expect(screen.getByText(/Firebase is not configured. Add your Firebase web app settings/)).toBeInTheDocument();
});

test('gets and displays an AI crop plan using the farm details', async () => {
  const advice = {
    crop: 'Wheat',
    summary: 'Prepare a well-drained seedbed and plan sowing around local conditions.',
    stages: [{
      stage: 'Land preparation',
      equipment: 'Tractor and cultivator',
      purpose: 'Prepare and level the seedbed.',
      priority: 'Essential',
    }],
    seasonalNotes: ['Check sowing dates with your local agriculture office.'],
  };
  global.fetch.mockResolvedValue({
    ok: true,
    json: async () => advice,
  });
  render(<App />);

  fireEvent.click(screen.getByRole('button', { name: 'Crop advisor' }));
  fireEvent.change(screen.getByLabelText('What are you growing?'), { target: { value: 'Wheat' } });
  fireEvent.change(screen.getByLabelText('Farm location'), { target: { value: 'Nashik, Maharashtra' } });
  fireEvent.change(screen.getByLabelText('Soil type'), { target: { value: 'Black soil' } });
  fireEvent.click(screen.getByRole('button', { name: /Get AI crop plan/ }));

  expect(await screen.findByRole('heading', { name: 'Wheat season' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Tractor and cultivator' })).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith('/api/crop-advice', expect.objectContaining({
    method: 'POST',
    body: expect.stringContaining('"location":"Nashik, Maharashtra"'),
  }));
});

test('shows API setup errors instead of falling back to a static crop checklist', async () => {
  global.fetch.mockResolvedValue({
    ok: false,
    json: async () => ({ error: 'AI is not configured.' }),
  });
  render(<App />);

  fireEvent.click(screen.getByRole('button', { name: 'Crop advisor' }));
  fireEvent.change(screen.getByLabelText('What are you growing?'), { target: { value: 'Cotton' } });
  fireEvent.change(screen.getByLabelText('Farm location'), { target: { value: 'Pune, Maharashtra' } });
  fireEvent.click(screen.getByRole('button', { name: /Get AI crop plan/ }));

  expect(await screen.findByRole('alert')).toHaveTextContent('AI is not configured.');
});
