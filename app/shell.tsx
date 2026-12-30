import Link from "next/link";
import {
  Activity,
  FolderKanban,
  Landmark,
  LayoutDashboard,
  LogOut,
  Plus,
} from "@/app/icons";
import { signOut } from "./login/actions";

export function Brand() {
  return (
    <span className="brand-lockup">
      <span className="brand-mark" aria-hidden />
      edmo<span className="brand-number">360</span>
    </span>
  );
}
export function EmptyOnboardingIllustration() {
  return <div className="targets-art" aria-hidden />;
}
export function EventThumbnail({
  eventType,
  index = 0,
  compact = false,
}: {
  eventType: string;
  index?: number;
  compact?: boolean;
}) {
  const art = compact
    ? "tile" + (index % 7)
    : (["sun", "hills", "paper", "dawn", "arcs"][index % 5] ??
      (eventType === "Webinar" ? "sun" : "hills"));
  return (
    <div
      aria-hidden
      className="event-thumb"
      style={{ backgroundImage: "url(/art/" + art + ".webp)" }}
    />
  );
}
export function AppShell({
  activeNav,
  children,
}: {
  activeNav: "overview" | "campaigns" | "activity";
  children: React.ReactNode;
}) {
  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Workspace navigation">
        <div className="sidebar-top">
          <Link href="/" className="sidebar-brand">
            <Brand />
          </Link>

          <div className="workspace-pill">
            <Landmark
              size={21}
              className="university-mark"
              aria-hidden="true"
            />
            <span>Connected University</span>
          </div>

          <nav className="sidebar-nav">
            <Link
              href="/"
              className={
                activeNav === "overview" ? "nav-item active" : "nav-item"
              }
            >
              <LayoutDashboard size={19} aria-hidden="true" />
              <span>Overview</span>
            </Link>
            <Link
              href="/campaigns"
              className={
                activeNav === "campaigns" ? "nav-item active" : "nav-item"
              }
            >
              <FolderKanban size={19} aria-hidden="true" />
              <span>Campaigns</span>
            </Link>
            <Link
              href="/activity"
              className={
                activeNav === "activity" ? "nav-item active" : "nav-item"
              }
            >
              <Activity size={19} aria-hidden="true" />
              <span>Activity</span>
            </Link>
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="profile-row">
            <div className="profile-info">
              <span className="avatar-initials" aria-hidden="true">
                JM
              </span>
              <div className="min-w-0">
                <p className="profile-name">Jordan Miller</p>
                <p className="profile-role">Marketing</p>
              </div>
            </div>
            <form action={signOut}>
              <button
                type="submit"
                className="signout-btn"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut size={15} />
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <div className="mobile-topbar">
          <Link href="/" className="sidebar-brand p-0">
            <Brand />
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted">Connected U</span>
            <form action={signOut}>
              <button className="signout-btn" aria-label="Sign out">
                <LogOut />
              </button>
            </form>
          </div>
        </div>

        <div className="shell-main">
          <div className="shell-inner workspace">{children}</div>
        </div>

        <nav className="mobile-bottomnav" aria-label="Mobile navigation">
          <Link
            href="/"
            className={
              activeNav === "overview"
                ? "mobile-nav-link active"
                : "mobile-nav-link"
            }
          >
            <LayoutDashboard size={17} />
            <span>Overview</span>
          </Link>
          <Link
            href="/campaigns"
            className={
              activeNav === "campaigns"
                ? "mobile-nav-link active"
                : "mobile-nav-link"
            }
          >
            <FolderKanban size={17} />
            <span>Campaigns</span>
          </Link>
          <Link href="/campaigns/new" className="mobile-nav-link">
            <Plus size={17} />
            <span>Create</span>
          </Link>
          <Link
            href="/activity"
            className={
              activeNav === "activity"
                ? "mobile-nav-link active"
                : "mobile-nav-link"
            }
          >
            <Activity size={17} />
            <span>Activity</span>
          </Link>
        </nav>
      </div>
    </div>
  );
}
