import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { useEffect } from "react";
import HomePage from "./pages/HomePage";
import Login from "./pages/Login";
import Register from "./pages/Register";
import RegisterOtpVerify from "./pages/RegisterOtpVerify";
import Spinner from "./components/Spinner";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import PublicRoute from "./components/PublicRoute";
import DonateNow from "./components/DonateNow";
import ApplyNGO from "./pages/ApplyNGO";
import FundDonation from "./pages/FundDonation";
import PaymentPage from "./pages/PaymentPage";
import FakeRazorpay from "./pages/FakeRazorpay";
import NotificationsPage from "./pages/NotificationsPage";
import Users from "./pages/admin/Users";
import NGORequests from "./pages/admin/NGORequests";
import RewardsAdmin from "./pages/admin/RewardsAdmin";
import Donations from "./pages/admin/Donations";
import AdminDashboard from "./pages/admin/AdminDashboard";
import NGOProfile from "./pages/NGO/NGOProfile";
import NgoChatPage from "./pages/NGO/NGOChatPage";
import NGODonationRequests from "./pages/NGO/NGODonationRequests";
import NGODashboard from "./pages/NGO/NGODashboard";
import ForgotPasssword from "./pages/ForgotPassword"; 
import ForgotPasswordOtpVerify from "./pages/ForgotPasswordOtpVerify";
import About from "./pages/About";
import MyDonations from "./pages/MyDonations";
import Rewards from "./pages/Rewards";
import Footer from "./components/Footer";
import ChatPage from "./pages/ChatPage";

import { message } from "antd";
import "./styles/LayoutStyles.css";
import BlockedUserLayout from "./components/BlockedUserLayout";

const BlockedUserHandler = () => {
  const dispatch = useDispatch();
  
  useEffect(() => {
    const checkBlockedStatus = () => {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const token = localStorage.getItem('token');
      
      if (token && user.isBlocked) {
        message.error('Your account has been blocked. Please contact administrator.');
      }
    };
    
    checkBlockedStatus();
    
    const handleRouteChange = () => {
      checkBlockedStatus();
    };
    
    window.addEventListener('popstate', handleRouteChange);
    
    return () => {
      window.removeEventListener('popstate', handleRouteChange);
    };
  }, [dispatch]);
  
  return null;
};

// Route guard for /donate-now: redirect admins to home
const DonateNowGuard = ({ children }) => {
  const { user } = useSelector((state) => state.user);
  if (user?.isAdmin) return <Navigate to="/" replace />;
  return children;
};

// Main App Content with Footer Logic
function AppContent() {
  const { loading } = useSelector((state) => state.alerts);
  const location = useLocation();
  
  // Hide footer on these specific pages
  const hideFooterPages = ['/blocked', '/fake-razorpay'];
  const showFooter = !hideFooterPages.includes(location.pathname);

  return (
    <div className="app-container">
      {loading ? (
        <Spinner />
      ) : (
        <>
          <div className="main-content">
            <Routes>
              {/* Blocked User Route - Accessible even when blocked */}
              <Route
                path="/blocked"
                element={<BlockedUserLayout />}
              />
              
              {/* Protected Routes */}
              <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
              <Route
                path="/apply-ngo"
                element={
                  <ProtectedRoute>
                    <ApplyNGO />
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute>
                    <AdminRoute>
                      <Users />
                    </AdminRoute>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/NGORequests"
                element={
                  <ProtectedRoute>
                    <AdminRoute>
                      <NGORequests />
                    </AdminRoute>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/rewards"
                element={
                  <ProtectedRoute>
                    <AdminRoute>
                      <RewardsAdmin />
                    </AdminRoute>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute>
                    <AdminRoute>
                      <AdminDashboard />
                    </AdminRoute>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/donations"
                element={
                  <ProtectedRoute>
                    <AdminRoute>
                      <Donations />
                    </AdminRoute>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/ngo/profile"
                element={
                  <ProtectedRoute>
                    <NGOProfile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo/dashboard"
                element={
                  <ProtectedRoute>
                    <NGODashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo/chat"
                element={
                  <ProtectedRoute>
                    <NgoChatPage />
                  </ProtectedRoute>
                }
              />

              {/* NGO Requests Route */}
              <Route
                path="/ngo/requests"
                element={
                  <ProtectedRoute>
                    <NGODonationRequests />
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="/notifications"
                element={
                  <ProtectedRoute>
                    <NotificationsPage />
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="/donate-now"
                element={
                  <ProtectedRoute>
                    <DonateNowGuard>
                      <DonateNow />
                    </DonateNowGuard>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/my-donations"
                element={
                  <ProtectedRoute>
                    <MyDonations />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/rewards"
                element={
                  <ProtectedRoute>
                    <Rewards />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/fund-donate"
                element={
                  <ProtectedRoute>
                    <FundDonation />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/fund-payment"
                element={
                  <ProtectedRoute>
                    <PaymentPage />
                  </ProtectedRoute>
                }
              />

              {/* Chat Page Route - Protected */}
              <Route
                path="/chat"
                element={
                  <ProtectedRoute>
                    <ChatPage />
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="/fake-razorpay"
                element={
                  <ProtectedRoute>
                    <FakeRazorpay />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <HomePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/about"
                element={
                  <ProtectedRoute>
                    <About />
                  </ProtectedRoute>
                }
              />
              
              {/* Public Routes */}
              
              <Route
                path="/login"
                element={
                  <PublicRoute>
                    <Login />
                  </PublicRoute>
                }
              />
              <Route
                path="/forgot-password"
                element={
                  <PublicRoute>
                    <ForgotPasssword />
                  </PublicRoute>
                }
              />
              <Route
                path="/forgot-password/verify-otp"
                element={
                  <PublicRoute>
                    <ForgotPasswordOtpVerify />
                  </PublicRoute>
                }
              />
              <Route
                path="/register"
                element={
                  <PublicRoute>
                    <Register />
                  </PublicRoute>
                }
              />
              <Route
                path="/register/verify-otp"
                element={
                  <PublicRoute>
                    <RegisterOtpVerify />
                  </PublicRoute>
                }
              />
              
              {/* Fallback route */}
              <Route
                path="*"
                element={
                  <div style={{ 
                    padding: '50px', 
                    textAlign: 'center',
                    minHeight: '60vh',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center'
                  }}>
                    <h1>404 - Page Not Found</h1>
                    <p>The page you're looking for doesn't exist.</p>
                  </div>
                }
              />
            </Routes>
          </div>
          {/* Universal Footer - hidden on blocked and fake-razorpay pages */}
          {showFooter && <Footer />}
        </>
      )}
    </div>
  );
}

function App() {
  return (
    <>
      <BrowserRouter>
        <BlockedUserHandler />
        <AppContent />
      </BrowserRouter>
    </>
  );
}

export default App;