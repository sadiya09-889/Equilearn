import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Icon from './appIcon';

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navigationItems = [
    { name: 'Live Recording', href: '/live-recording-dashboard', icon: 'Mic' },
    { name: 'Transcriptions', href: '/transcriptions', icon: 'FileText' },
    { name: 'AI Summaries', href: '/summaries', icon: 'Brain' },
    { name: 'Settings', href: '/settings', icon: 'Settings' },
  ];

  const isActiveRoute = (href) => location.pathname === href;
  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);
  const closeMenu = () => setIsMenuOpen(false);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'bg-background/95 backdrop-blur-sm border-b border-border shadow-sm'
          : 'bg-background border-b border-border'
      }`}
    >
      <div className="w-full">
        <div className="flex items-center justify-between h-16 px-6">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center space-x-3 hover:opacity-80 transition-opacity duration-200"
            onClick={closeMenu}
          >
            <div className="relative">
              <div className="w-8 h-8 bg-gradient-brand rounded-lg flex items-center justify-center">
                <Icon name="Mic" size={18} color="white" strokeWidth={2.5} />
              </div>
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-accent rounded-full animate-voice-pulse" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-bold text-foreground tracking-tight">EquiLearn</span>
              <span className="text-xs text-muted-foreground font-medium -mt-1">AI-Powered Learning</span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center space-x-1">
            {navigationItems.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActiveRoute(item.href)
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                <Icon name={item.icon} size={16} />
                <span>{item.name}</span>
              </Link>
            ))}
          </nav>

          {/* Right Section */}
          <div className="flex items-center space-x-3">
            <div className="hidden md:flex items-center space-x-2 px-3 py-1.5 bg-success/10 text-success rounded-full text-xs font-medium">
              <Icon name="Zap" size={13} />
              <span>Groq Whisper</span>
            </div>

            <button
              onClick={() => navigate('/live-recording-dashboard')}
              className="hidden sm:flex items-center gap-2 px-4 py-2 bg-gradient-brand text-white text-sm font-medium rounded-xl hover:opacity-90 active:scale-95 transition-all duration-150"
            >
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              Start Recording
            </button>

            {/* Mobile toggle */}
            <button
              onClick={toggleMenu}
              className="lg:hidden p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors duration-200"
              aria-label="Toggle navigation menu"
            >
              <Icon name={isMenuOpen ? 'X' : 'Menu'} size={20} />
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        <div
          className={`lg:hidden transition-all duration-300 ease-in-out ${
            isMenuOpen ? 'max-h-96 opacity-100 border-t border-border' : 'max-h-0 opacity-0 overflow-hidden'
          }`}
        >
          <nav className="px-6 py-4 space-y-2 bg-background">
            {navigationItems.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                onClick={closeMenu}
                className={`flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActiveRoute(item.href)
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                <Icon name={item.icon} size={18} />
                <span>{item.name}</span>
              </Link>
            ))}
            <div className="pt-3">
              <button
                onClick={() => { closeMenu(); navigate('/live-recording-dashboard'); }}
                className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-gradient-brand text-white text-sm font-medium rounded-xl hover:opacity-90"
              >
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                Start Recording Now
              </button>
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
};

export default Header;