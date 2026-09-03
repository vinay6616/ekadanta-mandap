import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

export default function AdminLogin() {
  const { login, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  if (isAdmin) {
    navigate("/admin");
    return null;
  }

  const submit = (e) => {
    e.preventDefault();
    if (login(password)) {
      navigate("/admin");
    } else {
      setError("Wrong password. Try again.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-maroon-50 px-4">
      <form onSubmit={submit} className="bg-white rounded-2xl shadow-lg border border-maroon-100 p-8 w-full max-w-sm">
        <div className="w-12 h-12 rounded-full bg-maroon-800 text-white flex items-center justify-center mx-auto mb-4">
          <Lock className="w-5 h-5" />
        </div>
        <h1 className="text-xl font-bold text-center text-maroon-900">Admin Login</h1>
        <p className="text-sm text-maroon-500 text-center mt-1">
          Only the site admin should have this password.
        </p>

        <input
          type="password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className="mt-6 w-full rounded-lg border border-maroon-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-saffron-400"
        />
        {error && <p className="text-sm text-red-600 mt-2">{error}</p>}

        <button
          type="submit"
          className="mt-5 w-full py-2.5 rounded-full bg-maroon-800 text-white font-semibold hover:bg-maroon-900 transition"
        >
          Log In
        </button>

        <a href="/" className="block text-center text-sm text-maroon-500 mt-4 hover:text-maroon-700">
          ← Back to site
        </a>
      </form>
    </div>
  );
}
