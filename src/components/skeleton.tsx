export function GridSkeleton() {
  return (
    <div className="grid" role="status" aria-label="Loading books">
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i} className="skeleton">
          <span />
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}
