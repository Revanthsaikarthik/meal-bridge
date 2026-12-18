import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import '../styles/FakeRazorpay.css';

import upiIcon from '../assets/razorpay-icons/upi.svg';
import cardIcon from '../assets/razorpay-icons/card.svg';
import walletIcon from '../assets/razorpay-icons/wallet.svg';
import razorpayFavicon from '../assets/razorpay-icons/razorpay-favicon.ico';
import { QRCodeSVG } from "qrcode.react";
import axios from 'axios';

const paymentOptions = [
  { label: 'UPI', icon: upiIcon, offers: '2 Offers' },
  { label: 'Card', icon: cardIcon, offers: 'Upto 1.5% savings...' },
  { label: 'Wallet', icon: walletIcon },
];

const FakeRazorpay = () => {
  const user = useSelector(state => state.user.user);
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const amount = params.get('amount') || '100';
  const adminPercentage = params.get('adminPercentage') || '20';
  const [selected, setSelected] = useState('UPI');
  const [upiId, setUpiId] = useState('');
  const [card, setCard] = useState({ number: '', expiryMonth: '', expiryYear: '', cvv: '', name: '' });
  const [cardErrors, setCardErrors] = useState({ number: '', expiryMonth: '', expiryYear: '', cvv: '' });
  const [processing, setProcessing] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [walletPhone, setWalletPhone] = useState('');
  const [walletPhoneError, setWalletPhoneError] = useState('');
  const [walletStep, setWalletStep] = useState(1); 

  const [walletName, setWalletName] = useState('PhonePe');
  
  const allowedUpiSuffixes = [
    '@ybl','@ibl','@axl','@okhdfcbank','@okicici','@okaxis','@oksbi','@paytm',
    '@ptsbi','@pthdfc','@ptaxis','@upi','@apl','@cred','@abfspay','@ikwik',
    '@freecharge','@sbi','@hdfcbank','@icici','@axisbank',
    '@kotak','@barodampay','@pnb','@yesbank','@indus','@unionbankofindia',
    '@uboi','@unionbank','@federal','@idbi','@aubank',
    '@bandhan','@dbs','@hsbc','@indianbank','@allbank','@kbl','@sib','@uco',
  ];
  const quickUpiSuffixes = ['@ybl','@ibl','@axl','@okhdfcbank','@okicici','@okaxis','@oksbi'];
  const [upiError, setUpiError] = useState('');

  // 5-minute session countdown (in seconds)
  const [secondsLeft, setSecondsLeft] = useState(300); // 5 minutes

  useEffect(() => {
    // Decrement timer every second
    const tick = setInterval(() => {
      setSecondsLeft(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    if (secondsLeft === 0) {
      // On timeout, return user to fund donation page with error message
      navigate('/fund-donate', {
        state: { error: 'Session timed out. Please try again.' }
      });
    }
  }, [secondsLeft, navigate]);

  const validateUpi = (value) => {
    const v = value.trim();
    if (!v) return '';
    const at = v.lastIndexOf('@');
    if (at <= 0) return 'Enter UPI as username@suffix';
    const username = v.slice(0, at);
    const suffix = v.slice(at).toLowerCase();
    if (!/^[A-Za-z0-9._-]+$/.test(username)) return 'UPI username can contain letters, numbers, ., _, -';
    if (!allowedUpiSuffixes.includes(suffix)) return 'Invalid UPI';
    return '';
  };

  const onUpiChange = (e) => {
    const val = e.target.value.replace(/\s+/g, '');
    setUpiId(val);
    setUpiError(validateUpi(val));
  };

  const applySuffix = (suffix) => {
    const raw = upiId.replace(/\s+/g, '');
    const at = raw.indexOf('@');
    const username = at > -1 ? raw.slice(0, at) : raw;
    const next = `${username}${suffix}`;
    setUpiId(next);
    setUpiError(validateUpi(next));
  };

  const now = new Date();
  const currentMonth = String(now.getMonth() + 1).padStart(2, '0');
  const currentYear2 = String(now.getFullYear()).slice(-2); 

  const monthOptions = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
  const startYear = Number(currentYear2);
  const yearOptions = Array.from({ length: Math.max(0, 55 - startYear + 1) }, (_, i) => String(startYear + i).padStart(2, '0'));

  const setCardNumber = (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 12);
    setCard(prev => ({ ...prev, number: digits }));
    if (digits.length === 0) {
      setCardErrors(prev => ({ ...prev, number: '' }));
    } else if (digits.length !== 12) {
      setCardErrors(prev => ({ ...prev, number: 'Invalid card Number' }));
    } else {
      setCardErrors(prev => ({ ...prev, number: '' }));
    }
  };

  const setExpiryMonth = (value) => {
    let digits = value.replace(/\D/g, '').slice(0, 2);
    if (digits.length === 2) {
      const num = parseInt(digits, 10);
      if (num === 0 || num > 12) {
        setCardErrors(prev => ({ ...prev, expiryMonth: 'Month must be between 01 and 12' }));
      } else {
        setCardErrors(prev => ({ ...prev, expiryMonth: '' }));
      }
    } else {
      setCardErrors(prev => ({ ...prev, expiryMonth: '' }));
    }
    setCard(prev => ({ ...prev, expiryMonth: digits }));
  };

  const setExpiryYear = (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 2);
    setCard(prev => ({ ...prev, expiryYear: digits }));
    if (digits.length === 0) {
      setCardErrors(prev => ({ ...prev, expiryYear: '' }));
    } else if (digits.length !== 2) {
      setCardErrors(prev => ({ ...prev, expiryYear: 'Year must be 2 digits' }));
    } else {
      setCardErrors(prev => ({ ...prev, expiryYear: '' }));
    }
  };

  const setCvv = (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 3);
    setCard(prev => ({ ...prev, cvv: digits }));
    if (digits.length === 0) {
      setCardErrors(prev => ({ ...prev, cvv: '' }));
    } else if (digits.length !== 3) {
      setCardErrors(prev => ({ ...prev, cvv: 'CVV must be exactly 3 digits' }));
    } else {
      setCardErrors(prev => ({ ...prev, cvv: '' }));
    }
  };

  const normalizeMonth = () => {
    if (!card.expiryMonth) return;
    const num = parseInt(card.expiryMonth, 10);
    if (!isNaN(num)) {
      const mm = String(num).padStart(2, '0');
      setCard(prev => ({ ...prev, expiryMonth: mm }));
      if (num === 0 || num > 12) {
        setCardErrors(prev => ({ ...prev, expiryMonth: 'Month must be between 01 and 12' }));
      }
    }
  };

  const normalizeYear = () => {
    if (!card.expiryYear) return;
    const num = parseInt(card.expiryYear, 10);
    if (!isNaN(num)) {
      const yy = String(num).padStart(2, '0');
      setCard(prev => ({ ...prev, expiryYear: yy }));
    }
  };

  const isExpiryFuture = () => {
    const mm = card.expiryMonth.padStart(2, '0');
    const yy = card.expiryYear.padStart(2, '0');
    if (mm.length !== 2 || yy.length !== 2) return false;
    if (yy === currentYear2) {
      return mm >= currentMonth;
    }
    return yy > currentYear2;
  };

  const isCardFormValid = () => {
    return (
      card.number.length === 12 &&
      card.expiryMonth.length === 2 &&
      card.expiryYear.length === 2 &&
      isExpiryFuture() &&
      card.cvv.length === 3 &&
      !!card.name &&
      !cardErrors.number &&
      !cardErrors.expiryMonth &&
      !cardErrors.expiryYear &&
      !cardErrors.cvv
    );
  };
  const handlePay = async () => {
    setProcessing(true);
    try {
      const token = localStorage.getItem('token');
      // Normalize payment type to match backend expectation
      let paymentType = selected === 'Card' ? 'Cards' : selected;
      let payload = {
        amount: Number(amount),
        adminPercentage: Number(adminPercentage),
        paymentType,
      };
      if (paymentType === 'UPI') {
        // Remove any incidental spaces before sending
        payload.upiId = (upiId || '').replace(/\s+/g, '');
      } else if (paymentType === 'Card') {
        // This branch remains for UI logic; payload will use normalized type 'Cards'
        const expiry = `${card.expiryMonth.padStart(2, '0')}/${card.expiryYear.padStart(2, '0')}`;
        payload.cardDetails = {
          ...card,
          number: (card.number || '').replace(/\s+/g, ''),
          expiry,
        };
      } else if (paymentType === 'Cards') {
        // When normalized to 'Cards', also sanitize card number
        const expiry = `${card.expiryMonth.padStart(2, '0')}/${card.expiryYear.padStart(2, '0')}`;
        payload.cardDetails = {
          ...card,
          number: (card.number || '').replace(/\s+/g, ''),
          expiry,
        };
      } else if (paymentType === 'Wallet') {
        payload.walletName = walletName;
        payload.walletPhone = walletPhone;
      }
      const res = await axios.post('/api/v1/funds/donate', payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        navigate('/fund-payment', {
          state: {
            amount,
            adminPercentage,
            paymentSuccess: true,
            transactionId: res.data.data.transactionId,
          },
        });
      } else {
        alert(res.data.message || 'Payment failed');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error processing payment');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fake-razorpay-bg">
      <div className="fake-razorpay-header">Please do not refresh this page...</div>
      <div className="fake-razorpay-main">
        <div className="fake-razorpay-container">
          {/* Left Side */}
          <div className="fake-razorpay-left">
            <div className="fake-razorpay-avatar">{user?.name ? user.name[0] : 'U'}</div>
            <div className="fake-razorpay-name">{user?.name || 'User Name'}</div>
            <div className="fake-razorpay-summary">Fund Amount<br />₹{amount} </div>
            <div className="fake-razorpay-info"><span role="img" aria-label="email">📱</span> {user?.email ? `Using as ${user.email}` : 'Email not available'}</div>
              <div className="fake-razorpay-timer">
                <div className="label">Session expires in</div>
                <div className="digits">{String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:{String(secondsLeft % 60).padStart(2, '0')}</div>
              </div>
            <div className="fake-razorpay-secured">Secured by <img src={razorpayFavicon} alt="Razorpay" className="icon-inline" /> </div>
          </div>
          {/* Right Side */}
          <div className="fake-razorpay-right">
            <div className="fake-razorpay-title">Payment Options</div>
            <div className="fake-razorpay-options">
              {paymentOptions.map(opt => (
                <div key={opt.label} onClick={() => setSelected(opt.label)} className={`fake-razorpay-option${selected === opt.label ? ' selected' : ''}`}>
                  <img src={opt.icon} alt={opt.label} />
                  <span className="fake-razorpay-option-label">{opt.label}</span>
                  {opt.offers && <span className="fake-razorpay-offer-text">{opt.offers}</span>}
                </div>
              ))}
            </div>
            {/* Payment Forms */}
            {selected === 'UPI' && (
              <div className="fake-razorpay-form">
                <div className="section-subtitle">Pay with UPI ID / Number</div>
                <input
                  type="text"
                  className="fake-razorpay-input"
                  placeholder="yourid@okhdfcbank"
                  value={upiId}
                  onChange={onUpiChange}
                />
                {upiId && upiError && (
                  <div className="error-text mt-4">{upiError}</div>
                )}
                <div className="quick-upi-container">
                  {quickUpiSuffixes.map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => applySuffix(s)}
                      className="quick-upi-btn"
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <button
                  onClick={handlePay}
                  disabled={processing || !upiId || !!upiError}
                  className="fake-razorpay-btn"
                >
                  {processing ? 'Processing...' : 'Verify and Pay'}
                </button>
                <div className="fake-razorpay-qr">
                  Scan the QR using any UPI App<br />
                  <div className="qr-wrapper">
                    <QRCodeSVG
                      value="upi://pay?pa=takkasilanarasimha-2@oksbi"
                      size={250}
                      className={`qr-code ${showQR ? 'visible' : 'blurred'}`}
                    />
                    {!showQR && (
                      <button
                        onClick={() => setShowQR(true)}
                        className="show-qr-btn"
                      >
                        Show QR
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
            {selected === 'Card' && (
              <div className="fake-razorpay-form">
                <div className="section-subtitle">Add a new card</div>
                <input
                  type="text"
                  className="fake-razorpay-input"
                  placeholder="XXXX XXXX XXXX"
                  value={card.number.replace(/(\d{4})(?=\d)/g, '$1 ')}
                  onChange={e => setCardNumber(e.target.value)}
                  maxLength={14}
                />
                {cardErrors.number && (
                  <div className="error-text tight">{cardErrors.number}</div>
                )}
                <div className="inline-group">
                  <select
                    className="fake-razorpay-select"
                    value={card.expiryMonth}
                    onChange={e => setExpiryMonth(e.target.value)}
                  >
                    <option value="">MM</option>
                    {monthOptions.map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                  <select
                    className="fake-razorpay-select"
                    value={card.expiryYear}
                    onChange={e => setExpiryYear(e.target.value)}
                  >
                    {/* Show placeholder YY; options from current YY to 55 */}
                    <option value="">YY</option>
                    {yearOptions.map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    className="fake-razorpay-input"
                    placeholder="CVV"
                    value={card.cvv}
                    onChange={e => setCvv(e.target.value)}
                    maxLength={3}
                  />
                </div>
                {(cardErrors.expiryMonth || cardErrors.expiryYear) && (
                  <div className="error-text tight">
                    {cardErrors.expiryMonth || cardErrors.expiryYear}
                  </div>
                )}
                {!cardErrors.expiryMonth && !cardErrors.expiryYear && card.expiryMonth.length === 2 && card.expiryYear.length === 2 && !isExpiryFuture() && (
                  <div className="error-text tight">
                    invalid Expiry Date
                  </div>
                )}
                {cardErrors.cvv && (
                  <div className="error-text tight">{cardErrors.cvv}</div>
                )}
                <input
                  type="text"
                  className="fake-razorpay-input"
                  placeholder="Enter name on card"
                  value={card.name}
                  onChange={e => setCard(prev => ({ ...prev, name: e.target.value }))}
                />
                <div className="mb-8">
                  <input type="checkbox" id="saveCard" /> <label htmlFor="saveCard" className="small-label">Save this card as per RBI guidelines</label>
                </div>
                <button
                  onClick={handlePay}
                  disabled={processing || !isCardFormValid()}
                  className="fake-razorpay-btn"
                >
                  {processing ? 'Processing...' : 'Continue'}
                </button>
              </div>
            )}
            {/* Netbanking option removed */}
            {selected === 'Wallet' && (
              <div className="fake-razorpay-form">
                <div className="section-subtitle">All Wallet Options</div>
                <select className="fake-razorpay-select" value={walletName} onChange={e => setWalletName(e.target.value)}>
                  <option value="PhonePe">PhonePe</option>
                  <option value="Mobikwik">Mobikwik</option>
                  <option value="Airtel Payments Bank">Airtel Payments Bank</option>
                  <option value="Ola Money (Postpaid + Wallet)">Ola Money (Postpaid + Wallet)</option>
                  <option value="JioMoney">JioMoney</option>
                  <option value="PayZapp">PayZapp</option>
                </select>
                {walletStep === 1 ? (
                  <button
                    onClick={() => setWalletStep(2)}
                    disabled={processing}
                    className="fake-razorpay-btn"
                  >
                    Continue
                  </button>
                ) : (
                  <>
                    <div className="wallet-phone-row">
                      <span className="phone-country">+91</span>
                      <input
                        type="text"
                        className="fake-razorpay-input no-mb flex-1"
                        placeholder="Enter 10-digit phone number"
                        value={walletPhone}
                        maxLength={10}
                        onChange={e => {
                          const val = e.target.value.replace(/[^0-9]/g, '');
                          setWalletPhone(val);
                          if (val.length === 0) {
                            setWalletPhoneError('');
                          } else if (val.length !== 10) {
                            setWalletPhoneError('Phone number must be 10 digits');
                          } else {
                            setWalletPhoneError('');
                          }
                        }}
                      />
                    </div>
                    {walletPhoneError && (
                      <div className="error-text">{walletPhoneError}</div>
                    )}
                    <button
                      onClick={handlePay}
                      disabled={processing || walletPhone.length !== 10 || !!walletPhoneError}
                      className="fake-razorpay-btn"
                    >
                      {processing ? 'Processing...' : 'Continue'}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="fake-razorpay-footer">
        Powered by <img src={razorpayFavicon} alt="Razorpay" className="icon-inline" />
      </div>
    </div>
  );
};

export default FakeRazorpay;
