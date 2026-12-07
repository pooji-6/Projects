import React, { useEffect, useState } from 'react';
import './App.css';
import {
  createBooking,
  createEquipmentListing,
  firebaseConfigured,
  loginAccount,
  logoutAccount,
  registerAccount,
  watchAuth,
  watchBookings,
  watchEquipment,
} from './firebase';

const starterEquipment = [
  {
    id: 1,
    name: 'Mahindra 575 DI Tractor',
    category: 'Tractor',
    location: 'Nashik, Maharashtra',
    price: 1800,
    owner: 'Suresh Patil',
    condition: 'Excellent',
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSXswyi7XXQmGfhSvKxlpAiPbIdSef5pVYpORxRw_jECw&s=10',
  },
  {
    id: 2,
    name: 'John Deere Combine Harvester',
    category: 'Harvester',
    location: 'Sangli, Maharashtra',
    price: 6400,
    owner: 'Kavita Jadhav',
    condition: 'Good',
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRkEw69jdirpH6DlSKEe5eunWmCKf-KBt-62iyd-euiSQ&s=10',
  },
  {
    id: 3,
    name: 'Precision Seed Drill',
    category: 'Seeder',
    location: 'Pune, Maharashtra',
    price: 950,
    owner: 'Rahul Deshmukh',
    condition: 'Excellent',
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQAPUMh4UHFl9UpwNWlGfeSpdgoJsYngtfPpYz_n_n0Dg&s=10',
  },
];

const navigation = [
  ['Marketplace', 'marketplace'],
  ['Crop advisor', 'advisor'],
  ['My bookings', 'bookings'],
  ['My equipment', 'equipment'],
];

