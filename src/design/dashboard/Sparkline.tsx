import { LineChart } from 'react-native-gifted-charts';
import { View } from 'react-native';

import { colors } from '../tokens';

type Props = {
  /** One point per round, oldest first — 1 for first-try, 0 for guided. */
  values: number[];
  color?: string;
  width?: number;
  height?: number;
};

/**
 * A minimal-chrome recall trend line — no axes, no gridlines, no gradient
 * fill (CLAUDE.md: no gradients). Caller decides the empty-state copy for
 * "not enough rounds yet" (see FamilyMemberCard) — this component only
 * renders once there's something worth drawing.
 */
export function Sparkline({ values, color = colors.steady, width = 110, height = 36 }: Props) {
  const data = values.map((value) => ({ value }));

  return (
    <View accessible accessibilityLabel={describeTrend(values)}>
      <LineChart
        data={data}
        width={width}
        height={height}
        thickness={2}
        color={color}
        curved
        hideDataPoints
        hideRules
        hideYAxisText
        hideAxesAndRules
        yAxisThickness={0}
        xAxisThickness={0}
        initialSpacing={4}
        endSpacing={4}
        spacing={width / Math.max(1, data.length - 1)}
        disableScroll
        adjustToWidth
      />
    </View>
  );
}

/** Qualitative a11y description — never a raw percentage read aloud as a score. */
function describeTrend(values: number[]): string {
  if (values.length === 0) return 'No recent rounds yet';
  const share = values.reduce((sum, v) => sum + v, 0) / values.length;
  if (share >= 0.8) return 'Recall trend: mostly remembered';
  if (share >= 0.5) return 'Recall trend: steady';
  return 'Recall trend: a little harder lately';
}
