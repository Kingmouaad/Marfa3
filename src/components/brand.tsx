import Link from "next/link";

export function Brand() {
  return (
    <Link className="brand" href="/" aria-label="Marfa3, home">
      <span>
        Marfa<b>3</b>
      </span>
      <span className="brand-ar" lang="ar" dir="rtl">مرفأ</span>
    </Link>
  );
}
