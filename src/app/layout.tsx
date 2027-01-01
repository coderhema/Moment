import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { MomentShell } from "@/components/moment/moment-shell";
import "./globals.css";
const inter = Inter({ subsets: ["latin"], variable: "--font-moment" });
export const metadata: Metadata = { title: "Moment | The whole day, together", description: "An honest local prototype for event photo galleries, QR access and photographer delivery workflows." };
const themeScript = `try{const m=localStorage.getItem("moment-theme");if(m==="dark"||m==="light"){document.documentElement.dataset.theme=m;document.documentElement.dataset.astryxTheme=m;document.documentElement.style.colorScheme=m;}}catch{}`;
export default function RootLayout({ children }: { children: React.ReactNode }) { return <html lang="en" className={inter.variable}><head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head><body><MomentShell>{children}</MomentShell></body></html>; }
