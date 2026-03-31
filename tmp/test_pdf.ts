// Simple verification script for the PDF Export API
async function testPdfExport() {
  const url = 'http://localhost:3000/api/generate-pdf';
  
  const testPayload = {
    html: '<h1>Test Report</h1><p>This is a test PDF generation from the local Windows environment.</p>',
    title: 'Local Test'
  };

  console.log('Testing PDF Generation API...');
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testPayload)
    });
    
    if (!response.ok) {
      const text = await response.text();
      try {
        const data = JSON.parse(text);
        console.error('API Error:', data.error);
      } catch (e) {
        console.error('API Error (HTML):', text.slice(0, 500));
      }
      return;
    }
    
    const blob = await response.blob();
    console.log('Response Status:', response.status);
    console.log('PDF Blob Size:', blob.size);
    if (blob.size > 1000) {
      console.log('✅ Success: PDF generated successfully.');
    } else {
      console.log('⚠️ Warning: PDF size is suspiciously small.');
    }
  } catch (error) {
    console.error('Test failed:', error);
  }
}

testPdfExport();
