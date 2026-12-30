"use client";

import { useState } from "react";
import { ArrowRight, ChevronRight, Eye, EyeOff, Mail } from "@/app/icons";
import { useFormStatus } from "react-dom";
function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="primary w-full" disabled={pending}>
      {pending ? (
        <>
          <span className="spinner" />
          Signing in…
        </>
      ) : (
        <>
          Sign in <ArrowRight />
        </>
      )}
    </button>
  );
}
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
            <Mail size={19} className="input-icon" aria-hidden="true" />
            <input
              type="email"
              autoComplete="username"
              name="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.edu"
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
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
        </label>

        {feedback}

        <Submit />
      </form>

      <div className="demo-divider">
        <span>Demo access</span>
      </div>

      <div className="grid gap-2">
        <button
          type="button"
          className="demo-row"
          onClick={() => setEmail("marketing@example.edu")}
        >
          <div>
            <b>Marketing</b>
            {" — "}
            <span>Full workspace access</span>
          </div>
          <code>marketing@example.edu</code>
          <ChevronRight size={16} />
        </button>
        <button
          type="button"
          className="demo-row"
          onClick={() => setEmail("advisor@example.edu")}
        >
          <div>
            <b>Admissions advisor</b>
            {" — "}
            <span>Restricted access</span>
          </div>
          <code>advisor@example.edu</code>
          <ChevronRight size={16} />
        </button>
      </div>
    </>
  );
}
