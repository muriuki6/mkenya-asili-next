import { Container } from "@/components/ui/Container";

export default function JournalLayout({ children }: { children: React.ReactNode }) {
  return <Container className="py-12 lg:py-16">{children}</Container>;
}
