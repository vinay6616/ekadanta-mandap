import React from "react";
import { Link } from "react-router-dom";
import { useContent } from "../context/ContentContext.jsx";

export default function Footer() {
  const { content } = useContent();

  return (
    <footer className="bg-maroon-900 text-white/70 py-8">
      <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
        <p>
          {content.footer.year} {content.site.name}
        </p>
        <div className="flex items-center gap-4">
          {content.site.instagram && (
            <a href={content.site.instagram} target="_blank" rel="noreferrer" className="hover:text-white">
              @{content.site.instagram.split("/").filter(Boolean).pop()}
            </a>
          )}
          <Link to="/admin/login" className="hover:text-white text-xs">
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
