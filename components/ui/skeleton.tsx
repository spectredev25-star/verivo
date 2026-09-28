import * as React from "react";

interface SkeletonProps
  extends React.HTMLAttributes<HTMLDivElement> {}

export function Skeleton({
  className = "",
  ...props
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`
        animate-pulse rounded-md bg-slate-200
        ${className}
      `}
      {...props}
    />
  );
}