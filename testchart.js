const aiStr = '[{"name":"Single-user OS","value":"0"},{"name":"Multi-user OS","value":"0"}]';
console.log("Testing zero string parsing");
const jsonObj = JSON.parse(aiStr);
console.log(jsonObj.map((d) => {
    const val = d.value ?? d.amount ?? d.count ?? d.percent ?? d.percentage;
    if (val !== undefined) {
        const parsed = parseFloat(String(val).replace(/[^0-9.-]+/g, ''));
        if (!isNaN(parsed)) return parsed;
    }
    const fallback = Object.values(d).find(v => typeof v === 'number' || (typeof v === 'string' && !isNaN(parseFloat(v))));
    if (fallback !== undefined) {
        const parsedFb = parseFloat(String(fallback).replace(/[^0-9.-]+/g, ''));
        if (!isNaN(parsedFb)) return parsedFb;
    }
    return 0;
}));
