// Simple verification script for the Notes Agent API
async function testNotesAgent() {
  const url = 'http://localhost:3000/api/notes-agent';
  
  const testPayload = {
    mode: 'TOPIC_MODE',
    goal: 'NOTES',
    query: 'Quantum Physics for Beginners',
    difficulty: 'Intermediate'
  };

  console.log('Testing TOPIC_MODE with Quantum Physics...');
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testPayload)
    });
    const data = await response.json();
    console.log('Response Status:', response.status);
    console.log('Notes Length:', data.notes?.length);
    console.log('Notes Preview:', data.notes?.slice(0, 500));
    console.log('Model Used:', data.modelUsed);
  } catch (error) {
    console.error('Test failed:', error);
  }
}

testNotesAgent();
