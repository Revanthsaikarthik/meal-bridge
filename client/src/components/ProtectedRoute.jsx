import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import axios from "axios";
import { useSelector, useDispatch } from "react-redux";
import { hideLoading, showLoading } from "../redux/features/alertSlice";
import { setUser } from "../redux/features/userSlice";
import { Spin, message } from "antd";

export default function ProtectedRoute({ children }) {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.user);
  const [loading, setLoading] = useState(true);

  const getUser = async () => {
    try {
      dispatch(showLoading());
      const res = await axios.post(
        "/api/v1/user/getUserData",
        { token: localStorage.getItem("token") },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      dispatch(hideLoading());

      if (res.data.success) {
        if (res.data.data.isBlocked) {
          message.error(`Your account has been blocked. Reason: ${res.data.data.blockReason || "Violation of terms of service"}`);
          localStorage.setItem("user", JSON.stringify(res.data.data));
          return;
        }
        
        dispatch(setUser(res.data.data));
        localStorage.setItem("user", JSON.stringify(res.data.data));
      } else {
        localStorage.clear();
        message.error("Session expired. Please login again.");
      }
    } catch (error) {
      localStorage.clear();
      console.error("Error fetching user data:", error);
      
      if (error.response?.status === 403 && error.response?.data?.isBlocked) {
        const blockedUser = error.response.data;
        localStorage.setItem("user", JSON.stringify({
          _id: blockedUser._id,
          name: blockedUser.name,
          email: blockedUser.email,
          isBlocked: true,
          blockReason: blockedUser.blockReason,
          blockedAt: blockedUser.blockedAt
        }));
        message.error(`Your account has been blocked. Reason: ${blockedUser.blockReason || "Violation of terms of service"}`);
      } else {
        message.error("Authentication failed. Please login again.");
      }
    } finally {
      setLoading(false);
      dispatch(hideLoading());
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
    
    if (token) {
      if (storedUser.isBlocked) {
        setLoading(false);
        return;
      }
      if (!user) {
        getUser();
      } else {
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  }, [user]);

  if (loading) {
    return (
      <div style={{ 
        display: "flex", 
        justifyContent: "center", 
        alignItems: "center", 
        height: "100vh" 
      }}>
        <Spin size="large" />
      </div>
    );
  }

  const currentUser = user || JSON.parse(localStorage.getItem("user") || "{}");
  const token = localStorage.getItem("token");

  if (token && currentUser.isBlocked) {
    return <Navigate to="/blocked" replace />;
  }

  if (token && currentUser && !currentUser.isBlocked) {
    return children;
  } else {
    return <Navigate to="/login" replace />;
  }
}