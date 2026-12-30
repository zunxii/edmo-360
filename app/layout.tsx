import "@fontsource-variable/geist/index.css";
import "./globals.css";
import "./studio.css";

export const metadata = {
  title: "EDMO 360 · Connected University",
  description: "Admissions campaign planner",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <main>{children}</main>
      </body>
    </html>
  );
}
