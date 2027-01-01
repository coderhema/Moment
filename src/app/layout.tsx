import type { Metadata } from "next";
import { LimePortalProvider } from "@/lib/lime/portal";
import "./globals.css";
import "@/components/lime/styles.css";
import "@winkfold/avatars/styles.css";

export const metadata: Metadata = {
  title: "Moment | Event photos, delivered together",
  description: "A local prototype for private event galleries, QR access and Box-connected delivery.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="lime">
        <LimePortalProvider>{children}</LimePortalProvider>
      </body>
    </html>
  );
}
