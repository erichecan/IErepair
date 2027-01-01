import type { Metadata } from "next";

import "./globals.css";
import "./retail.css";

export const metadata: Metadata = {
  title: "Fonfix — Phone and Device Repairs",
  applicationName: "Fonfix",
  icons: { icon: "/fonfix-mark.svg" },
  description:
    "Phone, tablet, laptop and wearable repairs with Fonfix repair centres in Ireland.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IE">
      <body>{children}</body>
    </html>
  );
}