function App() {
  const [page, setPage] = useState('home');
  const [user, setUser] = useState(null);
  const [authRole, setAuthRole] = useState('farmer');
  const [equipment, setEquipment] = useState(firebaseConfigured ? [] : starterEquipment);
  const [bookings, setBookings] = useState([]);
  const [query, setQuery] = useState('');
  const [crop, setCrop] = useState('');
  const [farmLocation, setFarmLocation] = useState('');
  const [soilType, setSoilType] = useState('');
  const [fieldSize, setFieldSize] = useState('');
  const [season, setSeason] = useState('');
  const [irrigation, setIrrigation] = useState('');
  const [advisedCrop, setAdvisedCrop] = useState(null);
  const [isAdvisorLoading, setIsAdvisorLoading] = useState(false);
  const [advisorError, setAdvisorError] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [notice, setNotice] = useState('');
  const [dataError, setDataError] = useState('');

  useEffect(() => {
    if (!firebaseConfigured) return undefined;
    return watchAuth((account) => {
      setUser(account);
      setDataError('');
    }, (error) => setDataError(error.message || 'Could not load your account.'));
  }, []);

  useEffect(() => {
    if (!firebaseConfigured) return undefined;
    return watchEquipment(setEquipment, (error) => setDataError(error.message || 'Could not load equipment.'));
  }, []);

  useEffect(() => {
    if (!user || user.role !== 'farmer' || !firebaseConfigured) {
      setBookings([]);
      return undefined;
    }
    return watchBookings(user.uid, setBookings, (error) => setDataError(error.message || 'Could not load your bookings.'));
  }, [user]);

  const openPage = (nextPage) => {
    if (nextPage === 'equipment' && user?.role !== 'owner') {
      setAuthRole('owner');
      setPage('auth');
    } else if (nextPage === 'bookings' && user?.role !== 'farmer') {
      setAuthRole('farmer');
      setPage('auth');
    } else {
      setPage(nextPage);
    }
    setNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const visibleEquipment = equipment.filter((item) => {
    const searchText = `${item.name} ${item.category} ${item.location}`.toLowerCase();
    return searchText.includes(query.toLowerCase());
  });

  const requestBooking = async (item) => {
    if (!user || user.role !== 'farmer') {
      setAuthRole('farmer');
      setPage('auth');
      return;
    }
    try {
      await createBooking({
        equipmentId: item.id,
        equipment: item.name,
        owner: item.owner,
        ownerUid: item.ownerUid,
        location: item.location,
        dates: 'Dates to be arranged',
        total: item.price,
        status: 'Pending',
        farmerUid: user.uid,
      });
      setNotice(`Request sent for ${item.name}`);
    } catch (error) {
      setNotice(error.message || 'Could not send the booking request.');
    }
  };

  const addEquipment = async (event) => {
    event.preventDefault();
    if (user?.role !== 'owner') {
      setShowAddForm(false);
      setNotice('Only equipment owners can add listings.');
      return;
    }
    const formData = new FormData(event.currentTarget);
    const image = String(formData.get('image') || '').trim();
    let imageUrl;
    try {
      imageUrl = new URL(image);
    } catch (error) {
      setNotice('Enter a valid direct image URL to add this listing.');
      return;
    }
    if (!['http:', 'https:'].includes(imageUrl.protocol)) {
      setNotice('Image URLs must start with http:// or https://.');
      return;
    }
    const newItem = {
      name: formData.get('name'),
      category: formData.get('category'),
      location: formData.get('location'),
      price: Number(formData.get('price')),
      owner: user.name || user.email,
      ownerEmail: user.email,
      ownerUid: user.uid,
      condition: 'Good',
      image: imageUrl.href,
    };
    try {
      await createEquipmentListing(newItem);
      setShowAddForm(false);
      setNotice('Your equipment listing has been added.');
    } catch (error) {
      setNotice(error.message || 'Could not add your equipment listing.');
    }
  };

  const signOut = async () => {
    try {
      await logoutAccount();
      setUser(null);
      setPage('auth');
    } catch (error) {
      setDataError(error.message || 'Could not sign out.');
    }
  };

  const getRecommendations = async (event) => {
    event.preventDefault();
    setAdvisedCrop(null);
    setAdvisorError('');
    setIsAdvisorLoading(true);
    try {
      const response = await fetch('/api/crop-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          crop: crop.trim(),
          location: farmLocation.trim(),
          soilType: soilType.trim(),
          fieldSize: fieldSize.trim(),
          season,
          irrigation,
        }),
      });
      const advice = await response.json();
      if (!response.ok) {
        throw new Error(advice.error || 'The crop advisor could not generate a plan.');
      }
      if (!advice || typeof advice.summary !== 'string' || !Array.isArray(advice.stages)) {
        throw new Error('The AI service returned an invalid crop plan. Please try again.');
      }
      setAdvisedCrop(advice);
    } catch (error) {
      setAdvisorError(error.message || 'Could not reach the crop advisor. Check that the app server is running.');
    } finally {
      setIsAdvisorLoading(false);
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => openPage('home')} aria-label="FarmRent home">
          <span className="brand-mark">F</span>
          <span>FarmRent</span>
        </button>
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map(([label, target]) => (
            <button
              key={target}
              className={page === target ? 'nav-link active' : 'nav-link'}
              onClick={() => openPage(target)}
            >
              {label}
            </button>
          ))}
        </nav>
        {user ? (
          <div className="account-actions">
            <span className="account-label">{user.role}: {user.email}</span>
            <button className="topbar-cta" onClick={signOut}>Sign out</button>
          </div>
        ) : (
          <button className="topbar-cta" onClick={() => openPage('auth')}>Sign in</button>
        )}
      </header>

      <main>
        {dataError && <p className="notice" role="alert">{dataError}</p>}
        {page === 'home' && <HomePage openPage={openPage} />}
        {page === 'auth' && (
          <AuthPage initialRole={authRole} onAuthenticate={(account) => {
            setUser(account);
            setDataError('');
            setPage(account.role === 'owner' ? 'equipment' : 'marketplace');
            setNotice('');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }} />
        )}
        {page === 'marketplace' && (
          <section className="page-wrap">
            <PageHeading eyebrow="THE MARKETPLACE" title="Equipment, close to home." subtitle="Find dependable machines shared by farmers in your area." />
            <label className="search-box">
              <span className="search-symbol" aria-hidden="true">⌕</span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search equipment, category, or location" />
            </label>
            {notice && <p className="notice" role="status">{notice}</p>}
            <div className="equipment-grid">
              {visibleEquipment.map((item) => (
                <EquipmentTile key={item.id} item={item} actionLabel="Request booking" onAction={() => requestBooking(item)} />
              ))}
            </div>
            {visibleEquipment.length === 0 && <p className="empty-state">No equipment matches that search.</p>}
          </section>
        )}
        {page === 'advisor' && (
          <section className="page-wrap narrow-wrap">
            <PageHeading eyebrow="AI FIELD ADVISOR" title="Plan your crop cycle." subtitle="Get a crop-specific equipment plan using your location and field conditions." />
            <form className="advisor-form" onSubmit={getRecommendations}>
              <label htmlFor="crop-name">What are you growing?</label>
              <input id="crop-name" value={crop} onChange={(event) => setCrop(event.target.value)} placeholder="For example, wheat or cotton" maxLength="80" required />
              <div className="advisor-fields">
                <label htmlFor="farm-location">Farm location<input id="farm-location" value={farmLocation} onChange={(event) => setFarmLocation(event.target.value)} placeholder="District, state" maxLength="100" required /></label>
                <label htmlFor="soil-type">Soil type<input id="soil-type" value={soilType} onChange={(event) => setSoilType(event.target.value)} placeholder="e.g. black soil" maxLength="80" /></label>
                <label htmlFor="field-size">Field size (acres)<input id="field-size" type="number" min="0" step="any" value={fieldSize} onChange={(event) => setFieldSize(event.target.value)} placeholder="Optional" /></label>
                <label htmlFor="crop-season">Growing season<select id="crop-season" value={season} onChange={(event) => setSeason(event.target.value)}><option value="">Select season</option><option>Kharif</option><option>Rabi</option><option>Zaid</option><option>Year-round</option></select></label>
                <label htmlFor="irrigation">Water source<select id="irrigation" value={irrigation} onChange={(event) => setIrrigation(event.target.value)}><option value="">Select water source</option><option>Rain-fed</option><option>Canal</option><option>Borewell</option><option>Drip irrigation</option><option>Other</option></select></label>
              </div>
              <button className="button button-dark advisor-submit" type="submit" disabled={isAdvisorLoading}>{isAdvisorLoading ? 'Generating your crop plan…' : 'Get AI crop plan'} <span aria-hidden="true">→</span></button>
            </form>
            {isAdvisorLoading && <p className="advisor-loading" role="status">Gemini is preparing recommendations for your field…</p>}
            {advisorError && <p className="advisor-error" role="alert">{advisorError}</p>}
            {advisedCrop && <CropRecommendations advice={advisedCrop} />}
          </section>
        )}
        {page === 'bookings' && (
          <section className="page-wrap">
            <PageHeading eyebrow="YOUR ACTIVITY" title="My bookings" subtitle="Keep track of equipment you have requested or reserved." />
            {notice && <p className="notice" role="status">{notice}</p>}
            <div className="booking-list">
              {bookings.map((booking) => (
                <article className="booking-row" key={booking.id}>
                  <div className="booking-date"><span>RENTAL</span><strong>{booking.dates}</strong></div>
                  <div className="booking-info"><h2>{booking.equipment}</h2><p>{booking.owner} <span>·</span> {booking.location}</p></div>
                  <div className="booking-total"><span>EST. TOTAL</span><strong>₹{booking.total.toLocaleString('en-IN')}</strong></div>
                  <span className={`status status-${booking.status.toLowerCase()}`}>{booking.status}</span>
                </article>
              ))}
            </div>
            {bookings.length === 0 && <p className="empty-state">No bookings yet. Browse the marketplace to find equipment.</p>}
            <button className="text-action" onClick={() => openPage('marketplace')}>Browse equipment <span aria-hidden="true">→</span></button>
          </section>
        )}
        {page === 'equipment' && user?.role === 'owner' && (
          <section className="page-wrap">
            <div className="heading-with-action">
              <PageHeading eyebrow="OWNER WORKSPACE" title="My equipment" subtitle="Manage the machines you make available to local farmers." />
              <button className="button button-dark" onClick={() => setShowAddForm(true)}><span aria-hidden="true">＋</span> Add equipment</button>
            </div>
            {notice && <p className="notice" role="status">{notice}</p>}
            <div className="equipment-grid">
              {equipment.filter((item) => item.ownerEmail === user.email).map((item) => (
                <EquipmentTile key={item.id} item={item} actionLabel="Listed by you" onAction={() => {}} />
              ))}
            </div>
            {equipment.every((item) => item.ownerEmail !== user.email) && (
              <div className="owner-empty"><span className="owner-empty-mark">＋</span><h2>Your listings start here.</h2><p>Add a machine and make it available to farmers nearby.</p><button className="button button-outline" onClick={() => setShowAddForm(true)}>Add your first listing</button></div>
            )}
          </section>
        )}
      </main>

      {showAddForm && user?.role === 'owner' && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowAddForm(false); }}>
          <section className="modal" role="dialog" aria-modal="true" aria-labelledby="add-equipment-title">
            <button className="modal-close" onClick={() => setShowAddForm(false)} aria-label="Close">×</button>
            <p className="eyebrow">OWNER WORKSPACE</p>
            <h2 id="add-equipment-title">Add equipment</h2>
            <form className="listing-form" onSubmit={addEquipment}>
              <label>Equipment name<input name="name" placeholder="e.g. 45 HP tractor" required /></label>
              <div className="form-row">
                <label>Category<select name="category"><option>Tractor</option><option>Harvester</option><option>Seeder</option><option>Sprayer</option><option>Other</option></select></label>
                <label>Daily rate (₹)<input name="price" type="number" min="1" placeholder="1200" required /></label>
              </div>
              <label>Location<input name="location" placeholder="Village, district" required /></label>
              <label>Equipment image URL<input name="image" type="url" placeholder="https://example.com/tractor.jpg" required /></label>
              <div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setShowAddForm(false)}>Cancel</button><button className="button button-dark" type="submit">Add listing</button></div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

