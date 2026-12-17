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
          <div className="shell">
            <header className="topbar">
              <div>
                <Link href="/" className="brand">
                  Request Workflow
                </Link>{" "}
                <span className="subtle">Draft · Submitted · Approved · Rejected · Cancelled</span>
              </div>
              <UserSwitcher />
            </header>
            <main>{children}</main>
          </div>
        </CurrentUserProvider>
      </body>
    </html>
  );
}
