type Cell = string | number | null;

/** Quotes a cell; text starting with = + - @ gets a leading ' so spreadsheets do not run it as a formula. */
function cell(value: Cell): string {
    if (value === null) return '';
    const text = typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value);
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function downloadCsv(fileName: string, rows: Cell[][]) {
    // The BOM makes Excel read the file as UTF-8.
    const content = '\uFEFF' + rows.map((row) => row.map(cell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
}
