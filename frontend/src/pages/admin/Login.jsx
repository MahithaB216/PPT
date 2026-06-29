import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Lock } from "lucide-react";

export default function AdminLogin() {
  const { user, login, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) navigate("/admin", { replace: true });
  }, [user, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setSubmitting(true);
    const r = await login(email, password);
    setSubmitting(false);
    if (r.ok) navigate("/admin", { replace: true });
    else setErr(r.error || "Invalid credentials");
  };

  if (loading) return null;

  return (
    <div data-testid="admin-login-page" className="min-h-screen flex items-center justify-center bg-muted/40 p-6">
      <div className="w-full max-w-md bg-card border border-border p-10">
        <div className="flex items-center gap-3 mb-8">
          <img
            src="https://pptindia.org/wp-content/uploads/2024/07/cropped-PPT-Logo.jpg"
            alt="PPT India"
            className="w-12 h-12 object-cover rounded-full ring-1 ring-border"
          />
          <div>
            <div className="font-serif text-xl text-primary">PPT Admin</div>
            <div className="text-[10px] tracking-[0.3em] uppercase text-muted-foreground">Control Panel</div>
          </div>
        </div>
        <h1 className="font-serif text-3xl text-primary leading-tight">Welcome back.</h1>
        <p className="mt-2 text-sm text-foreground/70">Sign in to manage your site content.</p>
        <form onSubmit={submit} className="mt-8 space-y-5">
          <div>
            <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">Email</label>
            <input data-testid="login-email" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 w-full border border-border bg-background px-4 py-3 outline-none focus:border-primary text-sm" />
          </div>
          <div>
            <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">Password</label>
            <input data-testid="login-password" required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-2 w-full border border-border bg-background px-4 py-3 outline-none focus:border-primary text-sm" />
          </div>
          {err && <div data-testid="login-error" className="text-sm text-destructive">{err}</div>}
          <button data-testid="login-submit" type="submit" disabled={submitting} className="btn-primary w-full">
            <Lock className="w-4 h-4" /> {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
