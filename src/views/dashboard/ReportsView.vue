<template>
    <div>
        <h2>Reportes</h2>

        <p>{{ conversations }}</p>

    </div>
</template>

<script setup lang="ts">
import { informationQueries } from '../../features/reports/useReports';
import { onMounted, ref } from 'vue';


const conversations = ref()

onMounted( async () => {

    conversations.value = await informationQueries()

})

</script>

<style scoped>

</style>