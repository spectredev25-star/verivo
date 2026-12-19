import { LayoutDashboard, Package, PackagePlus, ShieldCheck, Store } from "lucide-react";

export const vendorNavigation = [
  { label: "Overview", href: "/vendor/dashboard", icon: LayoutDashboard },
  { label: "Products", href: "/vendor/dashboard/products", icon: Package },
  { label: "Add product", href: "/vendor/dashboard/products/new", icon: PackagePlus },
  { label: "Verification", href: "/vendor/verification", icon: ShieldCheck },
  { label: "Shop", href: "/", icon: Store },
] as const;

export function isVendorNavigationActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/vendor/dashboard/products/new") return pathname === href;
  if (href === "/vendor/dashboard/products") {
    return pathname === href ||
      (pathname.startsWith(`${href}/`) &&
        pathname !== "/vendor/dashboard/products/new");
  }
  if (href === "/vendor/dashboard") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}