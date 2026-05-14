import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Interview Question Generator",
  description: "AI-powered interview questions for any job role — live streaming",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav className="nav">
          <span className="nav-logo">Hire<span>IQ</span></span>
          <span className="nav-label">Interview Prep Tool</span>
        </nav>

        {children}

        <footer className="page-footer">
          <p className="footer-note">Powered by <span>Gemini 2.5 Flash</span></p>
          <p className="footer-note">Built with <span>Next.js 14 · TypeScript</span></p>
        </footer>
      </body>
    </html>
  );
}
