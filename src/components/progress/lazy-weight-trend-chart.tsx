"use client";

import { memo } from "react";
import { WeightTrendChart } from "@/components/progress/weight-trend-chart";

export const LazyWeightTrendChart = memo(function LazyWeightTrendChart(props: {
  data: { label: string; value: number; trend: number }[];
}) {
  return <WeightTrendChart {...props} />;
});
