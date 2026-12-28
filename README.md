<div align="center">
  <a href="https://tury.dev"><img src="https://tury.dev/logo.svg" alt="Turystack" width="88" height="88" /></a>
  <h1>@turystack/react-charts</h1>
  <p>Charts for React, drawn with ECharts and coloured by the theme of react-ui.</p>
  <p>
    <a href="https://www.npmjs.com/package/@turystack/react-charts"><img src="https://img.shields.io/npm/v/@turystack/react-charts" alt="npm version" /></a>
    <a href="https://github.com/turystack/react-charts/actions/workflows/typecheck.yml"><img src="https://github.com/turystack/react-charts/actions/workflows/typecheck.yml/badge.svg?branch=main" alt="Typecheck and Lint" /></a>
    <a href="https://github.com/turystack/react-charts/actions/workflows/tests.yml"><img src="https://github.com/turystack/react-charts/actions/workflows/tests.yml/badge.svg?branch=main" alt="Tests" /></a>
    <a href="https://github.com/turystack/react-charts/actions/workflows/build.yml"><img src="https://github.com/turystack/react-charts/actions/workflows/build.yml/badge.svg?branch=main" alt="Build" /></a>
    <a href="https://github.com/turystack/react-charts/actions/workflows/tests.yml"><img src="https://img.shields.io/badge/coverage-%E2%89%A585%25%20per%20file-brightgreen" alt="Coverage of at least 85% in every file" /></a>
    <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&amp;logoColor=white" alt="TypeScript" /></a>
    <a href="https://github.com/turystack/react-charts/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" /></a>
  </p>
  <p>
    <a href="https://tury.dev/libs/react-charts">Documentation</a> ·
    <a href="https://www.npmjs.com/package/@turystack/react-charts">npm</a> ·
    <a href="https://github.com/turystack/react-charts/issues">Issues</a>
  </p>
</div>

## What it solves

- **Lines, areas, bars and donuts** from one `Chart` component.
- **Sparklines** for a number that needs a trend beside it.
- **The colours of the theme:** light and dark follow the host.
- **States included:** loading, empty and a comparison with the previous period.
- **Read aloud:** `title` is required and reaches assistive tech.

## Installation

```bash
pnpm add @turystack/react-charts
```

The host application provides `react` and `react-dom` 19+. The colour tokens (`--chart-1…5`, `--border`, `--muted-foreground`…) come from `@turystack/react-ui/styles.css`, which the host loads first; light and dark follow the host theme.

## Example

```tsx
import { Chart } from '@turystack/react-charts'
import '@turystack/react-ui/styles.css'
import '@turystack/react-charts/styles.css'

export function Revenue() {
  return (
    <Chart
      data={[
        { month: 'Jan', revenue: 1200 },
        { month: 'Feb', revenue: 1850 },
        { month: 'Mar', revenue: 1640 },
      ]}
      emptyText="No revenue yet"
      loadingText="Loading the revenue"
      series={[{ key: 'revenue', label: 'Revenue' }]}
      title="Revenue by month"
      type="bar"
      xKey="month"
    />
  )
}
```

## Overview

TuryStack charts for React on the web. One ECharts option, built from the props, is drawn in the DOM and themed by react-ui's design tokens.

- `Chart` — line, area or bar over time, with optional stacking, a dashed previous-period series (`compare`), legend, formatted values, and loading/empty states; bars lie down for a ranking (`orientation="horizontal"`), and a donut (`type="donut"`) splits a whole into categories with its share in the tooltip and a `centerLabel` in the hole. `title` is required and read to assistive tech.
- `Sparkline` — a tiny trend line, area or bars for a KPI tile, coloured by `trend`; decorative unless given a `label`.

## Entry points

```ts
import { Chart, Sparkline } from '@turystack/react-charts'
import { Chart, Sparkline } from '@turystack/react-charts/web'
import '@turystack/react-charts/styles.css' // after @turystack/react-ui/styles.css
```

## Theming

Every painted element publishes a `chart-*` class (`chart-frame`, `chart-legend-item`, `chart-tooltip`…), and the root carries `data-height` and `data-type` (plus `data-orientation` on a bar chart, `data-trend` on a sparkline). A theme overrides those classes and the CSS tokens.

## Documentation

Options, API reference and examples:

**https://tury.dev/libs/react-charts**

## Development

```bash
pnpm typecheck
pnpm check
pnpm test
pnpm build
pnpm check:exports
```

## License

[MIT](https://github.com/turystack/react-charts/blob/main/LICENSE) © Turystack
