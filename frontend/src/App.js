import React, { useState } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider } from "@/context/AuthContext";
import PublicLayout from "@/components/site/PublicLayout";
import AdminLayout from "@/components/admin/AdminLayout";
import ProtectedRoute from "@/components/ProtectedRoute";
import SplashScreen from "@/components/site/SplashScreen";

import Home from "@/pages/Home";
import About from "@/pages/About";
import Projects from "@/pages/Projects";
import ProjectDetail from "@/pages/ProjectDetail";
import News from "@/pages/News";
import NewsDetail from "@/pages/NewsDetail";
import Team from "@/pages/Team";
import Gallery from "@/pages/Gallery";
import GetInvolved from "@/pages/GetInvolved";
import Donate from "@/pages/Donate";
import Contact from "@/pages/Contact";
import Sponsor from "@/pages/Sponsor";

import AdminLogin from "@/pages/admin/Login";
import Dashboard from "@/pages/admin/Dashboard";
import ProjectsAdmin from "@/pages/admin/ProjectsAdmin";
import NewsAdmin from "@/pages/admin/NewsAdmin";
import TeamAdmin from "@/pages/admin/TeamAdmin";
import GalleryAdmin from "@/pages/admin/GalleryAdmin";
import SiteAdmin from "@/pages/admin/SiteAdmin";
import MessagesAdmin from "@/pages/admin/MessagesAdmin";
import SponsorshipsAdmin from "@/pages/admin/SponsorshipsAdmin";

function App() {
  const isAdminPath =
    typeof window !== "undefined" && window.location.pathname.startsWith("/admin");

  const [showSplash, setShowSplash] = useState(() => {
    if (typeof window === "undefined") return false;
    if (isAdminPath) return false;
    try {
      return !sessionStorage.getItem("ppt_splash_seen");
    } catch {
      return true;
    }
  });

  const handleEnter = () => {
    try {
      sessionStorage.setItem("ppt_splash_seen", "1");
    } catch {
      /* noop */
    }
    setShowSplash(false);
  };

  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster richColors position="top-right" />
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:slug" element={<ProjectDetail />} />
            <Route path="/news" element={<News />} />
            <Route path="/news/:slug" element={<NewsDetail />} />
            <Route path="/team" element={<Team />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/get-involved" element={<GetInvolved />} />
            <Route path="/donate" element={<Donate />} />
            <Route path="/sponsor" element={<Sponsor />} />
            <Route path="/contact" element={<Contact />} />
          </Route>

          <Route path="/admin/login" element={<AdminLogin />} />
          <Route
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/admin" element={<Dashboard />} />
            <Route path="/admin/projects" element={<ProjectsAdmin />} />
            <Route path="/admin/news" element={<NewsAdmin />} />
            <Route path="/admin/team" element={<TeamAdmin />} />
            <Route path="/admin/gallery" element={<GalleryAdmin />} />
            <Route path="/admin/site" element={<SiteAdmin />} />
            <Route path="/admin/messages" element={<MessagesAdmin />} />
            <Route path="/admin/sponsorships" element={<SponsorshipsAdmin />} />
          </Route>
        </Routes>
      </BrowserRouter>
      {showSplash && <SplashScreen onEnter={handleEnter} />}
    </AuthProvider>
  );
}

export default App;
