import Link from "next/link";

const policyLinks = [
  { href: "/policies/terms-of-service", label: "Terms of Service" },
  { href: "/policies/customer-policy", label: "Customer Policy" },
  { href: "/policies/vendor-policy", label: "Vendor Policy" },
];

export default function PolicyFooter() {
  return (
    <footer aria-label="Verivo policies" className="border-t border-[#292621] bg-[#0b1120]">
      <nav aria-label="Legal and marketplace policies" className="mx-auto flex max-w-7xl flex-wrap gap-x-6 gap-y-3 px-4 py-5 text-sm text-[#A8A29A] sm:px-6 lg:px-8">
        {policyLinks.map((policy) => (
          <Link
            key={policy.href}
            href={policy.href}
            className="transition-colors hover:text-[#E5C76B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C76B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1120]"
          >
            {policy.label}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
