import {
  FARM_WORK_TYPES,
  HARVEST_DESTINATIONS,
  MATURITY_CLASSES,
  PLOT_STATUS,
  type FarmWork,
  type FarmWorkTypeKey,
  type MaturityClassKey,
  type Plot,
  type PlotStatusKey,
} from '@agri-sage/shared'

export function plotStatusDistribution(plots: Plot[]) {
  const map = new Map<PlotStatusKey, number>()
  for (const p of plots) {
    map.set(p.status, (map.get(p.status) || 0) + 1)
  }
  return Object.keys(PLOT_STATUS).map((key) => {
    const k = key as PlotStatusKey
    return {
      name: PLOT_STATUS[k],
      value: map.get(k) || 0,
      key: k,
    }
  }).filter((d) => d.value > 0)
}

export function plotAreaByVariety(plots: Plot[]) {
  const map = new Map<string, number>()
  for (const p of plots) {
    const name = p.variety || '未填品种'
    map.set(name, (map.get(name) || 0) + p.areaMu)
  }
  return [...map.entries()]
    .map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }))
    .sort((a, b) => b.value - a.value)
}

export function maturityClassDistribution(plots: Plot[]) {
  const map = new Map<string, number>()
  for (const p of plots) {
    const key = p.maturityClass || 'unknown'
    map.set(key, (map.get(key) || 0) + 1)
  }
  return [...map.entries()].map(([key, value]) => ({
    name:
      key in MATURITY_CLASSES
        ? MATURITY_CLASSES[key as MaturityClassKey]
        : '未标注',
    value,
  }))
}

export function farmWorkTypeCounts(works: FarmWork[]) {
  const map = new Map<FarmWorkTypeKey, number>()
  for (const w of works) {
    map.set(w.type, (map.get(w.type) || 0) + 1)
  }
  return (Object.keys(FARM_WORK_TYPES) as FarmWorkTypeKey[]).map((key) => ({
    name: FARM_WORK_TYPES[key],
    value: map.get(key) || 0,
    key,
  }))
}

export function harvestByDestination(works: FarmWork[]) {
  const harvest = works.filter((w) => w.type === 'harvest')
  const map = new Map<string, number>()
  for (const w of harvest) {
    const dest = String(w.payload?.destination || 'other')
    map.set(dest, (map.get(dest) || 0) + Number(w.payload?.yieldKg || 0))
  }
  return [...map.entries()].map(([key, value]) => ({
    name:
      key in HARVEST_DESTINATIONS
        ? HARVEST_DESTINATIONS[key as keyof typeof HARVEST_DESTINATIONS]
        : key,
    value: Number(value.toFixed(1)),
  }))
}

export function harvestOutputTrend(works: FarmWork[]) {
  const harvest = works.filter((w) => w.type === 'harvest')
  const map = new Map<string, { kg: number; value: number }>()
  for (const w of harvest) {
    const month = w.date.slice(0, 7)
    const prev = map.get(month) || { kg: 0, value: 0 }
    prev.kg += Number(w.payload?.yieldKg || 0)
    prev.value += Number(w.payload?.outputValue || 0)
    if (!w.payload?.outputValue && w.payload?.unitPrice) {
      prev.value += Number(w.payload.yieldKg || 0) * Number(w.payload.unitPrice || 0)
    }
    map.set(month, prev)
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, v]) => ({
      month,
      kg: Number(v.kg.toFixed(1)),
      value: Number(v.value.toFixed(0)),
    }))
}

export function plotAreaRanking(plots: Plot[], limit = 8) {
  return [...plots]
    .sort((a, b) => b.areaMu - a.areaMu)
    .slice(0, limit)
    .map((p) => ({ name: p.name, value: p.areaMu }))
}

const chartColors = [
  '#2d8a4e',
  '#f5a623',
  '#3b82f6',
  '#ef4444',
  '#8b5cf6',
  '#14b8a6',
  '#f97316',
  '#64748b',
]

export function pieOption(
  data: { name: string; value: number }[],
  title?: string,
) {
  return {
    color: chartColors,
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: {
      bottom: 0,
      type: 'scroll',
      textStyle: { color: '#6b7280', fontSize: 12 },
    },
    series: [
      {
        name: title || '占比',
        type: 'pie',
        radius: ['42%', '68%'],
        center: ['50%', '46%'],
        itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 2 },
        label: { color: '#374151', formatter: '{b}\n{d}%' },
        data,
      },
    ],
  }
}

export function barOption(
  data: { name: string; value: number }[],
  opts?: { unit?: string; color?: string; horizontal?: boolean },
) {
  const names = data.map((d) => d.name)
  const values = data.map((d) => d.value)
  const color = opts?.color || '#2d8a4e'

  if (opts?.horizontal) {
    return {
      color: [color],
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: 100, right: 24, top: 16, bottom: 24 },
      xAxis: {
        type: 'value',
        axisLabel: { color: '#6b7280' },
        splitLine: { lineStyle: { color: '#f3f4f6' } },
      },
      yAxis: {
        type: 'category',
        data: names,
        axisLabel: { color: '#6b7280' },
        axisLine: { show: false },
        axisTick: { show: false },
      },
      series: [
        {
          type: 'bar',
          data: values,
          barMaxWidth: 22,
          itemStyle: { borderRadius: [0, 8, 8, 0] },
          label: {
            show: true,
            position: 'right',
            color: '#6b7280',
            formatter: `{c}${opts?.unit || ''}`,
          },
        },
      ],
    }
  }

  return {
    color: [color],
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: 40, right: 16, top: 24, bottom: 48 },
    xAxis: {
      type: 'category',
      data: names,
      axisLabel: { color: '#6b7280', interval: 0, rotate: names.length > 5 ? 20 : 0 },
      axisLine: { lineStyle: { color: '#e5e7eb' } },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: '#6b7280' },
      splitLine: { lineStyle: { color: '#f3f4f6' } },
    },
    series: [
      {
        type: 'bar',
        data: values,
        barMaxWidth: 36,
        itemStyle: { borderRadius: [8, 8, 0, 0] },
      },
    ],
  }
}

export function dualLineOption(
  rows: { month: string; kg: number; value: number }[],
) {
  return {
    color: ['#2d8a4e', '#f5a623'],
    tooltip: { trigger: 'axis' },
    legend: {
      data: ['产量(kg)', '产值(元)'],
      bottom: 0,
      textStyle: { color: '#6b7280' },
    },
    grid: { left: 48, right: 48, top: 24, bottom: 48 },
    xAxis: {
      type: 'category',
      data: rows.map((r) => r.month),
      axisLabel: { color: '#6b7280' },
      axisLine: { lineStyle: { color: '#e5e7eb' } },
    },
    yAxis: [
      {
        type: 'value',
        name: 'kg',
        axisLabel: { color: '#6b7280' },
        splitLine: { lineStyle: { color: '#f3f4f6' } },
      },
      {
        type: 'value',
        name: '元',
        axisLabel: { color: '#6b7280' },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: '产量(kg)',
        type: 'line',
        smooth: true,
        symbolSize: 8,
        areaStyle: { color: 'rgba(45,138,78,0.12)' },
        data: rows.map((r) => r.kg),
      },
      {
        name: '产值(元)',
        type: 'line',
        smooth: true,
        yAxisIndex: 1,
        symbolSize: 8,
        data: rows.map((r) => r.value),
      },
    ],
  }
}
