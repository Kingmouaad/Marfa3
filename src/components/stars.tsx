export function Stars({ value }: { value: number }) {
  return (
    <span className="stars" role="img" aria-label={`${value} out of 5 stars`}>
      ★★★★★
      <span style={{ width: `${value * 20}%` }}>★★★★★</span>
    </span>
  );
}
