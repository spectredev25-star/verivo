import type { ReactNode } from "react";
import PolicyFooter from "@/components/storefront/policy-footer";

export default function StorefrontLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <PolicyFooter />
    </>
  );
}
