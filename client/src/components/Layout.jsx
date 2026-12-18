import { useState, useEffect, useCallback, useRef } from "react";
import "../styles/LayoutStyles.css";
import { adminMenu, userMenu, ngoMenu } from "../Data/data";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { Badge, message, Dropdown, Avatar, Drawer } from "antd";
import {
  UserOutlined,
  BellOutlined,
  LogoutOutlined,
  GiftOutlined,
  HeartOutlined,
  TeamOutlined,
  BankOutlined,
  MenuOutlined,
  CloseOutlined,
  DashboardOutlined,
} from "@ant-design/icons";
import logo from "../assets/logo.jpeg";
import axios from "axios";
import { setUser, clearUser } from "../redux/features/userSlice";
import BlockedUserLayout from "./BlockedUserLayout";
import FloatingDonate from './FloatingDonate';

const Layout = ({ children }) => {
  const { user } = useSelector((state) => state.user);
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(window.innerWidth < 1200);
  const [navbarScrolled, setNavbarScrolled] = useState(false);
  const mainRef = useRef(null);

  const checkUserData = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const { data } = await axios.post(
        "/api/v1/user/getUserData",
        {},
        { headers: { Authorization: "Bearer " + token } }
      );

      if (data.success) dispatch(setUser(data.data));
    } catch (error) {
      console.warn("User data fetch failed:", error);
    }
  }, [dispatch]);


  useEffect(() => {
    const handleResize = () => setIsCollapsed(window.innerWidth < 1250);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  useEffect(() => {
    const onScroll = () => setNavbarScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) checkUserData();
  }, [location.pathname, checkUserData]);

  

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);

    if (mobileMenuOpen) document.body.classList.add("no-scroll");
    else document.body.classList.remove("no-scroll");

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("no-scroll");
    };
  }, [mobileMenuOpen]);



  const handleRewardsClick = () => {
    navigate("/rewards");
    setMobileMenuOpen(false);
  };

  const handleLogout = () => {
    localStorage.clear();
    dispatch(clearUser());
    message.success("Logged out successfully");
    navigate("/login");
  };

  const handleMobileMenuClick = (path) => {
    navigate(path);
    setMobileMenuOpen(false);
  };

  

  const getUserRole = () => {
    if (!user) return "user";
    if (user.isAdmin) return "admin";
    if (user.isNGO) return "ngo";
    if (user.ngoStatus === "pending") return "user";
    return "user";
  };

  const role = getUserRole();
  const SidebarMenu = role === "admin" ? adminMenu : role === "ngo" ? ngoMenu : userMenu;

  const dropdownMenus = {
    admin: [
      {
        key: "users",
        icon: <TeamOutlined />,
        label: "Manage Users",
        onClick: () => navigate("/admin/users"),
      },
      {
        key: "dashboard",
        icon: <DashboardOutlined />,
        label: "Dashboard",
        onClick: () => navigate("/admin/dashboard"),
      },
      { type: "divider" },
      {
        key: "logout",
        icon: <LogoutOutlined />,
        label: "Logout",
        onClick: handleLogout,
      },
    ],
    ngo: [
      {
        key: "dashboard",
        icon: <UserOutlined />,
        label: "Dashboard",
        onClick: () => navigate("/ngo/dashboard"),
      },
      {
        key: "donations",
        icon: <DashboardOutlined />,
        label: "My Donations",
        onClick: () => navigate("/my-donations"),
      },
      { type: "divider" },
      {
        key: "logout",
        icon: <LogoutOutlined />,
        label: "Logout",
        onClick: handleLogout,
      },
    ],
    user: [
      ...(user?.ngoStatus === "pending"
        ? [
            {
              key: "application-status",
              icon: <BankOutlined />,
              label: "NGO Application Status",
              onClick: () => navigate("/ngo/application-status"),
            },
          ]
        : [
            {
              key: "rewards",
              icon: <GiftOutlined />,
              label: "My Rewards",
              onClick: () => navigate("/rewards"),
            },
            {
              key: "donations",
              icon: <HeartOutlined />,
              label: "My Donations",
              onClick: () => navigate("/my-donations"),
            },
          ]),
      { type: "divider" },
      {
        key: "logout",
        icon: <LogoutOutlined />,
        label: "Logout",
        onClick: handleLogout,
      },
    ],
  };

  const currentDropdownMenu = { items: dropdownMenus[role] };

  const displayRole =
    role === "admin"
      ? "Admin"
      : role === "ngo"
      ? "NGO Partner"
      : user?.ngoStatus === "pending"
      ? "User (NGO Pending)"
      : "User";

  // Check if user is admin to conditionally show points
  const isAdmin = role === "admin";

  if (user?.isBlocked) {
    return <BlockedUserLayout />;
  }

  return (
    <div className="main">
      <div className="layout">
        {/* Skip link for keyboard users */}
        <a
          href="#maincontent"
          className="skip-link"
          onClick={(e) => {
            e.preventDefault();
            setTimeout(() => mainRef.current?.focus?.(), 0);
          }}
        >
          Skip to content
        </a>
        {/*Navbar */}
        <header className={`navbar ${navbarScrolled ? "navbar-scrolled" : ""}`}>
          <div className="navbar-left">
            <Link to="/" className="logo">
              <div className="logo-circle">
                <img src={logo} alt="Logo" className="logo-image" />
              </div>
              <span className="logo-text">MEAL BRIDGE</span>
            </Link>
          </div>

          {!isCollapsed && (
            <nav className="navbar-center" role="navigation" aria-label="Primary">
              <div className="menu">
                {SidebarMenu.map((menu) => {
                  const isActive =
                    menu.path === "/"
                      ? location.pathname === "/"
                      : location.pathname.startsWith(menu.path);
                  return (
                    <Link
                      key={menu.name}
                      to={menu.path}
                      className={`menu-item ${isActive ? "active" : ""}`}
                      aria-current={isActive ? "page" : undefined}
                    >
                      <i className={menu.icon} aria-hidden="true"></i>
                      <span className="menu-text">{menu.name}</span>
                    </Link>
                  );
                })}
              </div>
            </nav>
          )}

          <div className="navbar-right">
            {/* ✅ Mobile Menu Toggle */}
            {isCollapsed && (
              <button
                className="mobile-menu-btn"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-drawer"
                aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              >
                {mobileMenuOpen ? <CloseOutlined /> : <MenuOutlined />}
              </button>
            )}

            {/* Notifications bell - navigates to /notifications */}
            <button
              className="notifications-btn"
              onClick={() => {
                navigate('/notifications');
                setMobileMenuOpen(false);
              }}
              aria-label={`Open notifications, ${user?.notification ? user.notification.filter(n => !n.read).length : 0} unread`}
              title="Notifications"
            >
              <Badge count={user?.notification ? user.notification.filter(n => !n.read).length : 0} size="small">
                <BellOutlined className="notification-icon" />
              </Badge>
            </button>

            {/* ✅ User Dropdown */}
            <Dropdown
              menu={currentDropdownMenu}
              placement="bottomRight"
              trigger={["click"]}
              overlayClassName="user-dropdown-overlay"
            >
              <div className="user-profile">
                <Avatar
                  size="default"
                  icon={<UserOutlined />}
                  src={user?.profileImage}
                />
                {!isCollapsed && (
                  <div className="user-info">
                    <div className="user-top-row">
                      <span className="user-name" title={user?.name}>{user?.name}</span>
                      {/* Reward points chip - hidden for admin users */}
                      {!isAdmin && (
                        <span
                          className="user-points"
                          title={`${user?.rewardPoints ?? 0} reward points`}
                          role="button"
                          tabIndex={0}
                          onClick={handleRewardsClick}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") handleRewardsClick();
                          }}
                          aria-label={`Open rewards, you have ${user?.rewardPoints ?? 0} points`}
                        >
                          <GiftOutlined />
                          <span className="points-value">{user?.rewardPoints ?? 0}</span>
                        </span>
                      )}
                    </div>
                    <span className="user-role">{displayRole}</span>
                  </div>
                )}
              </div>
            </Dropdown>
          </div>
        </header>

        {/* ✅ Mobile Drawer */}
        <Drawer
          id="mobile-drawer"
          title="Menu"
          placement="left"
          onClose={() => setMobileMenuOpen(false)}
          open={mobileMenuOpen}
          width={280}
          className="mobile-drawer"
          
        >
          {/* Mobile drawer header with user info and points */}
          <div className="mobile-drawer-user">
            <div className="mobile-user-profile" role="region" aria-label="Mobile user info">
              <Avatar size={48} icon={<UserOutlined />} src={user?.profileImage} />
              <div className="mobile-user-info">
                <div className="mobile-user-name" title={user?.name}>{user?.name}</div>
                <div className="mobile-user-role">{displayRole}</div>
              </div>
              {/* Mobile notifications quick link */}
              <button
                className="mobile-notifications-btn"
                onClick={() => {
                  navigate('/notifications');
                  setMobileMenuOpen(false);
                }}
                aria-label={`Open notifications, ${user?.notification ? user.notification.filter(n => !n.read).length : 0} unread`}
                title="Notifications"
              >
                <Badge count={user?.notification ? user.notification.filter(n => !n.read).length : 0} size="small">
                  <BellOutlined />
                </Badge>
              </button>
              {/* Reward points chip - hidden for admin users in mobile drawer */}
              {!isAdmin && (
                <div
                  className="mobile-user-points"
                  role="button"
                  tabIndex={0}
                  onClick={handleRewardsClick}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") handleRewardsClick();
                  }}
                  aria-label={`Open rewards, you have ${user?.rewardPoints ?? 0} points`}
                  title={`${user?.rewardPoints ?? 0} reward points`}
                >
                  <GiftOutlined />
                  <span className="points-value">{user?.rewardPoints ?? 0}</span>
                </div>
              )}
            </div>
          </div>
          <div className="mobile-menu">
            {SidebarMenu.map((menu) => {
              const isActive =
                menu.path === "/"
                  ? location.pathname === "/"
                  : location.pathname.startsWith(menu.path);
              return (
                <div
                  key={menu.name}
                  className={`mobile-menu-item ${isActive ? "active" : ""}`}
                  onClick={() => handleMobileMenuClick(menu.path)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") handleMobileMenuClick(menu.path);
                  }}
                >
                  <i className={menu.icon}></i>
                  <span>{menu.name}</span>
                </div>
              );
            })}
          </div>
        </Drawer>

        {/* ✅ Main Content */}
        <main id="maincontent" className="content" ref={mainRef} tabIndex={-1}>
          <div className="body">{children}</div>
        </main>
        {/* Floating donate button - visible only on About page */}
        <FloatingDonate onlyOnPath="/about" />
      </div>
    </div>
  );
};

export default Layout;