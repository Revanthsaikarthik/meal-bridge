import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import '../styles/FloatingDonate.css';

const FloatingDonate = ({ onlyOnPath }) => {
  const navigate = useNavigate();

  const { user } = useSelector((state) => state.user);

  // Do not show fund-related donate UI to admin users
  if (user?.isAdmin) return null;

  // If onlyOnPath is provided, show only on that path
  if (onlyOnPath && window.location.pathname !== onlyOnPath) return null;

  return (
    <button
      className="floating-donate"
      onClick={() => navigate('/fund-donate')}
      aria-label="Donate funds"
      title="Donate"
    >
      <span className="fd-icon" aria-hidden="true">
        {/* Donation box with a bill and a hand dropping it - animated */}
        <svg width="56" height="56" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" role="img">
          <defs>
            <linearGradient id="g1" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0%" stopColor="#9AE6B4" />
              <stop offset="100%" stopColor="#68D391" />
            </linearGradient>
            <linearGradient id="g2" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#fff" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#f0f4f2" />
            </linearGradient>
          </defs>

          {/* box */}
          <rect x="10" y="30" width="60" height="28" rx="4" fill="#fff" stroke="#2c7a7b" strokeWidth="2" />
          {/* slot */}
          <rect x="30" y="24" width="20" height="6" rx="2" fill="#2c7a7b" />

          {/* bill (animated group) */}
          <g className="bill-group">
            <rect className="bill" x="28" y="6" width="24" height="14" rx="2" fill="#E6FFFA" stroke="#2c7a7b" strokeWidth="1" />
            <circle cx="40" cy="13" r="2" fill="#2c7a7b" />
            <path d="M33 12h14" stroke="#2c7a7b" strokeWidth="0.8" strokeLinecap="round" />
          </g>

          {/* simple hand */}
          <g className="hand" transform="translate(6,26) scale(0.9)">
            <path d="M46 6c0 2-1.5 3.5-3.5 3.5S39 8 39 6s1.5-3.5 3.5-3.5S46 4 46 6z" fill="#FBD38D" />
            <path d="M48 8c-2.5 2-8 3.5-12 6-4 2.5-6 5.5-6 8.5v3h26V8z" fill="#F6AD55" opacity="0.95" />
          </g>

        </svg>
      </span>
      <span className="fd-label">Donate Funds</span>
    </button>
  );
};

export default FloatingDonate;