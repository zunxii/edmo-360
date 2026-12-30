import "@fontsource-variable/geist/index.css";
import "./globals.css";
import { Landmark } from "lucide-react";

export const metadata = {
  title: "EDMO 360 · Connected University",
  description: "Admissions campaign planner",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header>
          <Landmark aria-hidden size={21} /> Connected University
        </header>
        <main>
          <section>
            <p className="brand">
              EDMO <strong>360</strong>
            </p>
            {children}
          </section>
        </main>
      </body>
    </html>
  );
}
