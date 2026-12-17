import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { UserSwitcher } from "@/components/UserSwitcher";
import { CurrentUserProvider } from "@/lib/currentUser";

export const metadata: Metadata = {
  title: "Request Workflow",
  description: "Create, submit, and review requests through a controlled workflow.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <CurrentUserProvider>
          <header className="site-header">
            <div className="header-inner">
              <Link href="/" className="brand">
                Request Workflow
              </Link>
              <UserSwitcher />
            </div>
          </header>
          <main className="shell">{children}</main>
        </CurrentUserProvider>
      </body>
    </html>
  );
}
