import { QuickActions } from "@/components/molecules/quick-actions"
import { CategoryRankChart } from "@/components/organisms/category-rank-chart"
import { RefundReturnRateChart } from "@/components/organisms/refund-return-rate-chart"
import { RevenueChart } from "@/components/organisms/revenue-chart"
import { DashboardStats } from "@/components/organisms/stats"

export function Dashboard() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
      <DashboardStats />
      <RevenueChart />
      <RefundReturnRateChart />
      <CategoryRankChart />
      <QuickActions />
    </div>
  )
}
