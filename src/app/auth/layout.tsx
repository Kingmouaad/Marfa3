import { Brand } from "@/components/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth">
      <Brand />
      {children}
      <div className="water" aria-hidden="true" />
    </main>
  );
}
