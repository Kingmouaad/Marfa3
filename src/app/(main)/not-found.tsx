import { Empty } from "@/components/empty";

export default function NotFound() {
  return (
    <Empty title="This book has sailed" href="/search" action="Browse all books">
      The page you asked for is not here. It may have been removed.
    </Empty>
  );
}
