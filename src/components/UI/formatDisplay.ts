const dateOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'America/Bogota',
} satisfies Intl.DateTimeFormatOptions;

const dateFormatter = new Intl.DateTimeFormat('es-CO', dateOptions);
const dateTimeFormatter = new Intl.DateTimeFormat('es-CO', { ...dateOptions, hour: 'numeric', minute: '2-digit' });

export function formatDisplayDate(value?: string | null, showTime = true): string {
    const text = value?.trim();
    if (!text) return '—';

    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(text);
    const localTime = dateOnly ? `${text}T00:00:00` : text;
    const date = new Date(/^\d{4}-\d{2}-\d{2}T[\d:.]+$/.test(localTime) ? `${localTime}-05:00` : localTime);
    if (Number.isNaN(date.getTime())) return text;

    return (showTime && !dateOnly ? dateTimeFormatter : dateFormatter).format(date);
}

const displayLabels = new Map([
    ['voice', 'Voz'],
    ['text', 'Texto'],
    ['conversacion', 'Conversación'],
    ['alert', 'Alerta'],
    ['manipulacion_instrucciones', 'Manipulación de instrucciones'],
    ['acceso_datos_restringidos', 'Acceso a datos restringidos'],
    ['suplantacion_permisos', 'Suplantación de permisos'],
    ['accion_no_autorizada', 'Acción no autorizada'],
]);

export function formatDisplayLabel(value?: string | null): string {
    const text = value?.trim();
    if (!text) return '—';

    return displayLabels.get(text) ?? text.charAt(0).toLocaleUpperCase('es-CO') + text.slice(1).replaceAll('_', ' ');
}

export function formatFulfillmentMethod(value?: string | null): string {
    return value === 'entregado' ? 'Envío a domicilio' : formatDisplayLabel(value);
}
