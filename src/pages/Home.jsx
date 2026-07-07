import React from "react";
import { useOutletContext, Navigate } from "react-router-dom";

export default function Home() {
  const { user } = useOutletContext();
  return <Navigate to={user?.role === "admin" ? "/admin-panel" : "/student-panel"} replace />;
}