import type { SVGProps } from "react";

type Props = SVGProps<SVGSVGElement> & { size?: number };
function glyph(path: string, solid = false) {
  return function Glyph({ size = 18, ...props }: Props) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        aria-hidden="true"
        fill={solid ? "currentColor" : "none"}
        stroke={solid ? "none" : "currentColor"}
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...props}
      >
        <path d={path} />
      </svg>
    );
  };
}
export const ArrowRight = glyph("M3 12H21M14 5l7 7-7 7");
export const ChevronRight = glyph("M9 5l7 7-7 7");
export const ChevronDown = glyph("M5 9l7 7 7-7");
export const Plus = glyph("M12 3v18M3 12h18");
export const X = glyph("M5 5l14 14M5 19 19 5");
export const Check = glyph("M3 12l6 6L21 6");
const circle = "M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0";
export const CheckCircle2 = glyph(circle + "M7 12l3 3 7-7");
export const Clock = glyph(circle + "M12 5v8l4 2");
export const Info = glyph(circle + "M11 11h1v6h1M12 7v.3");
export const LayoutDashboard = glyph(
  "M2 6Q2 3 5 3H19Q22 3 22 6V18Q22 21 19 21H5Q2 21 2 18ZM2 9H22M9 9V21",
);
export const FolderKanban = glyph(
  "M2 6Q2 3 5 3H10L13 6H19Q22 6 22 9V18Q22 21 19 21H5Q2 21 2 18ZM2 10H22",
);
export const Activity = glyph("M1 13h5l3-10 6 18 3-10 1 2h4");
export const Landmark = glyph(
  "M1 8L12 1 23 8V9H1ZM3 10H6V20H3ZM10.5 10H13.5V20H10.5ZM18 10H21V20H18ZM1 21H23V23H1Z",
  true,
);
export const LogOut = glyph(
  "M11 3H5Q3 3 3 5V19Q3 21 5 21H11M9 12H22L17 7M22 12L17 17",
);
export const Mail = glyph(
  "M4 4H20Q22 4 22 6V18Q22 20 20 20H4Q2 20 2 18V6Q2 4 4 4ZM3 6L12 13 21 6",
);
const eye =
  "M1 12Q12 -5 23 12 12 29 1 12ZM15.5 12a3.5 3.5 0 1 0-7 0 3.5 3.5 0 1 0 7 0";
export const Eye = glyph(eye);
export const EyeOff = glyph(eye + "M3 2L21 22");
export const Search = glyph("M18 10.5a8 8 0 1 0-16 0 8 8 0 1 0 16 0M16 16l6 6");
export const Layers = glyph(
  "M1 7L12 1.5 23 7 12 12.5ZM1 12L12 17.5 23 12M1 17L12 22.5 23 17",
);
export const Rocket = glyph("M1 10L23 1 14 23 10 14ZM10 14L23 1");
export const Celebrate = glyph(
  "M2 22L8 6 18 16ZM14 8L18 4M12 4L11 1M18 10L22 9M21 14L22 15M5 4L4 3",
);
export const FileText = glyph("M4 2H14L20 8V22H4ZM14 2V8H20M8 12H16M8 16H13");
export const List = glyph("M3 6H4M8 6H21M3 12H4M8 12H21M3 18H4M8 18H21");
export const LayoutGrid = glyph(
  "M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z",
);
export const AlertTriangle = glyph("M12 2L23 21H1ZM12 9V14M12 17V17.3");
export const Lock = glyph("M4 10H20V22H4ZM7 10V7A5 5 0 0 1 17 7V10M12 15V17");
export const Edit3 = glyph("M3 16L17 2 22 7 8 21 2 22ZM14 5L19 10");
export const RefreshCw = glyph(
  "M3 11A9 9 0 0 1 20 8L21 3M20 8H15M21 13A9 9 0 0 1 4 16L3 21M4 16H9",
);
export const RotateCcw = glyph("M2 3V9H8M2 9A10 10 0 1 1 4 18");
export const History = glyph("M2 3V9H8M2 9A10 10 0 1 1 4 18M12 7V13L16 15");
export const Monitor = glyph("M2 3H22V17H2ZM12 17V21M7 21H17");
export const Smartphone = glyph("M6 2H18V22H6ZM11 19H13");
export const LayoutTemplate = glyph("M2 3H22V21H2ZM2 9H22M6 6H7M10 6H11");
export const Picture = glyph(
  "M2 3H22V21H2ZM2 18L8 12 11 15 16 10 22 16M10 8A1.5 1.5 0 1 1 7 8 1.5 1.5 0 1 1 10 8",
);
export const Users = glyph(
  "M2 21V19Q2 14 10 14T18 19V21M14 7A4 4 0 1 1 6 7 4 4 0 1 1 14 7M17 4Q23 7 17 11M19 15Q23 16 22 21",
);
export const Megaphone = glyph(
  "M2 9L10 8 21 3V19L10 15 2 14ZM6 15L8 21H11L10 15",
);
export const Sparkles = glyph("M2 6H22V21H2ZM6 3H18M2 12H8L10 15H14L16 12H22");
export const Target = glyph(
  "M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M12 1V6M12 18V23M1 12H6M18 12H23M12 12v.1",
);
const Meta = glyph(
  "M11 9C7 2 3 8 3 15Q3 21 7 17L14 7C18 3 22 12 21 16Q20 21 16 16L11 9M2 16C1 10 6 1 10 7L17 17Q21 21 22 15",
);
function Google({ size = 18, ...props }: Props) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="google-mark"
      aria-hidden="true"
      width={size}
      height={size}
      fill="currentColor"
      {...props}
    >
      <path d="M2 7A11 11 0 0 1 20 4L17 7Q10 2 6 10Z" />
      <path d="M2 7L6 10Q5 12 6 14L2 17Q0 12 2 7" />
      <path d="M2 17L6 14Q9 21 17 17L20 20A11 11 0 0 1 2 17" />
      <path d="M20 20L17 17Q18 16 18 14H12V10H23Q24 16 20 20" />
    </svg>
  );
}
const LinkedIn = glyph(
  "M3 8H7V21H3ZM7.3 4.3a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 1 1 4.6 0M10 8H14V10C16 6 22 7 22 13V21H18V14Q18 9 14 13V21H10Z",
  true,
);
const Share = glyph(
  "M8 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0M22 5a3 3 0 1 0-6 0 3 3 0 1 0 6 0M22 19a3 3 0 1 0-6 0 3 3 0 1 0 6 0M8 11L16 6M8 13L16 18",
);
export const channelIcons: Record<string, typeof Mail> = {
  "Meta Ads": Meta,
  "Google Search": Google,
  LinkedIn,
  Retargeting: Target,
  Email: Mail,
  "Organic social": Share,
};
