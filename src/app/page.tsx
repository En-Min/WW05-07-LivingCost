import { ErrorBoundary } from "@/components/ErrorBoundary";
import { LivingCostExplorer } from "@/components/LivingCostExplorer";

export default function Home() {
  return (
    <ErrorBoundary>
      <LivingCostExplorer />
    </ErrorBoundary>
  );
}
