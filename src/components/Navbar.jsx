import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X, Instagram, LayoutDashboard, LogOut } from "lucide-react";
import { useContent } from "../context/ContentContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const NAV_LINKS = [
  { href: "#idols", label: "Idols" },
  { href: "#nimarjanam", label: "Nimarjanam" },
  { href: "#auction", label: "Laddu Auction" },
  { href: "#gang", label: "The Gang" },
  { href: "#members", label: "Members" },
  { href: "#donate", label: "Donate" },
  { href: "#find-us", label: "Find Us" },
];

export default function Navbar() {
  const { content } = useContent();
  const { isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-[#fdf7ef]/90 backdrop-blur border-b border-maroon-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
        <a href="#top" className="flex items-center gap-2 font-display font-bold text-maroon-800">
          {content.site.logo ? (
            <img src={content.site.logo} alt="logo" className="w-8 h-8 rounded-full object-cover" />
          ) : (
            <span className="w-8 h-8 rounded-full bg-maroon-700 text-white flex items-center justify-center text-sm">
              {content.site.name?.[0] || "S"}
            </span>
          )}
          {content.site.name}
        </a>

        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-maroon-700">
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} className="hover:text-maroon-900 transition">
              {l.label}
            </a>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          <a
            href="#donate"
            className="px-4 py-2 rounded-full bg-saffron-500 text-white text-sm font-semibold hover:bg-saffron-600 transition"
          >
            Donate
          </a>
          {content.site.instagram && (
            <a href={content.site.instagram} target="_blank" rel="noreferrer" className="text-maroon-700 hover:text-maroon-900">
              <Instagram className="w-5 h-5" />
            </a>
          )}
          {isAdmin ? (
            <div className="flex items-center gap-2">
              <Link to="/admin" className="text-maroon-700 hover:text-maroon-900" title="Admin dashboard">
                <LayoutDashboard className="w-5 h-5" />
              </Link>
              <button onClick={logout} className="text-maroon-700 hover:text-maroon-900" title="Log out">
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          ) : null}
        </div>

        <button className="lg:hidden text-maroon-800" onClick={() => setOpen((v) => !v)}>
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden px-4 pb-4 flex flex-col gap-3 text-maroon-700 font-medium">
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
          {isAdmin && (
            <Link to="/admin" onClick={() => setOpen(false)}>
              Admin dashboard
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
