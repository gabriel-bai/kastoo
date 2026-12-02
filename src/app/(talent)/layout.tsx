import { AppHeader, AppMain } from "@/components/layouts/app-header";

export default function TalentLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <AppHeader homeHref="/talent-app" />
      <AppMain>{children}</AppMain>
    </div>
  );
}
