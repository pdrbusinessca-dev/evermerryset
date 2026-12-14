import type { ComponentProps } from "react";

/** 12-column site grid. Children opt into columns with col-span-*. */
export function Container({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      className={`mx-auto w-full max-w-(--container-site) px-5 sm:px-8 ${className}`}
      {...props}
    />
  );
}

export function Grid({ className = "", ...props }: ComponentProps<"div">) {
  return <div className={`grid grid-cols-4 gap-x-5 sm:grid-cols-12 sm:gap-x-8 ${className}`} {...props} />;
}
