
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact | Mohd Azad",
  description: "Get in touch with Mohd Azad, Full Stack Developer.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
