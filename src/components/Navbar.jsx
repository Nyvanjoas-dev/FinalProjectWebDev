import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Search,
  Store,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getUnreadCount } from '../utils/marketplace';
import Avatar from './Avatar';
import Logo from './Logo';

export default function Navbar() {
  const { currentUser, data, logout, showToast } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [query, setQuery] = useState('');

  const categoriesRef = useRef(null);
  const profileRef = useRef(null);
  const firstCategoryRef = useRef(null);
  const openedByHoverRef = useRef(false);

  const role = currentUser?.role || null;
  const isParticipant = role === 'BUYER' || role === 'SELLER';
  const unread = isParticipant ? getUnreadCount(data, currentUser.id) : 0;

  // Close every menu whenever the route changes.
  useEffect(() => {
    setMenuOpen(false);
    setCategoriesOpen(false);
    setProfileOpen(false);
    setMobileCategoriesOpen(false);
  }, [location.pathname, location.search]);

  // Keep the header search box in sync with the Explore keyword.
  useEffect(() => {
    if (location.pathname === '/explore') {
      setQuery(new URLSearchParams(location.search).get('q') || '');
    }
  }, [location.pathname, location.search]);

  // Close dropdowns when clicking outside or pressing Escape.
  useEffect(() => {
    const handlePointerDown = (event) => {
      if (categoriesRef.current && !categoriesRef.current.contains(event.target)) {
        setCategoriesOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setCategoriesOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Keyword-only search: no location field.
  const handleSearch = (event) => {
    event.preventDefault();
    const keyword = query.trim();
    setMenuOpen(false);
    navigate(keyword ? `/explore?q=${encodeURIComponent(keyword)}` : '/explore');
  };

  const handleLogout = () => {
    setMenuOpen(false);
    setProfileOpen(false);
    logout();
    navigate('/');
    showToast('You have been logged out.');
  };

  // Categories opens on hover on desktop, on click, and with the keyboard.
  const openCategoriesByHover = () => {
    openedByHoverRef.current = true;
    setCategoriesOpen(true);
  };
  const closeCategoriesByHover = () => {
    openedByHoverRef.current = false;
    setCategoriesOpen(false);
  };
  const toggleCategories = () => {
    // A menu opened by hovering stays open on the first click, then toggles normally.
    if (categoriesOpen && openedByHoverRef.current) {
      openedByHoverRef.current = false;
      return;
    }
    openedByHoverRef.current = false;
    setCategoriesOpen((open) => !open);
  };
  const handleCategoriesKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setCategoriesOpen(true);
      window.setTimeout(() => {
        if (firstCategoryRef.current) firstCategoryRef.current.focus();
      }, 0);
    }
    if (event.key === 'Escape') {
      setCategoriesOpen(false);
    }
  };

  const chevronClass = (open) => (open ? 'chevron open' : 'chevron');

  return (
    <header className="site-header">
      <div className="container navbar">
        <Logo />

        <form className="header-search" role="search" onSubmit={handleSearch}>
          <Search size={15} aria-hidden="true" />
          <label className="sr-only" htmlFor="header-search-input">
            Search items
          </label>
          <input
            id="header-search-input"
            type="search"
            placeholder="Search products and services"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </form>

        <nav className="header-nav" aria-label="Primary">
          <div
            className="nav-dropdown"
            ref={categoriesRef}
            onMouseEnter={openCategoriesByHover}
            onMouseLeave={closeCategoriesByHover}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setCategoriesOpen(false);
            }}
          >
            <button
              type="button"
              className="nav-link nav-dropdown-btn"
              aria-haspopup="true"
              aria-expanded={categoriesOpen}
              aria-controls="categories-menu"
              onClick={toggleCategories}
              onKeyDown={handleCategoriesKeyDown}
            >
              Categories
              <ChevronDown size={14} className={chevronClass(categoriesOpen)} />
            </button>

            {categoriesOpen && (
              <div className="dropdown-menu" id="categories-menu" role="menu" aria-label="Categories">
                {data.categories.map((category, index) => (
                  <Link
                    key={category.id}
                    to={`/explore?category=${category.slug}`}
                    className="dropdown-item"
                    role="menuitem"
                    ref={index === 0 ? firstCategoryRef : undefined}
                    onClick={() => setCategoriesOpen(false)}
                  >
                    {category.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link to="/support" className="nav-link">
            Contact Us
          </Link>

          {!currentUser && (
            <Link to="/login" state={{ from: location }} className="nav-link nav-login-link">
              Log in
            </Link>
          )}

          {currentUser && (
            <div className="nav-dropdown" ref={profileRef}>
              <button
                type="button"
                className="nav-link profile-menu-btn"
                aria-haspopup="true"
                aria-expanded={profileOpen}
                aria-controls="profile-menu"
                aria-label={`Account menu for ${currentUser.firstName}`}
                onClick={() => setProfileOpen((open) => !open)}
              >
                <Avatar firstName={currentUser.firstName} size="sm" />
                <span className="profile-menu-name">{currentUser.firstName}</span>
                <ChevronDown size={14} className={chevronClass(profileOpen)} />
              </button>

              {profileOpen && (
                <div className="dropdown-menu dropdown-menu-profile" id="profile-menu" role="menu">
                  <div className="profile-menu-head">
                    <strong>{currentUser.firstName}</strong>
                    <span>
                      {role === 'ADMIN'
                        ? 'Administrator'
                        : role === 'SELLER'
                          ? 'Seller account'
                          : 'Buyer account'}
                    </span>
                  </div>

                  {isParticipant && (
                    <>
                      <Link
                        to={`/profile/${currentUser.id}`}
                        className="dropdown-item"
                        role="menuitem"
                        onClick={() => setProfileOpen(false)}
                      >
                        <User size={15} /> My profile
                      </Link>
                      <Link
                        to="/messages"
                        className="dropdown-item"
                        role="menuitem"
                        onClick={() => setProfileOpen(false)}
                      >
                        <MessageSquare size={15} />
                        <span className="dropdown-item-grow">Messages</span>
                        {unread > 0 && <span className="dropdown-count">{unread}</span>}
                      </Link>

                      <div className="dropdown-divider" />

                      {role === 'SELLER' ? (
                        <>
                          <Link
                            to="/seller"
                            className="dropdown-item"
                            role="menuitem"
                            onClick={() => setProfileOpen(false)}
                          >
                            <Store size={15} /> Seller dashboard
                          </Link>
                          <Link
                            to="/seller/items/new"
                            className="dropdown-item"
                            role="menuitem"
                            onClick={() => setProfileOpen(false)}
                          >
                            <Plus size={15} /> Publish an item
                          </Link>
                        </>
                      ) : (
                        <Link
                          to="/seller/apply"
                          className="dropdown-item"
                          role="menuitem"
                          onClick={() => setProfileOpen(false)}
                        >
                          <UserPlus size={15} /> Become a seller
                        </Link>
                      )}
                    </>
                  )}

                  {role === 'ADMIN' && (
                    <>
                      <Link
                        to="/admin"
                        className="dropdown-item"
                        role="menuitem"
                        onClick={() => setProfileOpen(false)}
                      >
                        <LayoutDashboard size={15} /> Admin dashboard
                      </Link>
                      <Link
                        to={`/profile/${currentUser.id}`}
                        className="dropdown-item"
                        role="menuitem"
                        onClick={() => setProfileOpen(false)}
                      >
                        <User size={15} /> My profile
                      </Link>
                    </>
                  )}

                  <div className="dropdown-divider" />
                  <button
                    type="button"
                    className="dropdown-item dropdown-item-button"
                    role="menuitem"
                    onClick={handleLogout}
                  >
                    <LogOut size={15} /> Log out
                  </button>
                </div>
              )}
            </div>
          )}
        </nav>

        <button
          type="button"
          className="mobile-menu-btn"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {menuOpen && (
        <div className="mobile-menu">
          <nav className="container mobile-menu-inner" aria-label="Mobile navigation">
            <form className="header-search mobile-search" role="search" onSubmit={handleSearch}>
              <Search size={15} aria-hidden="true" />
              <label className="sr-only" htmlFor="mobile-search-input">
                Search items
              </label>
              <input
                id="mobile-search-input"
                type="search"
                placeholder="Search products and services"
                autoComplete="off"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </form>

            <NavLink to="/explore" className="mobile-link">
              Explore items
            </NavLink>

            <div className="mobile-categories">
              <button
                type="button"
                className="mobile-link mobile-categories-btn"
                aria-expanded={mobileCategoriesOpen}
                onClick={() => setMobileCategoriesOpen((open) => !open)}
              >
                Categories
                <ChevronDown size={15} className={chevronClass(mobileCategoriesOpen)} />
              </button>
              {mobileCategoriesOpen && (
                <div className="mobile-categories-list">
                  {data.categories.map((category) => (
                    <Link
                      key={category.id}
                      to={`/explore?category=${category.slug}`}
                      className="mobile-sublink"
                      onClick={() => setMenuOpen(false)}
                    >
                      {category.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link to="/support" className="mobile-link">
              Contact Us
            </Link>

            {isParticipant && (
              <>
                <NavLink to="/messages" className="mobile-link">
                  <span>Messages</span>
                  {unread > 0 && <span className="nav-count">{unread}</span>}
                </NavLink>
                <NavLink to={`/profile/${currentUser.id}`} className="mobile-link">
                  My profile
                </NavLink>
                {role === 'SELLER' ? (
                  <>
                    <NavLink to="/seller" className="mobile-link">
                      Seller dashboard
                    </NavLink>
                    <NavLink to="/seller/items/new" className="mobile-link">
                      Publish an item
                    </NavLink>
                  </>
                ) : (
                  <NavLink to="/seller/apply" className="mobile-link">
                    Become a seller
                  </NavLink>
                )}
              </>
            )}

            {role === 'ADMIN' && (
              <NavLink to="/admin" className="mobile-link">
                Admin dashboard
              </NavLink>
            )}

            {currentUser && (
              <div className="mobile-menu-actions">
                <button type="button" className="btn btn-secondary btn-block" onClick={handleLogout}>
                  Log out
                </button>
              </div>
            )}

            {!currentUser && (
              <div className="mobile-menu-actions">
                <Link
                  to="/login"
                  state={{ from: location }}
                  className="btn btn-primary btn-block"
                  onClick={() => setMenuOpen(false)}
                >
                  Log in
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
