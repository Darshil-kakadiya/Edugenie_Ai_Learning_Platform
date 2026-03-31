
async function test() {
  const response = await fetch('http://localhost:3000/api/generate-pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ html: '<h1>Test</h1>', title: 'Test PDF' })
  });
  console.log(response.status);
  const data = await response.json();
  console.log(data);
}
test();
