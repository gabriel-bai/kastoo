import { AppHeader, AppMain } from "@/components/layouts/app-header";

export default function OnboardingLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-background-marketing">
      <AppHeader homeHref="/onboarding" />
      <AppMain>
        <div className="mx-auto max-w-2xl">{children}</div>
      </AppMain>
    </div>
  );
}
