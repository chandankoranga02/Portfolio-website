import ConsoleShell from "@/modules/console/components/ConsoleShell";

export const metadata = {
  title: "Console | Private Vault",
  robots: { index: false, follow: false },
};

export default function ConsoleLayout({ children }) {
  return <ConsoleShell>{children}</ConsoleShell>;
}