function AuthPage({ onAuthenticate, initialRole }) {
  const [role, setRole] = useState(initialRole);
  const [mode, setMode] = useState('login');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSignup = mode === 'signup';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim().toLowerCase();
    const password = String(formData.get('password') || '');

    try {
      setIsSubmitting(true);
      if (isSignup) {
        const account = await registerAccount({ name, email, password, role });
        onAuthenticate(account);
        return;
      }

      const account = await loginAccount({ email, password, role });
      onAuthenticate(account);
    } catch (authError) {
      setError(authError.message || 'Authentication could not be completed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-card">
        <p className="eyebrow">FARMRENT ACCOUNT</p>
        <h1>{isSignup ? 'Join your local farming community.' : 'Welcome back.'}</h1>
        <p className="auth-intro">Choose your account type to {isSignup ? 'create an account' : 'sign in'}.</p>
        <div className="role-picker" aria-label="Choose account type">
          <button type="button" className={role === 'farmer' ? 'role-option selected' : 'role-option'} onClick={() => { setRole('farmer'); setError(''); }}>
            <strong>Farmer</strong><span>Find and rent equipment</span>
          </button>
          <button type="button" className={role === 'owner' ? 'role-option selected owner-selected' : 'role-option'} onClick={() => { setRole('owner'); setError(''); }}>
            <strong>Equipment owner</strong><span>List and manage machines</span>
          </button>
        </div>
        <form className="auth-form" onSubmit={handleSubmit}>
          {isSignup && <label>Your name<input name="name" autoComplete="name" placeholder="Full name" required /></label>}
          <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>
          <label>Password<input name="password" type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} minLength={isSignup ? 8 : undefined} placeholder={isSignup ? 'At least 8 characters' : 'Your password'} required /></label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button type="submit" className="button button-dark auth-submit" disabled={isSubmitting}>{isSubmitting ? 'Connecting…' : isSignup ? `Create ${role} account` : `Sign in as ${role}`}</button>
        </form>
        <p className="auth-switch">
          {isSignup ? 'Already have an account?' : 'New to FarmRent?'}{' '}
          <button type="button" onClick={() => { setMode(isSignup ? 'login' : 'signup'); setError(''); }}>
            {isSignup ? 'Sign in' : 'Create an account'}
          </button>
        </p>
        <p className="auth-demo-note">{firebaseConfigured ? 'Your account and password are managed securely by Firebase Authentication.' : 'Firebase is not configured. Add your Firebase web app settings to .env to enable sign-in and account creation.'}</p>
      </div>
    </section>
  );
}

