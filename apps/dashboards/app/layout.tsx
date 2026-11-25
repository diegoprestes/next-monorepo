import type { Metadata } from "next";
import { Navbar, shellClassName } from "@repo/shared";

export const metadata: Metadata = {
  title: "Dashboards",
  description: "Dashboards",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className={shellClassName}>
        <Navbar current="dashboards" />
        {children}
      </body>
    </html>
  );
}
