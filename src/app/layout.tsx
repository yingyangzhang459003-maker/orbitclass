import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OrbitClass · Open-Source After-School Classroom OS",
  description:
    "Self-hosted classroom operating system for tutoring centers and after-school study halls: live seating display, 4-light homework tracking, focus timers, point rewards, and holiday skins.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
