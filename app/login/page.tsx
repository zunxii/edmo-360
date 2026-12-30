import { Suspense } from "react";
import { EdmoMark } from "../shell";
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

function EditorialCampusIllustration() {
  return (
    <svg
      viewBox="0 0 520 420"
      fill="none"
      aria-hidden="true"
      className="w-full max-w-[480px]"
    >
      <circle cx="385" cy="96" r="46" fill="#ED6944" opacity="0.88" />
      <circle cx="385" cy="96" r="64" stroke="#ED6944" strokeWidth="1" strokeDasharray="3 4" opacity="0.5" />
      <path
        d="M84 328V182C84 134 123 95 171 95C219 95 258 134 258 182V328"
        fill="#FFFFFF"
        stroke="#1C1C1A"
        strokeWidth="1.5"
      />
      <path
        d="M126 328V212C126 187 146 167 171 167C196 167 216 187 216 212V328"
        fill="#FFF0E9"
        stroke="#1C1C1A"
        strokeWidth="1.5"
      />
      <path
        d="M258 328V214C258 176 289 145 327 145C365 145 396 176 396 214V328"
        fill="#EEF4EF"
        stroke="#1C1C1A"
        strokeWidth="1.5"
      />
      <path
        d="M294 328V238C294 220 309 205 327 205C345 205 360 220 360 238V328"
        fill="#FFFFFF"
        stroke="#1C1C1A"
        strokeWidth="1.5"
      />
      <path
        d="M66 132C140 84 220 96 292 142C344 176 410 176 458 138"
        stroke="#706F69"
        strokeWidth="1.35"
        strokeDasharray="4 4"
      />
      <path
        d="M278 122L324 108L302 149L294 132L278 122Z"
        fill="#ED6944"
        stroke="#1C1C1A"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M128 112L158 102L144 128L139 117L128 112Z"
        fill="#FFFFFF"
        stroke="#1C1C1A"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <line x1="44" y1="328" x2="476" y2="328" stroke="#1C1C1A" strokeWidth="1.5" />
    </svg>
  );
}

export default function Login(props: PageProps<"/login">) {
  return (
    <div className="auth-split">
      <div className="auth-left">
        <div className="sidebar-brand p-0">
          <EdmoMark size={22} />
          <span className="wordmark-group">
            <span className="wordmark-text">edmo</span>
            <span className="wordmark-360">360</span>
          </span>
        </div>

        <div className="auth-form-wrap">
          <p className="text-xs font-medium text-muted">Connected University</p>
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

        <p className="text-xs text-muted">
          Connected University Admissions Marketing
        </p>
      </div>

      <div className="auth-right">
        <div className="auth-art">
          <EditorialCampusIllustration />
        </div>
        <div className="auth-quote">
          <p>
            From first idea
            <br />
            to <span className="editorial-italic">final approval.</span>
          </p>
        </div>
      </div>
    </div>
  );
}
