import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Navbar, shellClassName } from "@repo/shared";

export const metadata: Metadata = {
  title: "Whiteboards",
  description: "Whiteboards",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className={shellClassName}>
        <Navbar current="whiteboards" />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
