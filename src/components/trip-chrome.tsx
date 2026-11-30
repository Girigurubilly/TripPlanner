import type { ReactNode } from "react";

/** Shared shelf-style section head: title, small English sublabel, hairline. */
export function SecHead({
  title,
  en,
  aside,
  as = "h2",
}: {
  title: string;
  en?: string;
  aside?: ReactNode;
  as?: "h1" | "h2" | "h3";
}) {
  const Tag = as;
  return (
    <div className={as === "h1" ? "sec-head sec-head-lg" : "sec-head"}>
      <Tag>{title}</Tag>
      {en ? <span className="sec-en">{en}</span> : null}
      <span className="sec-line" aria-hidden="true" />
      {aside ? <span className="sec-aside">{aside}</span> : null}
    </div>
  );
}
