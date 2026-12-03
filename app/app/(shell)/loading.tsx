import { columns } from "@/components/ui";

export default function Loading() {
  return (
    <div className={columns.page} role="status" aria-label="Loading">
      <div className="contents lg:flex lg:flex-col lg:gap-5">
        <div className="skeleton-dark -mx-4 h-56 rounded-b-[32px] lg:mx-0 lg:h-80 lg:rounded-[28px]" />
        <div className="card skeleton h-28" />
      </div>
      <div className="contents lg:flex lg:flex-col lg:gap-5">
        <div className="card skeleton h-48" style={{ animationDelay: "120ms" }} />
        <div className="card skeleton hidden h-64 lg:block" style={{ animationDelay: "240ms" }} />
      </div>
    </div>
  );
}
