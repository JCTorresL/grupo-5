<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue';
import { init, use, type EChartsType } from 'echarts/core';
import { BarChart, type BarSeriesOption } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

use([BarChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer]);

const props = defineProps<{
    title: string;
    labels: string[];
    series: { name: string; values: number[] }[];
    emptyMessage: string;
    horizontal?: boolean;
    stacked?: boolean;
}>();

const chartElement = useTemplateRef<HTMLDivElement>('report-chart-host');
let chartInstance: EChartsType | undefined;
let resizeObserver: ResizeObserver | undefined;

function renderChart() {
    const element = chartElement.value;
    if (!element || !props.labels.length || !element.clientWidth) return;

    const styles = getComputedStyle(element);
    const muted = styles.getPropertyValue('--dark-muted').trim();
    const ink = styles.getPropertyValue('--dark-ink').trim();
    const surface = styles.getPropertyValue('--dark-surface').trim();
    const colors = ['--brand-blue-light', '--brand-red-light'].map((color) => styles.getPropertyValue(color).trim());
    const categoryAxis = {
        type: 'category' as const,
        data: props.labels,
        inverse: props.horizontal,
        axisTick: { show: false },
        axisLine: { lineStyle: { color: muted, opacity: 0.25 } },
        axisLabel: {
            color: muted,
            hideOverlap: true,
            width: Math.round(element.clientWidth * 0.33),
            overflow: 'truncate' as const,
        },
    };
    const valueAxis = {
        type: 'value' as const,
        minInterval: 1,
        axisLabel: { color: muted },
        splitLine: { lineStyle: { color: muted, opacity: 0.15 } },
    };
    const showLegend = props.series.length > 1;

    chartInstance ??= init(element);
    chartInstance.resize();
    chartInstance.setOption({
        color: colors,
        textStyle: { fontFamily: styles.fontFamily },
        animation: window.matchMedia('(prefers-reduced-motion: no-preference)').matches,
        grid: { top: showLegend ? 42 : 12, right: 16, bottom: 8, left: 4, outerBoundsMode: 'same' },
        legend: { show: showLegend, top: 0, selectedMode: false, textStyle: { color: ink } },
        tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'shadow' },
            confine: true,
            renderMode: 'richText',
            backgroundColor: surface,
            borderColor: muted,
            textStyle: { color: ink },
        },
        xAxis: props.horizontal ? valueAxis : categoryAxis,
        yAxis: props.horizontal ? categoryAxis : valueAxis,
        series: props.series.map(({ name, values }): BarSeriesOption => ({
            type: 'bar',
            name,
            data: values,
            stack: props.stacked ? 'orders' : undefined,
            barMaxWidth: 34,
        })),
    }, { notMerge: true });
}

onMounted(() => {
    if (!chartElement.value) return;

    resizeObserver = new ResizeObserver(renderChart);
    resizeObserver.observe(chartElement.value);
});

watch(() => [props.labels, props.series], renderChart, { flush: 'post' });

onBeforeUnmount(() => {
    resizeObserver?.disconnect();
    chartInstance?.dispose();
});
</script>

<template>
    <section class="workspace-card min-w-0 p-4 sm:p-5">
        <h3 class="text-base font-semibold sm:text-lg">{{ title }}</h3>
        <p v-if="!labels.length" class="workspace-notice mt-3">{{ emptyMessage }}</p>
        <div v-show="labels.length" ref="report-chart-host" aria-hidden="true" class="mt-4 h-64 w-full overflow-hidden sm:h-72" />
        <div v-if="labels.length" class="sr-only">
            <table>
                <caption>{{ title }}</caption>
                <thead>
                    <tr>
                        <th scope="col">Categoría</th>
                        <th v-for="item in series" :key="item.name" scope="col">{{ item.name }}</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="(label, index) in labels" :key="index">
                        <th scope="row">{{ label }}</th>
                        <td v-for="item in series" :key="item.name">{{ item.values[index] }}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </section>
</template>
