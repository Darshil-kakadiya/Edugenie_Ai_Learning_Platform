const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testHeatmapLogic(userId) {
  console.log(`Testing heatmap logic for user: ${userId}`);
  
  try {
    const { data: quizResults, error } = await supabase
      .from('quiz_results')
      .select('quiz_data, user_answers, ai_analysis, topic')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) throw error;

    console.log(`Found ${quizResults?.length || 0} results`);

    const conceptMap = {};

    quizResults?.forEach(result => {
      const quiz = result.quiz_data;
      // Fallback logic we implemented in the API
      const fallbackTopic = result.topic ? result.topic.replace(/^(Smart Quiz from PDF: |Quiz on )/, '') : 'General';

      quiz?.questions?.forEach((q, idx) => {
        const concept = q.skillCategory || fallbackTopic;
        if (!conceptMap[concept]) {
          conceptMap[concept] = { correct: 0, total: 0, mastery: 0 };
        }
        conceptMap[concept].total++;
        if (result.user_answers?.[idx] === q.correctAnswer) {
          conceptMap[concept].correct++;
        }
      });
    });

    Object.keys(conceptMap).forEach(concept => {
      const data = conceptMap[concept];
      data.mastery = Math.round((data.correct / data.total) * 100);
    });

    console.log("Concept Map:", JSON.stringify(conceptMap, null, 2));
    
    const strongAreas = Object.entries(conceptMap)
        .filter(([_, data]) => data.mastery > 75)
        .map(([concept, data]) => ({ concept, mastery: data.mastery }));
        
    const weakAreas = Object.entries(conceptMap)
        .filter(([_, data]) => data.mastery < 50)
        .map(([concept, data]) => ({ concept, mastery: data.mastery }));

    console.log("Strong Areas:", strongAreas);
    console.log("Weak Areas:", weakAreas);

  } catch (error) {
    console.error("Test failed:", error);
  }
}

// You might need to provide a real userId if you want to test with real data
// For now, this script just verifies the logic matches our implementation.
const testUserId = process.argv[2];
if (testUserId) {
    testHeatmapLogic(testUserId);
} else {
    console.log("Please provide a userId as an argument to test with real data.");
    console.log("Example: node test_analytics_logic.js <user-uuid>");
}
