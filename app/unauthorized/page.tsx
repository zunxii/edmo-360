import Link from "next/link";
import { Lock } from "lucide-react";
import { signOut } from "../login/actions";
import { EdmoMark } from "../shell";

function RestrictedDoorIllustration() {
  return (
    <svg
      width="132"
      height="112"
      viewBox="0 0 132 112"
      fill="none"
      aria-hidden="true"
      className="mx-auto"
    >
      <path
        d="M32 96V46C32 27.2 47.2 12 66 12C84.8 12 100 27.2 100 46V96"
        fill="#FFF0E9"
        stroke="#ED6944"
        strokeWidth="1.4"
      />
      <path
        d="M46 96V50C46 39 55 30 66 30C77 30 86 39 86 50V96"
        fill="#FFFFFF"
        stroke="#1C1C1A"
        strokeWidth="1.4"
      />
      <circle cx="76" cy="64" r="2.5" fill="#1C1C1A" />
      <line x1="18" y1="96" x2="114" y2="96" stroke="#E8E7E3" strokeWidth="1.5" />
    </svg>
  );
}

export default function Unauthorized() {
  return (
    <div className="restricted-shell">
      <div className="restricted-brand">
        <EdmoMark size={20} />
        <span className="wordmark-group">
          <span className="wordmark-text">edmo</span>
          <span className="wordmark-360">360</span>
        </span>
        <span className="text-xs text-muted">· Connected University</span>
      </div>

      <div className="restricted-card">
        <RestrictedDoorIllustration />
        <div className="mx-auto mt-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted">
          <Lock size={12} aria-hidden="true" />
          Marketing role required
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-foreground">
          This workspace is restricted.
        </h1>
        <p className="mt-2 text-sm text-muted">
          The campaign planner is available to Marketing team members.
          You&apos;re currently signed in as an Admissions advisor.
        </p>

        <div className="identity-pill">
          <span className="avatar-initials">AM</span>
          <div className="text-left">
            <p className="text-xs font-semibold text-foreground">Alex Morgan</p>
            <p className="text-xs text-muted">
              Admissions advisor · advisor@example.edu
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <form action={signOut}>
            <button type="submit" className="primary">
              Switch account
            </button>
          </form>
          <form action={signOut}>
            <button type="submit" className="quiet quiet-outline">
              Sign out
            </button>
          </form>
          <Link href="/login" className="text-xs font-medium text-muted hover:text-foreground">
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
