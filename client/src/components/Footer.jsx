import { Link } from "react-router-dom";
import { useSelector } from 'react-redux';
import "../styles/Footer.css";

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const { user } = useSelector(state => state.user);

  return (
    <footer className="footer" role="contentinfo">
      <div className="footer-container">
        {/* 🌐 Quick Links */}
        <section className="footer-section">
          <h3 className="footer-heading">Quick Links</h3>
          <ul className="footer-links" aria-label="Quick navigation links">
            <li><Link to="/about">About Us</Link></li>
            {user?.isAdmin ? (
              <li><span className="footer-admin-text">You are admin</span></li>
            ) : (
              <li><Link to="/">Donate Now</Link></li>
            )}
            <li><Link to="/apply-ngo">Apply as NGO</Link></li>
          </ul>
        </section>

        {/* 👤 Account Section */}
        <section className="footer-section">
          <h3 className="footer-heading">Account</h3>
          <ul className="footer-links" aria-label="Account links">
            <li><Link to="/login">Login</Link></li>
            <li><Link to="/register">Register</Link></li>
            <li><Link to="/forgot-password">Forgot Password</Link></li>
            <li><Link to="/notifications">Notifications</Link></li>
            <li><Link to="/ngo/profile">NGO Profile</Link></li>
          </ul>
        </section>

        {/* 📞 Contact Information */}
        <section className="footer-section contact-info">
          <h3 className="footer-heading">Contact Information</h3>
          <address className="contact-details" aria-label="Contact details">
            <div className="contact-item">
              <span className="contact-icon" role="img" aria-label="Email">📧</span>
              <a href="mailto:support@mealbridge.com">support@mealbridge.com</a>
            </div>
            <div className="contact-item">
              <span className="contact-icon" role="img" aria-label="Phone">📞</span>
              <a href="tel:+917013807482">+91 70138 07482</a>
            </div>
            <div className="contact-item">
              <span className="contact-icon" role="img" aria-label="Location">📍</span>
              <span>Andhra Pradesh, India</span>
            </div>
          </address>
        </section>
      </div>

      {/* ⚙️ Footer Bottom Bar */}
      <div className="footer-bottom">
        <div className="footer-bottom-content">
          <p>&copy; {currentYear} Meal Bridge. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;