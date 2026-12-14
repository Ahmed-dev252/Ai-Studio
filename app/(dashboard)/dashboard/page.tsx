
import WelcomeCard from "@/components/dashboard/WelcomeCard";
import FeatureCards from "@/components/dashboard/FeatureCards";
import RecentActivity from "@/components/dashboard/RecentActivity";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-9">

      {/* Page heading */}
      <div>
        <p className="text-sm font-semibold text-violet-600">
          OVERVIEW
        </p>

        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          Dashboard
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Manage your documents and creative AI tools
          from one place.
        </p>
      </div>

      {/* Welcome section */}
      <WelcomeCard />

      {/* Main AI features */}
      <section>
        <div className="mb-5">
          <h2 className="text-xl font-bold text-slate-900">
            Your AI Tools
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Choose a tool to get started.
          </p>
        </div>

        <FeatureCards />
      </section>

      {/* Activity */}
      <RecentActivity />

    </div>
  );
}
