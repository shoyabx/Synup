import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Synup | Automated Sign-ups",
  description: "Schedule automated signups driven by OpenClaw",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <div className="bg-orb orb-1"></div>
        <div className="bg-orb orb-2"></div>
        <div className="container">
          {children}
        </div>
      </body>
    </html>
  );
}
