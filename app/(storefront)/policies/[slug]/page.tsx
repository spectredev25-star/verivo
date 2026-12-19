import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import StorefrontHeader from "@/components/storefront/storefront-header";

const policies = {
  "terms-of-service": {
    title: "Terms of Service",
    file: "terms-of-service.md",
    description: "The terms governing access to and use of the Verivo marketplace.",
  },
  "customer-policy": {
    title: "Customer Policy",
    file: "customer-policy.md",
    description: "The responsibilities and protections that apply when using Verivo as a customer.",
  },
  "vendor-policy": {
    title: "Vendor Policy",
    file: "vendor-policy.md",
    description: "The standards and responsibilities for vendors operating on Verivo.",
  },
} as const;

type PolicySlug = keyof typeof policies;

export function generateStaticParams() {
  return Object.keys(policies).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (!Object.hasOwn(policies, slug)) return { title: "Policy not found | Verivo" };
  const policy = policies[slug as PolicySlug];
  return {
    title: `${policy.title} | Verivo`,
    description: policy.description,
  };
}

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!Object.hasOwn(policies, slug)) notFound();

  const policy = policies[slug as PolicySlug];
  const content = await readFile(
    join(process.cwd(), "content", "policies", policy.file),
    "utf8",
  );

  return (
    <main className="min-h-screen bg-[#0b1120] text-[#F5F1E8]">
      <StorefrontHeader />
      <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <Link
          href="/"
          className="inline-flex text-sm text-[#A8A29A] transition-colors hover:text-[#E5C76B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C76B]"
        >
          ← Back to Verivo
        </Link>
        <div className="mt-8 rounded-3xl border border-[#292621] bg-[#111827] p-5 sm:p-8 lg:p-10">
          <h1 className="mb-7 text-2xl font-bold tracking-tight text-[#F5F1E8] sm:text-3xl">
            {policy.title}
          </h1>
          <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-7 text-[#C8C2B8] [overflow-wrap:anywhere]">
            {content}
          </pre>
        </div>
      </article>
    </main>
  );
}
