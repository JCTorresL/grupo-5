<script setup lang="ts">
import type { ConversationReportFilters } from '../../../features/reports/reports.interface';

const filters = defineModel<ConversationReportFilters>({ required: true });
</script>

<template>
    <fieldset class="workspace-card grid min-w-0 gap-4 p-4 sm:grid-cols-3 sm:p-5">
        <legend class="sr-only">Filtros de consultas</legend>
        <div>
            <label for="query-report-start" class="mb-1.5 block text-sm font-semibold">Fecha inicial</label>
            <input id="query-report-start" v-model="filters.startDate" type="date" class="workspace-field" />
        </div>
        <div>
            <label for="query-report-end" class="mb-1.5 block text-sm font-semibold">Fecha final</label>
            <input id="query-report-end" v-model="filters.endDate" type="date" class="workspace-field" />
        </div>
        <div>
            <label for="query-report-channel" class="mb-1.5 block text-sm font-semibold">Canal</label>
            <select id="query-report-channel" v-model="filters.channel" class="workspace-field">
                <option :value="undefined">Todos los canales</option>
                <option value="voz">Voz</option>
                <option value="texto">Texto</option>
            </select>
        </div>
    </fieldset>
</template>
