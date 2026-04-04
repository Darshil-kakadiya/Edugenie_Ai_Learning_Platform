
import { processedDataFetcher } from './repro_logic.js';

const testData = [
  { "Market": "Android 13", "Share": "37 % market share" },
  { "Market": "iOS 16", "Share": "24 %" },
  { "Market": "Windows 11", "Share": "27 %" }
];

// This matches the logic in VisualRenderer.tsx
const processData = (chartData) => {
    if (!chartData || !Array.isArray(chartData)) return [];

    const processed = chartData.map((item) => {
        const newItem = {};
        let labelKey = '';
        
        Object.keys(item).forEach(key => {
            const lowerKey = key.toLowerCase();
            const val = item[key];

            if (!labelKey && typeof val === 'string' && !['id', 'year', 'date'].includes(lowerKey)) {
                labelKey = key;
            }

            if (lowerKey === 'name' || lowerKey === 'label' || lowerKey === 'category') {
                newItem['name'] = val;
            } else if (key !== 'id') {
                if (typeof val === 'number') {
                    newItem[key] = val;
                } else if (typeof val === 'string') {
                    const parsed = parseFloat(val.replace(/[^\d.-]/g, ''));
                    if (!isNaN(parsed)) newItem[key] = parsed;
                    else newItem[key] = 0;
                } else {
                    newItem[key] = 0;
                }
            }
        });

        if (labelKey && !newItem['name']) {
            newItem['name'] = item[labelKey];
        }
        return newItem;
    });

    const firstItem = processed[0] || {};
    const dataKeys = Object.keys(firstItem).filter(k => 
        k !== 'name' && k !== 'id' && typeof firstItem[k] === 'number' && k.toLowerCase() !== 'year'
    );

    return { processed, dataKeys };
};

const result = processData(testData);
console.log("Processed Data:", JSON.stringify(result.processed, null, 2));
console.log("Data Keys:", result.dataKeys);

// EXPECTED FAILURE MODE:
// "Android 13" results in a data key "Market" with value 13.
// "Share" results in a data key "Share" with value 37.
// The chart shows two bars.
// BUT, if the AI output is inconsistent, e.g.
const inconsistentData = [
    { "Android 13": "37%" },
    { "iOS 16": "24%" }
];
const result2 = processData(inconsistentData);
console.log("\nInconsistent Data Result:");
console.log("Data Keys:", result2.dataKeys);
console.log("Second Item values:", result2.processed[1]);
