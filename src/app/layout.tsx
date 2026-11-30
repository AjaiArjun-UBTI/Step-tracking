import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Step Tracking",
  description: "A friendly team step-count challenge.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
