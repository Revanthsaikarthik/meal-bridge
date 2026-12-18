import React from "react";
import { Navigate } from "react-router-dom";

/** Client-side navigation guard. Admin API endpoints independently enforce admin permissions. */
export default function AdminRoute({ children }) {
  const token = localStorage.getItem("token");
  let storedUser = {};
  try {
    storedUser = JSON.parse(localStorage.getItem("user") || "{}");
  } catch (_) {
    storedUser = {};
  }

  if (!token) return <Navigate to="/login" replace />;
  if (!storedUser.isAdmin) return <Navigate to="/" replace />;
  return children;
}