function HomePage({ openPage }) {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow hero-eyebrow">A BETTER WAY TO SHARE THE WORK</p>
          <h1>Good equipment.<br /><em>Good growing.</em></h1>
          <p className="hero-description">Rent the machines you need from the people who farm beside you.</p>
          <div className="hero-actions">
            <button className="button button-light" onClick={() => openPage('marketplace')}>Explore equipment <span aria-hidden="true">→</span></button>
            <button className="hero-link" onClick={() => openPage('equipment')}>List your equipment</button>
          </div>
          <div className="hero-footnote"><span className="live-dot" /> A local farming community</div>
        </div>
        <div className="hero-caption"><span>01 / 03</span><span>Made for the work that feeds us</span></div>
      </section>
      <section className="home-lower">
        <div className="section-intro"><p className="eyebrow">GET STARTED</p><h2>What are you working on?</h2></div>
        <div className="start-grid">
          <button className="start-item" onClick={() => openPage('marketplace')}><span className="start-index">01</span><span><strong>Find a machine</strong><small>Browse available equipment nearby</small></span><span className="arrow">↗</span></button>
          <button className="start-item" onClick={() => openPage('advisor')}><span className="start-index">02</span><span><strong>Plan a crop</strong><small>Build a stage-by-stage equipment list</small></span><span className="arrow">↗</span></button>
          <button className="start-item" onClick={() => openPage('bookings')}><span className="start-index">03</span><span><strong>Track a booking</strong><small>See your requests and reservations</small></span><span className="arrow">↗</span></button>
        </div>
      </section>
      <footer className="app-footer"><span>FarmRent</span><span>Shared locally. Grown together.</span></footer>
    </>
  );
}

