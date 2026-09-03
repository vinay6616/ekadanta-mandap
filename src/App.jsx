import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Hero from "./components/Hero.jsx";
import IdolsSection from "./components/IdolsSection.jsx";
import NimarjanamSection from "./components/NimarjanamSection.jsx";
import AuctionSection from "./components/AuctionSection.jsx";
import GangSection from "./components/GangSection.jsx";
import MembersSection from "./components/MembersSection.jsx";
import DonateSection from "./components/DonateSection.jsx";
import FindUsSection from "./components/FindUsSection.jsx";
import FeedbackSection from "./components/FeedbackSection.jsx";
import Footer from "./components/Footer.jsx";
import AdminLogin from "./pages/AdminLogin.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import { useAuth } from "./context/AuthContext.jsx";

function HomePage() {
  return (
    <>
      <Navbar />
      <Hero />
      <IdolsSection />
      <NimarjanamSection />
      <AuctionSection />
      <GangSection />
      <MembersSection />
      <DonateSection />
      <FindUsSection />
      <FeedbackSection />
      <Footer />
    </>
  );
}

function ProtectedRoute({ children }) {
  const { isAdmin } = useAuth();
  if (!isAdmin) return <Navigate to="/admin/login" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
