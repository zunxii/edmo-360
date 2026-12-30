import Link from "next/link";
import {
  Activity,
  FolderKanban,
  Landmark,
  LayoutDashboard,
  LogOut,
  Plus,
} from "lucide-react";
import { signOut } from "./login/actions";

export function EdmoMark({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 7.5L11.5 3.5L19.5 7.5L12 11.5L4 7.5Z"
        fill="#ED6944"
      />
      <path
        d="M4 7.5V15.5L12 19.5V11.5L4 7.5Z"
        fill="#D65331"
      />
      <path
        d="M19.5 7.5V15.5L12 19.5V11.5L19.5 7.5Z"
        fill="#F49173"
      />
    </svg>
  );
}

export function AttentionIllustration() {
  return (
    <svg
      width="56"
      height="48"
      viewBox="0 0 56 48"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="40" cy="14" r="7" fill="#ED6944" opacity="0.9" />
      <path
        d="M8 34C18 34 22 20 34 20"
        stroke="#1C1C1A"
        strokeWidth="1.2"
        strokeDasharray="2.5 2.5"
      />
      <path
        d="M10 18L30 12L24 31L18 24L10 18Z"
        fill="#FFFFFF"
        stroke="#1C1C1A"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path
        d="M30 12L18 24"
        stroke="#1C1C1A"
        strokeWidth="1.15"
      />
    </svg>
  );
}

export function EmptyOnboardingIllustration() {
  return (
    <svg
      width="220"
      height="112"
      viewBox="0 0 220 112"
      fill="none"
      aria-hidden="true"
      className="mx-auto"
    >
      <rect
        x="16"
        y="34"
        width="48"
        height="60"
        rx="6"
        fill="#FFF0E9"
        stroke="#1C1C1A"
        strokeWidth="1.25"
      />
      <line x1="25" y1="48" x2="54" y2="48" stroke="#1C1C1A" strokeWidth="1.25" />
      <line x1="25" y1="57" x2="48" y2="57" stroke="#706F69" strokeWidth="1.25" />
      <line x1="25" y1="66" x2="44" y2="66" stroke="#706F69" strokeWidth="1.25" />
      <path
        d="M66 56C92 34 114 32 138 42"
        stroke="#706F69"
        strokeWidth="1.25"
        strokeDasharray="3 3"
      />
      <path
        d="M96 34L120 26L108 48L104 39L96 34Z"
        fill="#ED6944"
        stroke="#1C1C1A"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="174" cy="24" r="10" fill="#FFF0E9" stroke="#ED6944" strokeWidth="1.2" />
      <path
        d="M142 94V54C142 43 151 35 162 35C173 35 182 43 182 54V94"
        fill="#EEF4EF"
        stroke="#1C1C1A"
        strokeWidth="1.25"
      />
      <path
        d="M153 94V64C153 59 157 55 162 55C167 55 171 59 171 64V94"
        fill="#FFFFFF"
        stroke="#1C1C1A"
        strokeWidth="1.25"
      />
      <line x1="12" y1="94" x2="208" y2="94" stroke="#E8E7E3" strokeWidth="1.5" />
    </svg>
  );
}

export function EventThumbnail({ eventType }: { eventType: string }) {
  if (eventType === "Webinar") {
    return (
      <div className="event-thumb bg-apricot">
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
          <circle cx="11" cy="11" r="6" fill="#ED6944" opacity="0.25" />
          <circle cx="11" cy="11" r="3" fill="#ED6944" />
        </svg>
      </div>
    );
  }
  if (eventType === "Campus tour") {
    return (
      <div className="event-thumb bg-sage-bg">
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
          <path
            d="M5 17V10C5 6.7 7.7 4 11 4C14.3 4 17 6.7 17 10V17"
            stroke="#4A7856"
            strokeWidth="1.5"
          />
          <circle cx="11" cy="11" r="2" fill="#4A7856" />
        </svg>
      </div>
    );
  }
  if (eventType === "Open house") {
    return (
      <div className="event-thumb bg-[#F6EFE6]">
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
          <rect
            x="5"
            y="6"
            width="12"
            height="10"
            rx="2"
            stroke="#9C7A4C"
            strokeWidth="1.5"
          />
          <path d="M5 10H17" stroke="#9C7A4C" strokeWidth="1.5" />
        </svg>
      </div>
    );
  }
  return (
    <div className="event-thumb bg-sidebar">
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
        <path
          d="M5 15L11 6L17 15H5Z"
          stroke="#706F69"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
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
            <EdmoMark size={22} />
            <span className="wordmark-group">
              <span className="wordmark-text">edmo</span>
              <span className="wordmark-360">360</span>
            </span>
          </Link>

          <div className="workspace-pill">
            <Landmark size={14} className="text-muted" aria-hidden="true" />
            <span>Connected University</span>
          </div>

          <nav className="sidebar-nav">
            <Link
              href="/"
              className={activeNav === "overview" ? "nav-item active" : "nav-item"}
            >
              <LayoutDashboard size={16} aria-hidden="true" />
              <span>Overview</span>
            </Link>
            <Link
              href="/campaigns"
              className={
                activeNav === "campaigns" ? "nav-item active" : "nav-item"
              }
            >
              <FolderKanban size={16} aria-hidden="true" />
              <span>Campaigns</span>
            </Link>
            <Link
              href="/activity"
              className={activeNav === "activity" ? "nav-item active" : "nav-item"}
            >
              <Activity size={16} aria-hidden="true" />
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
            <EdmoMark size={20} />
            <span className="wordmark-group">
              <span className="wordmark-text">edmo</span>
              <span className="wordmark-360">360</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted">Connected U</span>
            <span className="avatar-initials size-7 text-[11px]">JM</span>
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