function PageHeading({ eyebrow, title, subtitle }) {
  return <div className="page-heading"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{subtitle}</p></div>;
}

function EquipmentTile({ item, actionLabel, onAction }) {
  return (
    <article className="equipment-tile">
      <div className={`equipment-photo${item.image ? '' : ' photo-placeholder'}`} style={item.image ? { backgroundImage: `url("${item.image}")` } : undefined}>
        <span className="category-label">{item.category}</span>
      </div>
      <div className="equipment-details">
        <div className="equipment-title-row"><h2>{item.name}</h2><span className="condition">{item.condition}</span></div>
        <p className="equipment-location"><span aria-hidden="true">⌖</span> {item.location}</p>
        <div className="equipment-bottom"><p><strong>₹{item.price.toLocaleString('en-IN')}</strong><span> / day</span></p><button className="small-action" onClick={onAction}>{actionLabel}</button></div>
      </div>
    </article>
  );
}

function CropRecommendations({ advice }) {
  return (
    <div className="recommendations">
      <div className="recommendation-heading"><div><p className="eyebrow">AI-GENERATED EQUIPMENT PLAN</p><h2>{advice.crop} season</h2></div><span className="season-mark">GEMINI ADVISOR</span></div>
      <p className="recommendation-summary">{advice.summary}</p>
      {advice.stages.map((stage, index) => <article className="recommendation-row" key={`${stage.stage}-${index}`}><span className="recommendation-number">0{index + 1}</span><div><span className="recommendation-stage">{stage.stage}</span><h3>{stage.equipment}</h3><p>{stage.purpose}</p></div><span className="recommendation-priority">{stage.priority}</span></article>)}
      {Array.isArray(advice.seasonalNotes) && advice.seasonalNotes.length > 0 && <div className="advisor-notes"><h3>Field notes</h3><ul>{advice.seasonalNotes.map((note, index) => <li key={index}>{note}</li>)}</ul></div>}
      <p className="advisor-disclaimer">AI-generated general guidance, not a substitute for local agricultural extension advice. Confirm recommendations with a local expert before making crop or input decisions.</p>
    </div>
  );
}

export default App;
