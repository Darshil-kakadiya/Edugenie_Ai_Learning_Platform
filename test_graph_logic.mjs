
const processData = (chartData) => {
    if (!chartData || !Array.isArray(chartData)) return [];

    const processed = chartData.map((item) => {
        const newItem = {};
        let labelKey = '';
        
        Object.keys(item).forEach(key => {
            const lowerKey = key.toLowerCase();
            const val = item[key];

            if (!labelKey && typeof val === 'string' && !['id'].includes(lowerKey)) {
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
        
        if (!newItem['name']) newItem['name'] = 'Item';

        return newItem;
    });

    const firstItem = processed[0] || {};
    const dataKeys = Object.keys(firstItem).filter(k => 
        k !== 'name' && k !== 'id' && typeof firstItem[k] === 'number'
    );

    return { processed, dataKeys };
};

// Test Cases
const testCases = [
    {
        name: "Single Metric",
        data: [{ name: "Jan", value: 100 }, { name: "Feb", value: 150 }],
        expectedKeys: ["value"]
    },
    {
        name: "Multi Metric (Line Chart)",
        data: [{ name: "2020", Revenue: 1000, Expenses: 800 }, { name: "2021", Revenue: 1200, Expenses: 900 }],
        expectedKeys: ["Revenue", "Expenses"]
    },
    {
        name: "Mixed Keys",
        data: [{ category: "A", val: "100.5", other: 50 }],
        expectedKeys: ["val", "other"],
        expectedName: "A"
    }
];

testCases.forEach(tc => {
    const { processed, dataKeys } = processData(tc.data);
    console.log(`Test: ${tc.name}`);
    console.log(`Data Keys: ${JSON.stringify(dataKeys)}`);
    console.log(`Match Keys: ${JSON.stringify(dataKeys.sort()) === JSON.stringify(tc.expectedKeys.sort()) ? "✅" : "❌"}`);
    if (tc.expectedName) {
        console.log(`Name Match: ${processed[0].name === tc.expectedName ? "✅" : "❌"}`);
    }
    console.log('---');
});
