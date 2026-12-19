import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: { default: "OrbitDesk — Make good work move", template: "%s · OrbitDesk" },
  description: "A thoughtful project workspace for teams that want to spend less time coordinating and more time making progress.",
  applicationName: "OrbitDesk",
  openGraph: { type: "website", siteName: "OrbitDesk", title: "OrbitDesk — Make good work move", description: "Project tracking that keeps the whole team moving." },
  twitter: { card: "summary_large_image", title: "OrbitDesk — Make good work move", description: "Project tracking that keeps the whole team moving." },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
