import React, { useState, useEffect } from 'react';
import {
  Heart,
  ShoppingBag,
  Filter,
  Plus,
  Edit2,
  Trash2,
  CheckCircle,
  Database,
  Search,
  Star,
  DollarSign,
  ShieldCheck,
  RefreshCw,
  BookOpen,
  Sparkles,
  Activity,
  Moon,
  Apple,
  Shield,
  Smile,
  Leaf,
  LayoutGrid,
  List,
  SlidersHorizontal,
  Image as ImageIcon
} from 'lucide-react';
import './App.css';

const FALLBACK_PRODUCT_IMAGE = 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=500&q=80';
const FALLBACK_DOCTOR_AVATAR = 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=160&q=80';

function App() {
  const [activeTab, setActiveTab] = useState('marketplace'); // 'marketplace' | 'community'
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'
  const [showFilters, setShowFilters] = useState(true);

  // Dynamic DB Data for Selectors
  const [categories, setCategories] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [dbStatus, setDbStatus] = useState({ online: false, message: 'Checking...' });

  // Marketplace & Filtered Catalog State
  const [products, setProducts] = useState([]);
  const [summary, setSummary] = useState({
    total_items: 0,
    avg_price: '0.00',
    avg_rating: '0.00',
    doctor_approved_count: 0
  });
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [notification, setNotification] = useState(null);

  // Filter criteria for range queries
  const [filters, setFilters] = useState({
    minPrice: '0',
    maxPrice: '100',
    minRating: '4.0',
    maxRating: '5.0',
    categoryId: 'all',
    doctorApprovedOnly: false
  });

  // Modal State for Add / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    brand: '',
    category_id: '',
    price: '',
    rating: '4.8',
    is_doctor_approved: false,
    approved_by_doctor_id: '',
    stock_quantity: '50',
    description: '',
    image_url: ''
  });

  // Community Discussions State
  const [posts, setPosts] = useState([]);

  // Category Icon Resolver
  const getCategoryIcon = (iconName) => {
    switch (iconName) {
      case 'activity':
        return <Activity size={14} />;
      case 'moon':
        return <Moon size={14} />;
      case 'apple':
        return <Apple size={14} />;
      case 'shield':
        return <Shield size={14} />;
      case 'smile':
        return <Smile size={14} />;
      default:
        return <Leaf size={14} />;
    }
  };

  // Check Backend & Database Health
  const checkHealth = async () => {
    try {
      const res = await fetch('/api/status');
      const data = await res.json();
      setDbStatus({
        online: data.status === 'HEALTHY',
        message: data.database
      });
    } catch (err) {
      setDbStatus({ online: false, message: 'Offline' });
    }
  };

  // Dynamic UI population from PostgreSQL
  const fetchDynamicDropdowns = async () => {
    try {
      const [catRes, docRes] = await Promise.all([
        fetch('/api/categories'),
        fetch('/api/doctors')
      ]);
      const catData = await catRes.json();
      const docData = await docRes.json();

      if (catData.success) setCategories(catData.data);
      if (docData.success) setDoctors(docData.data);
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  };

  // Combined Fetch: Retrieves products matching current range filters and computes live aggregates
  const fetchCatalogAndMetrics = async () => {
    setLoadingProducts(true);
    try {
      const params = new URLSearchParams({
        minPrice: filters.minPrice || '0',
        maxPrice: filters.maxPrice || '1000',
        minRating: filters.minRating || '1.0',
        maxRating: filters.maxRating || '5.0',
        categoryId: filters.categoryId,
        doctorApprovedOnly: filters.doctorApprovedOnly ? 'true' : 'false'
      });
      const res = await fetch(`/api/reports/products?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setProducts(data.reportData);
        if (data.summary) {
          setSummary(data.summary);
        }
      }
    } catch (err) {
      console.error('Error fetching catalog:', err);
    } finally {
      setLoadingProducts(false);
    }
  };

  // Fetch Community Posts
  const fetchPosts = async () => {
    try {
      const res = await fetch('/api/posts');
      const data = await res.json();
      if (data.success) setPosts(data.data);
    } catch (err) {
      console.error('Error fetching discussions:', err);
    }
  };

  useEffect(() => {
    checkHealth();
    fetchDynamicDropdowns();
    fetchPosts();
  }, []);

  // Re-fetch whenever filters change
  useEffect(() => {
    fetchCatalogAndMetrics();
  }, [filters]);

  const triggerNotification = (text) => {
    setNotification(text);
    setTimeout(() => setNotification(null), 4000);
  };

  const handleResetFilters = () => {
    setFilters({
      minPrice: '0',
      maxPrice: '100',
      minRating: '1.0',
      maxRating: '5.0',
      categoryId: 'all',
      doctorApprovedOnly: false
    });
    setSearchTerm('');
  };

  // Open Form for Create or Edit
  const handleOpenModal = (product = null) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        name: product.name || '',
        brand: product.brand || '',
        category_id: product.category_id ? String(product.category_id) : (categories[0]?.category_id ? String(categories[0].category_id) : ''),
        price: product.price !== undefined ? String(product.price) : '',
        rating: product.rating !== undefined ? String(product.rating) : '4.8',
        is_doctor_approved: Boolean(product.is_doctor_approved),
        approved_by_doctor_id: (product.approved_by_doctor_id || product.doctor_id) ? String(product.approved_by_doctor_id || product.doctor_id) : '',
        stock_quantity: product.stock_quantity !== undefined ? String(product.stock_quantity) : '50',
        description: product.description || '',
        image_url: product.image_url || ''
      });
    } else {
      setEditingProduct(null);
      setFormData({
        name: '',
        brand: '',
        category_id: categories[0]?.category_id ? String(categories[0].category_id) : '',
        price: '',
        rating: '4.8',
        is_doctor_approved: true,
        approved_by_doctor_id: doctors[0]?.user_id ? String(doctors[0].user_id) : '',
        stock_quantity: '50',
        description: '',
        image_url: 'https://images.unsplash.com/photo-1584362917165-526a968579e8?auto=format&fit=crop&w=400&q=80'
      });
    }
    setIsModalOpen(true);
  };

  // Handle Submit (Insert or Update)
  const handleSaveProduct = async (e) => {
    e.preventDefault();
    try {
      const url = editingProduct
        ? `/api/products/${editingProduct.product_id}`
        : '/api/products';
      const method = editingProduct ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (data.success) {
        triggerNotification(
          editingProduct
            ? `Updated "${formData.name}"`
            : `Added "${formData.name}" to the marketplace catalog`
        );
        setIsModalOpen(false);
        // Live update: Re-query database to show immediate changes in catalog and top metric cards
        fetchCatalogAndMetrics();
      } else {
        alert(data.error || 'Failed to save product.');
      }
    } catch (err) {
      console.error('Error saving product:', err);
      alert('Network error while saving product.');
    }
  };

  // Handle Delete
  const handleDeleteProduct = async (id, name) => {
    if (!window.confirm(`Are you sure you want to remove "${name}" from the catalog?`)) return;

    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        triggerNotification(`Removed "${name}" from catalog.`);
        fetchCatalogAndMetrics();
      } else {
        alert(data.error || 'Failed to remove product.');
      }
    } catch (err) {
      console.error('Error deleting product:', err);
    }
  };

  // Client-side search filtering on the active query result
  const filteredProductList = products.filter((p) =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.category_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="app-wrapper">
      {/* Header */}
      <header className="app-header">
        <div className="brand-section">
          <div className="brand-logo">
            <Heart size={28} />
          </div>
          <div>
            <h1 className="brand-title">
              Vitality<span>Hub</span>
            </h1>
            <p className="brand-subtitle">Community Health Education & Doctor-Approved Marketplace</p>
          </div>
        </div>
      </header>

      {/* Primary Navigation Tabs */}
      <nav className="tabs-nav">
        <button
          className={`tab-btn ${activeTab === 'marketplace' ? 'active' : ''}`}
          onClick={() => setActiveTab('marketplace')}
        >
          <ShoppingBag size={18} />
          Marketplace & Health Catalog
        </button>
        <button
          className={`tab-btn ${activeTab === 'community' ? 'active' : ''}`}
          onClick={() => setActiveTab('community')}
        >
          <BookOpen size={18} />
          Community Education & Advice
        </button>
      </nav>

      {/* Notification Toast */}
      {notification && (
        <div className="alert-box alert-success">
          <CheckCircle size={18} />
          <span>{notification}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* COMBINED TAB 1: WELLNESS MARKETPLACE & ANALYTICS CATALOG                  */}
      {/* ========================================================================= */}
      {activeTab === 'marketplace' && (
        <section className="content-card">
          {/* Top Real-Time Metrics Grid (Dynamically linked to Database & Filters) */}
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-icon-box metric-icon-emerald">
                <ShoppingBag size={24} />
              </div>
              <div>
                <div className="metric-label">Matching Products</div>
                <div className="metric-val">{summary?.total_items || 0}</div>
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-icon-box metric-icon-salmon">
                <DollarSign size={24} />
              </div>
              <div>
                <div className="metric-label">Average Price</div>
                <div className="metric-val">${summary?.avg_price || '0.00'}</div>
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-icon-box metric-icon-salmon">
                <Star size={24} />
              </div>
              <div>
                <div className="metric-label">Average Rating</div>
                <div className="metric-val">{summary?.avg_rating || '0.00'} ★</div>
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-icon-box metric-icon-emerald">
                <ShieldCheck size={24} />
              </div>
              <div>
                <div className="metric-label">Doctor Approved</div>
                <div className="metric-val">{summary?.doctor_approved_count || 0}</div>
              </div>
            </div>
          </div>

          {/* Action & Filter Header Bar */}
          <div className="card-header-bar">
            <div>
              <h2 className="section-title">
                <ShoppingBag size={22} color="#059669" />
                Curated Health & Wellness Catalog
              </h2>
              <p className="section-desc">
                Real-time database catalog with dynamic price, rating, and clinical approval filters.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative' }}>
                <Search size={16} style={{ position: 'absolute', left: 12, top: 12, color: '#889e94' }} />
                <input
                  type="text"
                  placeholder="Search catalog..."
                  className="form-input"
                  style={{ paddingLeft: '2.2rem', width: '200px' }}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              {/* Toggle Filter Panel */}
              <button
                className={`btn-secondary ${showFilters ? 'active' : ''}`}
                onClick={() => setShowFilters(!showFilters)}
                title="Toggle Filter Criteria"
              >
                <SlidersHorizontal size={16} />
                Filters
              </button>

              {/* View Mode Toggle: Grid vs Table */}
              <div className="view-toggle-group">
                <button
                  className={`toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                  onClick={() => setViewMode('grid')}
                  title="Gallery Grid View"
                >
                  <LayoutGrid size={17} />
                </button>
                <button
                  className={`toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
                  onClick={() => setViewMode('table')}
                  title="Detailed Analytics Table"
                >
                  <List size={17} />
                </button>
              </div>

              <button className="btn-primary" onClick={() => handleOpenModal()}>
                <Plus size={18} />
                Add Health Product
              </button>
            </div>
          </div>

          {/* Integrated Dynamic Filter Panel */}
          {showFilters && (
            <div className="filter-box">
              <div className="filter-grid">
                {/* Price Range */}
                <div className="form-group">
                  <label>Min Price ($)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={filters.minPrice}
                    onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                    min="0"
                    step="5"
                  />
                </div>
                <div className="form-group">
                  <label>Max Price ($)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={filters.maxPrice}
                    onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                    min="0"
                    step="5"
                  />
                </div>

                {/* Rating Range */}
                <div className="form-group">
                  <label>Min Rating (Stars)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={filters.minRating}
                    onChange={(e) => setFilters({ ...filters, minRating: e.target.value })}
                    min="1"
                    max="5"
                    step="0.1"
                  />
                </div>
                <div className="form-group">
                  <label>Max Rating (Stars)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={filters.maxRating}
                    onChange={(e) => setFilters({ ...filters, maxRating: e.target.value })}
                    min="1"
                    max="5"
                    step="0.1"
                  />
                </div>

                {/* Dynamic Category Selector (from DB) */}
                <div className="form-group">
                  <label>Category (Database)</label>
                  <select
                    className="form-select"
                    value={filters.categoryId}
                    onChange={(e) => setFilters({ ...filters, categoryId: e.target.value })}
                  >
                    <option value="all">All Categories ({categories.length} in DB)</option>
                    {categories.map((cat) => (
                      <option key={cat.category_id} value={cat.category_id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Doctor Approved Toggle */}
                <div className="form-group">
                  <label>Clinical Status</label>
                  <label className="checkbox-group">
                    <input
                      type="checkbox"
                      checked={filters.doctorApprovedOnly}
                      onChange={(e) => setFilters({ ...filters, doctorApprovedOnly: e.target.checked })}
                    />
                    <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                      Doctor Approved Only
                    </span>
                  </label>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                <button className="btn-secondary" onClick={handleResetFilters} style={{ fontSize: '0.82rem', padding: '0.45rem 0.9rem' }}>
                  Reset All Filters
                </button>
                <button className="btn-primary" onClick={fetchCatalogAndMetrics} style={{ fontSize: '0.82rem', padding: '0.45rem 1rem' }}>
                  <RefreshCw size={14} className={loadingProducts ? 'spin' : ''} />
                  Apply & Refresh
                </button>
              </div>
            </div>
          )}

          {/* Catalog Display: Grid vs Table */}
          {loadingProducts ? (
            <p style={{ textAlign: 'center', padding: '3.5rem', color: '#4a6358' }}>
              Querying PostgreSQL database...
            </p>
          ) : filteredProductList.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3.5rem', color: '#889e94' }}>
              <p style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                No items matched your active criteria
              </p>
              <p style={{ fontSize: '0.9rem' }}>Try expanding your price range or adjusting the rating thresholds.</p>
              <button className="btn-secondary" onClick={handleResetFilters} style={{ marginTop: '1rem' }}>
                Reset Filters
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            /* ================= GALLERY GRID VIEW ================= */
            <div className="products-cards-grid">
              {filteredProductList.map((prod) => (
                <div key={prod.product_id} className="product-card">
                  <div className="card-img-wrapper">
                    {prod.image_url ? (
                      <img
                        src={prod.image_url}
                        alt={prod.name}
                        className="card-img"
                        loading="lazy"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = FALLBACK_PRODUCT_IMAGE;
                        }}
                      />
                    ) : (
                      <div className="product-thumb-placeholder" style={{ width: '100%', height: '100%', borderRadius: 0 }}>
                        <ShoppingBag size={32} />
                      </div>
                    )}
                    <div className="card-badge-overlay">
                      {prod.is_doctor_approved ? (
                        <span className="pill-approved" title={`Approved by ${prod.approved_by_doctor || 'Clinician'}`}>
                          <ShieldCheck size={12} />
                          Doctor Approved
                        </span>
                      ) : (
                        <span className="pill-community">
                          <Heart size={12} />
                          Community Pick
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="card-body">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                      <span className="card-brand">{prod.brand}</span>
                      <span className="pill-cat">{prod.category_name}</span>
                    </div>

                    <h3 className="card-title">{prod.name}</h3>
                    <p className="card-desc">{prod.description || 'Doctor-recommended wellness item.'}</p>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                      <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--emerald-text)' }}>
                        ${parseFloat(prod.price).toFixed(2)}
                      </span>
                      <span className="rating-star">
                        <Star size={14} fill="#f59e0b" />
                        {parseFloat(prod.rating).toFixed(1)}
                      </span>
                    </div>

                    {prod.approved_by_doctor && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.9rem', fontSize: '0.8rem', color: 'var(--emerald-text)' }}>
                        {prod.doctor_avatar && (
                          <img
                            src={prod.doctor_avatar}
                            alt={prod.approved_by_doctor}
                            className="doc-avatar"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = FALLBACK_DOCTOR_AVATAR;
                            }}
                          />
                        )}
                        <span>Endorsed by {prod.approved_by_doctor}</span>
                      </div>
                    )}

                    <div className="card-footer">
                      <span style={{ fontSize: '0.82rem', fontWeight: 600, color: prod.stock_quantity > 0 ? '#059669' : '#e11d48' }}>
                        {prod.stock_quantity} in stock
                      </span>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button className="btn-edit" onClick={() => handleOpenModal(prod)}>
                          <Edit2 size={13} />
                          Edit
                        </button>
                        <button className="btn-delete" onClick={() => handleDeleteProduct(prod.product_id, prod.name)}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* ================= DETAILED ANALYTICS TABLE VIEW ================= */
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Item & Brand</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Rating</th>
                    <th>Safety & Endorsement</th>
                    <th>Stock</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProductList.map((prod) => (
                    <tr key={prod.product_id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                          {prod.image_url ? (
                            <img
                              src={prod.image_url}
                              alt={prod.name}
                              className="product-thumb"
                              loading="lazy"
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = FALLBACK_PRODUCT_IMAGE;
                              }}
                            />
                          ) : (
                            <div className="product-thumb-placeholder">
                              <ShoppingBag size={20} />
                            </div>
                          )}
                          <div>
                            <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{prod.name}</div>
                            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{prod.brand}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="pill-cat">{prod.category_name}</span>
                      </td>
                      <td style={{ fontWeight: 700, color: 'var(--emerald-text)' }}>
                        ${parseFloat(prod.price).toFixed(2)}
                      </td>
                      <td>
                        <span className="rating-star">
                          <Star size={14} fill="#f59e0b" />
                          {parseFloat(prod.rating).toFixed(1)}
                        </span>
                      </td>
                      <td>
                        {prod.is_doctor_approved ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            {prod.doctor_avatar && (
                              <img
                                src={prod.doctor_avatar}
                                alt={prod.approved_by_doctor}
                                className="doc-avatar"
                                onError={(e) => {
                                  e.target.onerror = null;
                                  e.target.src = FALLBACK_DOCTOR_AVATAR;
                                }}
                              />
                            )}
                            <span className="pill-approved">
                              <ShieldCheck size={12} />
                              Doctor Approved {prod.approved_by_doctor && `(${prod.approved_by_doctor})`}
                            </span>
                          </div>
                        ) : (
                          <span className="pill-community">
                            <Heart size={12} />
                            Community Recommended
                          </span>
                        )}
                      </td>
                      <td>
                        <span style={{ fontWeight: 600, color: prod.stock_quantity > 0 ? '#059669' : '#e11d48' }}>
                          {prod.stock_quantity} units
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                          <button className="btn-edit" onClick={() => handleOpenModal(prod)}>
                            <Edit2 size={13} />
                            Edit
                          </button>
                          <button
                            className="btn-delete"
                            onClick={() => handleDeleteProduct(prod.product_id, prod.name)}
                          >
                            <Trash2 size={13} />
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: COMMUNITY HEALTH DISCUSSIONS                                       */}
      {/* ========================================================================= */}
      {activeTab === 'community' && (
        <section className="content-card">
          <div className="card-header-bar">
            <div>
              <h2 className="section-title">
                <BookOpen size={22} color="#fb7185" />
                Community Health Discussions & Peer Education
              </h2>
              <p className="section-desc">
                Safe, supportive knowledge sharing across categories with verified medical endorsements.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {posts.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2.5rem' }}>
                No active discussions yet.
              </p>
            ) : (
              posts.map((post) => (
                <div
                  key={post.post_id}
                  style={{
                    background: '#f8faf9',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '16px',
                    padding: '1.5rem'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.85rem'
                    }}
                  >
                    <span className="pill-cat">
                      {getCategoryIcon(post.category_icon)}
                      {post.category_name}
                    </span>
                    {post.is_doctor_endorsed && (
                      <span className="pill-approved">
                        <ShieldCheck size={13} />
                        Doctor Verified Advice
                      </span>
                    )}
                  </div>

                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.6rem' }}>
                    {post.title}
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', lineHeight: '1.6' }}>
                    {post.content}
                  </p>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: '1.25rem',
                      paddingTop: '0.85rem',
                      borderTop: '1px solid #edf2ef'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      {post.avatar_url ? (
                        <img
                          src={post.avatar_url}
                          alt={post.author_name}
                          className="author-avatar"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = FALLBACK_DOCTOR_AVATAR;
                          }}
                        />
                      ) : (
                        <div className="product-thumb-placeholder" style={{ width: 44, height: 44, borderRadius: '50%' }}>
                          <Heart size={18} />
                        </div>
                      )}
                      <div>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                          {post.author_name}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: post.author_role === 'doctor' ? 'var(--emerald-primary)' : 'var(--text-muted)', fontWeight: 600 }}>
                          {post.author_role === 'doctor' ? `Verified Specialist • ${post.medical_specialty}` : 'Community Member'}
                        </div>
                      </div>
                    </div>

                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        color: 'var(--salmon-text)',
                        fontWeight: 700,
                        fontSize: '0.88rem'
                      }}
                    >
                      <Heart size={16} fill="#fb7185" color="#fb7185" />
                      {post.likes_count} supportive reactions
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD / EDIT PRODUCT                                                 */}
      {/* ========================================================================= */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingProduct ? 'Edit Health Product' : 'Add Item to Wellness Catalog'}
              </h3>
              <button className="modal-close-btn" onClick={() => setIsModalOpen(false)}>
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProduct}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.1rem', marginBottom: '1.1rem' }}>
                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label>Product Name *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Wireless Smart Blood Pressure Monitor"
                  />
                </div>

                <div className="form-group">
                  <label>Brand / Laboratory *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    placeholder="e.g. OMRON Healthcare"
                  />
                </div>

                {/* Dynamic Category Selector */}
                <div className="form-group">
                  <label>Health Category *</label>
                  <select
                    required
                    className="form-select"
                    value={formData.category_id}
                    onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                  >
                    <option value="">Select Category...</option>
                    {categories.map((cat) => (
                      <option key={cat.category_id} value={cat.category_id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Price ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    className="form-input"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="29.99"
                  />
                </div>

                <div className="form-group">
                  <label>Rating (1.0 - 5.0)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1.0"
                    max="5.0"
                    className="form-input"
                    value={formData.rating}
                    onChange={(e) => setFormData({ ...formData, rating: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Units in Stock</label>
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    value={formData.stock_quantity}
                    onChange={(e) => setFormData({ ...formData, stock_quantity: e.target.value })}
                  />
                </div>

                {/* Dynamic Doctor Selector */}
                <div className="form-group">
                  <label>Reviewing Clinician</label>
                  <select
                    className="form-select"
                    value={formData.approved_by_doctor_id}
                    onChange={(e) => setFormData({ ...formData, approved_by_doctor_id: e.target.value })}
                  >
                    <option value="">None / Pending Review</option>
                    {doctors.map((doc) => (
                      <option key={doc.user_id} value={doc.user_id}>
                        {doc.username} ({doc.medical_specialty})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Image URL Input */}
                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <ImageIcon size={14} /> Product Image URL
                  </label>
                  <input
                    type="url"
                    className="form-input"
                    value={formData.image_url}
                    onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                    placeholder="https://images.unsplash.com/..."
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1.1rem' }}>
                <label className="checkbox-group">
                  <input
                    type="checkbox"
                    checked={formData.is_doctor_approved}
                    onChange={(e) => setFormData({ ...formData, is_doctor_approved: e.target.checked })}
                  />
                  <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    Mark as Clinically Doctor Approved
                  </span>
                </label>
              </div>

              <div className="form-group" style={{ marginBottom: '1.75rem' }}>
                <label>Description & Health Benefits</label>
                <textarea
                  rows="3"
                  className="form-input"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Clinical validation, recommended dosage or usage..."
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingProduct ? 'Save Changes' : 'Add to Catalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
