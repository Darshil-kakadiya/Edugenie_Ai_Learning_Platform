
// Updated Logic from VisualRenderer.tsx
const processData = (chartData) => {
    if (!chartData || !Array.isArray(chartData) || chartData.length === 0) {
        return { processedData: [], dataKeys: [] };
    }

    // --- PHASE 1: IDENTIFY THE LABEL KEY ---
    let labelKey = '';
    const allKeys = new Set();
    const keyTypes = {};

    chartData.forEach(item => {
        Object.keys(item).forEach(key => {
            allKeys.add(key);
            const val = item[key];
            if (!keyTypes[key]) keyTypes[key] = { strings: 0, numbers: 0, dates: 0 };
            
            if (typeof val === 'number') keyTypes[key].numbers++;
            else if (typeof val === 'string') {
                if (val.match(/^\d{4}/)) keyTypes[key].dates++;
                else keyTypes[key].strings++;
            }
        });
    });

    const priorityKeys = ['name', 'label', 'category', 'subject', 'item', 'os', 'market'];
    for (const pk of priorityKeys) {
        const found = Array.from(allKeys).find(k => k.toLowerCase() === pk);
        if (found) {
            labelKey = found;
            break;
        }
    }

    if (!labelKey) {
        let maxStrings = -1;
        Array.from(allKeys).forEach(key => {
            const lk = key.toLowerCase();
            if (['id', 'year', 'date', 'month'].includes(lk)) return;
            if (keyTypes[key].strings > maxStrings) {
                maxStrings = keyTypes[key].strings;
                labelKey = key;
            }
        });
    }

    // --- PHASE 2: NORMALIZE DATA ---
    const discoveredNumericKeys = new Set();

    const processed = chartData.map((item) => {
        const newItem = { name: 'Item' };
        
        if (labelKey && item[labelKey] !== undefined) {
            newItem['name'] = String(item[labelKey]);
        } else {
            const fallbackKey = Object.keys(item).find(k => 
                typeof item[k] === 'string' && !['id', 'year', 'date'].includes(k.toLowerCase())
            );
            if (fallbackKey) newItem['name'] = String(item[fallbackKey]);
        }

        Object.keys(item).forEach(key => {
            if (key === labelKey) return;
            if (key.toLowerCase() === 'name' || key.toLowerCase() === 'id') return;

            const val = item[key];
            let numericVal = 0;

            if (typeof val === 'number') {
                numericVal = val;
            } else if (typeof val === 'string') {
                let clean = val.replace(/[^\d.-]/g, '');
                if (clean.includes('.') && clean.split('.').length > 2) {
                    numericVal = 0;
                } else {
                    const parsed = parseFloat(clean);
                    if (!isNaN(parsed)) {
                        numericVal = parsed;
                    }
                }
            }

            if (numericVal !== 0 || typeof val === 'number') {
                newItem[key] = numericVal;
                discoveredNumericKeys.add(key);
            }
        });

        return newItem;
    });

    const finalizedDataKeys = Array.from(discoveredNumericKeys).filter(k => {
        const isCategoryKey = processed.some(d => d.name === k);
        return !isCategoryKey;
    });

    return { processedData: processed, dataKeys: finalizedDataKeys };
};

// TEST CASES
const testCases = [
    {
        name: "Inconsistent Keys (OS as Key)",
        data: [
            { "Android 13": "37 %" },
            { "iOS 16": "24 %" },
            { "Windows 11": "27 %" }
        ],
        expectedKeys: [] // Because the key IS the name, it gets filtered out by the Final Filter
        // Wait, if it's filtered out, we won't see bars! 
        // Oh, I see. In this format, we HAVE no metric key.
        // The metric is the VALUE of the key that is also the label.
        // Let's see what happens.
    },
    {
        name: "Consistent Columns (Market/Share)",
        data: [
            { "Market": "Android 13", "Share": "37 % market share" },
            { "Market": "iOS 16", "Share": "24 %" }
        ],
        expectedKeys: ["Share"]
    },
    {
        name: "Mixed Numbers in Strings",
        data: [
            { "label": "Product 2.0", "price": "$199.99" },
            { "label": "Rev 3.1", "price": "$250" }
        ],
        expectedKeys: ["price"]
    }
];

testCases.forEach(tc => {
    console.log(`\n--- Test: ${tc.name} ---`);
    const { processedData, dataKeys } = processData(tc.data);
    console.log("Data Keys:", dataKeys);
    console.log("Processed[0]:", processedData[0]);
    console.log("Processed[1]:", processedData[1]);
});
