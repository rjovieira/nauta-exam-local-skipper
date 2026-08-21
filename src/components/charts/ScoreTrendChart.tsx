import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import { useAppTheme } from '@/theme';
import { OVERALL_MIN_PASS } from '@/data/subjects';
import type { TrendPoint } from '@/utils/stats';

interface ScoreTrendChartProps {
  points: TrendPoint[];
  height?: number;
}

const PADDING = { top: 16, right: 16, bottom: 26, left: 34 };

/**
 * Score over attempts. One series, so no legend — the section title names it.
 * The pass threshold is drawn as a labelled reference line because "did this
 * attempt pass" is the question the chart exists to answer.
 */
export default function ScoreTrendChart({ points, height = 200 }: ScoreTrendChartProps) {
  const theme = useAppTheme();
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  const geometry = useMemo(() => {
    if (width === 0 || points.length === 0) return null;

    const plotWidth = width - PADDING.left - PADDING.right;
    const plotHeight = height - PADDING.top - PADDING.bottom;
    const step = points.length > 1 ? plotWidth / (points.length - 1) : 0;

    const x = (index: number) =>
      points.length > 1 ? PADDING.left + index * step : PADDING.left + plotWidth / 2;
    // Y axis is pinned to 0–100: percentages are absolute, and a floating
    // baseline would exaggerate small differences.
    const y = (value: number) => PADDING.top + plotHeight * (1 - value / 100);

    const coords = points.map((point, index) => ({ x: x(index), y: y(point.percentage), point }));
    const line = coords
      .map((coord, index) => `${index === 0 ? 'M' : 'L'}${coord.x.toFixed(2)},${coord.y.toFixed(2)}`)
      .join(' ');
    const area = `${line} L${coords[coords.length - 1].x.toFixed(2)},${(PADDING.top + plotHeight).toFixed(2)} L${coords[0].x.toFixed(2)},${(PADDING.top + plotHeight).toFixed(2)} Z`;

    return { coords, line, area, y, plotWidth, plotHeight, step };
  }, [width, height, points]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        wrapper: { width: '100%' },
        axisLabel: {
          position: 'absolute',
          ...theme.type.caption,
          color: theme.colors.textMuted,
          fontVariant: ['tabular-nums'],
        },
        tooltip: {
          position: 'absolute',
          pointerEvents: 'none',
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: 6,
          borderRadius: theme.radius.sm,
          backgroundColor: theme.colors.bgElevated,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: theme.colors.borderStrong,
          ...theme.shadow('md'),
        },
        tooltipScore: {
          fontFamily: theme.fontFamily.headingSemibold,
          fontSize: theme.fontSize.sm,
          color: theme.colors.text,
        },
        tooltipDate: { ...theme.type.caption, color: theme.colors.textMuted },
        hitTarget: { position: 'absolute' },
        endLabel: {
          position: 'absolute',
          pointerEvents: 'none',
          fontFamily: theme.fontFamily.headingSemibold,
          fontSize: theme.fontSize.sm,
          color: theme.colors.text,
        },
      }),
    [theme],
  );

  const active = selected !== null ? geometry?.coords[selected] : null;

  return (
    <View
      style={styles.wrapper}
      onLayout={onLayout}
      accessibilityLabel={`Gráfico de evolução: ${points.length} tentativas, última pontuação ${
        points[points.length - 1]?.percentage ?? 0
      } por cento`}
    >
      <Svg width="100%" height={height}>
        <Defs>
          <LinearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={theme.colors.primary} stopOpacity={theme.isDark ? 0.34 : 0.22} />
            <Stop offset="1" stopColor={theme.colors.primary} stopOpacity={0} />
          </LinearGradient>
        </Defs>

        {/* Recessive gridlines at 25% intervals. */}
        {[0, 25, 50, 75, 100].map((value) => {
          const yPos = PADDING.top + (height - PADDING.top - PADDING.bottom) * (1 - value / 100);
          return (
            <Line
              key={value}
              x1={PADDING.left}
              y1={yPos}
              x2={width - PADDING.right}
              y2={yPos}
              stroke={theme.colors.border}
              strokeWidth={1}
            />
          );
        })}

        {/* Pass threshold — the line that decides pass or fail. */}
        <Line
          x1={PADDING.left}
          y1={PADDING.top + (height - PADDING.top - PADDING.bottom) * (1 - OVERALL_MIN_PASS / 100)}
          x2={width - PADDING.right}
          y2={PADDING.top + (height - PADDING.top - PADDING.bottom) * (1 - OVERALL_MIN_PASS / 100)}
          stroke={theme.colors.textMuted}
          strokeWidth={1.5}
          strokeDasharray="4 4"
        />

        {geometry ? (
          <G>
            <Path d={geometry.area} fill="url(#scoreFill)" />
            <Path
              d={geometry.line}
              stroke={theme.colors.primary}
              strokeWidth={2}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {geometry.coords.map((coord, index) => {
              const isActive = selected === index;
              const isLast = index === geometry.coords.length - 1;
              // Only endpoints and the selected point get a marker, so a long
              // history stays legible instead of turning into a bead string.
              if (!isActive && !isLast && geometry.coords.length > 12) return null;
              return (
                <Circle
                  key={coord.point.date + index}
                  cx={coord.x}
                  cy={coord.y}
                  r={isActive ? 6 : 4.5}
                  fill={coord.point.passed ? theme.colors.success : theme.colors.danger}
                  // 2px surface ring keeps overlapping marks separable.
                  stroke={theme.colors.surface}
                  strokeWidth={2}
                />
              );
            })}
          </G>
        ) : null}
      </Svg>

      {/*
        Hit targets live outside the SVG on purpose. Putting `onPress` on an
        SVG element pulls in react-native-svg's touch mixin, which on web
        forwards responder props to the DOM and logs "Unknown event handler
        property" errors plus a TouchableMixin deprecation.
      */}
      {geometry
        ? geometry.coords.map((coord, index) => (
            <Pressable
              key={`hit-${index}`}
              onPress={() => setSelected(selected === index ? null : index)}
              accessibilityRole="button"
              accessibilityLabel={`${new Date(coord.point.date).toLocaleDateString('pt-PT', {
                day: '2-digit',
                month: 'long',
              })}: ${coord.point.percentage}%, ${coord.point.passed ? 'aprovado' : 'reprovado'}`}
              style={[
                styles.hitTarget,
                {
                  left: coord.x - Math.max(12, geometry.step / 2),
                  top: PADDING.top,
                  width: Math.max(24, geometry.step),
                  height: height - PADDING.top - PADDING.bottom,
                },
              ]}
            />
          ))
        : null}

      {/* Y axis ticks. */}
      {[0, 50, 100].map((value) => (
        <Text
          key={value}
          style={[
            styles.axisLabel,
            {
              left: 0,
              top:
                PADDING.top +
                (height - PADDING.top - PADDING.bottom) * (1 - value / 100) -
                7,
            },
          ]}
        >
          {value}
        </Text>
      ))}

      {active ? (
        <View
          style={[
            styles.tooltip,
            {
              left: Math.max(0, Math.min(active.x - 48, width - 110)),
              top: Math.max(0, active.y - 52),
            },
          ]}
        >
          <Text style={styles.tooltipScore}>{active.point.percentage}%</Text>
          <Text style={styles.tooltipDate}>
            {new Date(active.point.date).toLocaleDateString('pt-PT', {
              day: '2-digit',
              month: 'short',
            })}
          </Text>
        </View>
      ) : null}

      {/* Direct label on the most recent value instead of labelling every point. */}
      {geometry && !active ? (
        <Text
          style={[
            styles.endLabel,
            {
              right: 0,
              top: Math.max(0, geometry.coords[geometry.coords.length - 1].y - 22),
            },
          ]}
        >
          {points[points.length - 1].percentage}%
        </Text>
      ) : null}

    </View>
  );
}
