export default function Loading() {
  return (
    <div className="flex flex-col gap-4" role="status" aria-label="Loading">
      <div className="skeleton-dark -mx-4 h-56 rounded-b-[32px]" />
      <div className="card skeleton h-28" />
      <div className="card skeleton h-48" style={{ animationDelay: "120ms" }} />
    </div>
  );
}
