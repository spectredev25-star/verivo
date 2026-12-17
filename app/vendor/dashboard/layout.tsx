import type { ReactNode } from "react";
import VendorMobileNav from "@/components/vendor/vendor-mobile-nav";

export default function VendorDashboardLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <VendorMobileNav />
      {children}
    </>
  );
}
