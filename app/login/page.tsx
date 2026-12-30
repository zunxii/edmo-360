import { Suspense } from "react";
import { Brand } from "../shell";
import { LoginForm } from "./login-form";

async function Feedback({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  if (!error) return null;
  return (
    <p role="alert" className="text-xs font-medium">
      {error === "config"
        ? "Supabase is not configured. Follow the setup steps in the README."
        : error === "service"
          ? "Account lookup failed. Please try again."
          : "Sign-in failed. Check your email and password."}
    </p>
  );
}

import { Landmark } from "../icons";
export default function Login(props: PageProps<"/login">) {
  return (
    <div className="auth-split">
      <div className="auth-left">
        <div className="sidebar-brand p-0">
          <Brand />
        </div>

        <div className="auth-form-wrap">
          <p className="text-xs font-medium text-muted">
            <Landmark size={16} className="inline mr-2" />
            Connected University
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
            Welcome back.
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Sign in to your campaign workspace.
          </p>

          <LoginForm
            feedback={
              <Suspense>
                <Feedback {...props} />
              </Suspense>
            }
          />
        </div>
      </div>
      <div
        className="auth-right"
        role="img"
        aria-label="Paper planes over campus. From first idea to final approval."
      />
    </div>
  );
}
