import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "HalfPlate — Meal planning",
  description: "A flexible home for meal planning, groceries and leftovers.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
