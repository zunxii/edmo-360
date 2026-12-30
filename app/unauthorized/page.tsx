import Link from "next/link";
import { Lock } from "@/app/icons";
import { signOut } from "../login/actions";
import { Brand } from "../shell";

export default function Unauthorized() {
  return (
    <div className="restricted-shell">
      <div className="restricted-brand">
        <Brand />
        <span className="text-xs text-muted">· Connected University</span>
      </div>

      <div className="restricted-card">
        <div className="targets-art" aria-hidden />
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
          <Link
            href="/login"
            className="text-xs font-medium text-muted hover:text-foreground"
          >
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
