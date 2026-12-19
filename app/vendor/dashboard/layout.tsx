import type { ReactNode } from "react";
import VendorDashboardNavigation from "@/components/vendor/vendor-dashboard-navigation";

export default function VendorDashboardLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <div className="min-h-screen bg-[#080B12] text-[#F5F1E8]">
      <VendorDashboardNavigation />
      <div className="min-h-screen lg:pl-[260px]">
        {children}
      </div>
    </div>
  );
}