import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Lock, ShieldCheck, Sparkles } from "lucide-react";

export default function AdminLogin() {
  const { user, login, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { if (user) navigate("/admin", { replace: true }); }, [user, navigate]);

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
    <div data-testid="admin-login-page" className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-background">
      {/* Left — photo panel */}
      <aside aria-hidden="true" className="hidden lg:block relative overflow-hidden">
        <img
          src="https://pptindia.org/wp-content/uploads/2024/07/Career-guidance-Holland-code-test-1024x460.jpeg"
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-primary/85 via-primary/70 to-ink/85" />
        <div className="relative h-full p-12 flex flex-col justify-between text-primary-foreground">
          <div className="flex items-center gap-3">
            <img src="https://pptindia.org/wp-content/uploads/2024/07/cropped-PPT-Logo.jpg" alt="PPT India" className="w-12 h-12 object-cover rounded-full ring-1 ring-primary-foreground/30" />
            <div className="leading-tight">
              <div className="font-serif text-xl">Praja Pragati Trust</div>
              <div className="text-[10px] tracking-[0.3em] uppercase opacity-80">Since 1983 · India</div>
            </div>
          </div>

          <div>
            <div className="text-[11px] tracking-[0.35em] uppercase opacity-80 mb-4">Control Panel</div>
            <h1 className="font-serif text-5xl leading-[1.05] tracking-tight">
              Manage every corner<br /><em>of the movement.</em>
            </h1>
            <p className="mt-6 max-w-md text-sm opacity-90 leading-relaxed">
              Projects, events, volunteers, sponsorships, documents, testimonials and users — all editable from one calm dashboard, with audit-ready trail.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-5 text-[11px] tracking-[0.25em] uppercase opacity-90">
              <span className="inline-flex items-center gap-2"><ShieldCheck className="w-4 h-4" /> Role-based access</span>
              <span className="inline-flex items-center gap-2"><Sparkles className="w-4 h-4" /> Full audit log</span>
            </div>
          </div>

          <div className="text-xs opacity-70">© {new Date().getFullYear()} Praja Pragati Trust. All rights reserved.</div>
        </div>
      </aside>

      {/* Right — form */}
      <main className="flex items-center justify-center p-6 md:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <img src="https://pptindia.org/wp-content/uploads/2024/07/cropped-PPT-Logo.jpg" alt="PPT India" className="w-12 h-12 object-cover rounded-full ring-1 ring-border" />
            <div>
              <div className="font-serif text-xl text-ink">PPT Admin</div>
              <div className="text-[10px] tracking-[0.3em] uppercase text-muted-foreground">Control Panel</div>
            </div>
          </div>
          <div className="eyebrow mb-3">Sign in</div>
          <h1 className="font-serif text-4xl text-ink leading-tight">Welcome back.</h1>
          <p className="mt-2 text-sm text-foreground/70">Enter your credentials to manage the site.</p>

          <form onSubmit={submit} className="mt-8 space-y-5">
            <div>
              <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">Email</label>
              <input data-testid="login-email" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 w-full border border-border bg-background px-4 py-3 outline-none focus:border-ink text-sm" />
            </div>
            <div>
              <label className="text-[11px] tracking-[0.25em] uppercase text-muted-foreground">Password</label>
              <input data-testid="login-password" required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-2 w-full border border-border bg-background px-4 py-3 outline-none focus:border-ink text-sm" />
            </div>
            {err && <div data-testid="login-error" className="text-sm text-destructive">{err}</div>}
            <button data-testid="login-submit" type="submit" disabled={submitting} className="btn-primary w-full">
              <Lock className="w-4 h-4" /> {submitting ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <div className="mt-10 pt-8 border-t border-border text-xs text-muted-foreground">
            Forgot your password? Contact the super admin at <a className="editorial-link font-medium text-ink" href="mailto:gandhippt@gmail.com">gandhippt@gmail.com</a>.
          </div>
        </div>
      </main>
    </div>
  );
}
