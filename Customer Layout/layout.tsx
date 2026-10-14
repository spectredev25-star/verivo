import { ReactNode } from "react";

import Sidebar from "@/components/customer/sidebar";
import Navbar from "@/components/customer/navbar";

interface CustomerLayoutProps {
  children: ReactNode;
}

export default function CustomerLayout({
  children,
}: CustomerLayoutProps) {
  return (
    <div className="min-h-screen bg-[#0B1120] text-[#F5F1E8]">
      <Sidebar />

      <div className="lg:pl-64">
        <Navbar />

        <main className="min-h-[calc(100vh-4rem)] px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}