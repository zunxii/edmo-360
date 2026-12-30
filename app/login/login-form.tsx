"use client";

import { useState } from "react";
import { ArrowRight, Eye, EyeOff, Mail } from "lucide-react";
import { signIn } from "./actions";

export function LoginForm({ feedback }: { feedback: React.ReactNode }) {
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  return (
    <>
      <form action={signIn} className="mt-7 grid gap-4">
        <label>
          Email address
          <div className="input-icon-wrap">
            <Mail size={15} className="input-icon" aria-hidden="true" />
            <input
              type="email"
              autoComplete="username"
              name="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="marketing@example.edu"
              className="pl-9"
            />
          </div>
        </label>

        <label>
          Password
          <div className="input-icon-wrap">
            <input
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              name="password"
              required
              placeholder="••••••••••••"
              className="pr-10"
            />
            <button
              type="button"
              className="eye-toggle"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((v) => !v)}
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </label>

        {feedback}

        <button type="submit" className="primary mt-1 w-full">
          <span>Sign in</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </form>

      <div className="demo-divider">
        <span>Demo accounts</span>
      </div>

      <div className="grid gap-2">
        <button
          type="button"
          className="demo-row"
          onClick={() => setEmail("marketing@example.edu")}
        >
          <div>
            <b>Marketing</b>
            <span>Full workspace access</span>
          </div>
          <code>marketing@example.edu</code>
        </button>
        <button
          type="button"
          className="demo-row"
          onClick={() => setEmail("advisor@example.edu")}
        >
          <div>
            <b>Admissions advisor</b>
            <span>Restricted access</span>
          </div>
          <code>advisor@example.edu</code>
        </button>
      </div>
    </>
  );
}
