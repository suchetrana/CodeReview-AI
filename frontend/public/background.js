// Background Service Worker for CodeReview AI Extension

// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'analyzeCode') {
    analyzeCodeWithClaude(request.code, request.language, request.problemTitle)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep channel open for async response
  }
  
  if (request.action === 'getApiKey') {
    chrome.storage.sync.get(['claudeApiKey'], (result) => {
      sendResponse({ apiKey: result.claudeApiKey || null });
    });
    return true;
  }
  
  if (request.action === 'saveApiKey') {
    chrome.storage.sync.set({ claudeApiKey: request.apiKey }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
});

// Analyze code using Claude API
async function analyzeCodeWithClaude(code, language, problemTitle) {
  try {
    // Get API key from storage
    const result = await chrome.storage.sync.get(['claudeApiKey']);
    const apiKey = result.claudeApiKey;
    
    if (!apiKey) {
      throw new Error('API key not configured. Please set your Claude API key in the extension popup.');
    }
    
    // Prepare the prompt for FAANG-level review
    const prompt = `You are an expert FAANG software engineer reviewing code for a coding interview problem.

Problem: ${problemTitle || 'Coding Challenge'}
Language: ${language}

Code to review:
\`\`\`${language}
${code}
\`\`\`

Provide a comprehensive code review in JSON format with the following structure:
{
  "timeComplexity": {
    "result": "O(n)",
    "explanation": "Detailed explanation of time complexity"
  },
  "spaceComplexity": {
    "result": "O(1)",
    "explanation": "Detailed explanation of space complexity"
  },
  "codeQuality": {
    "score": 85,
    "strengths": ["Clean naming", "Good structure"],
    "weaknesses": ["Missing edge cases", "Can be optimized"]
  },
  "optimizations": [
    {
      "title": "Use HashMap for O(1) lookup",
      "description": "Replace array search with HashMap",
      "impact": "Reduces time complexity from O(n²) to O(n)"
    }
  ],
  "followUpQuestions": [
    "What if the input array is sorted?",
    "How would you handle negative numbers?",
    "Can you solve this with constant space?"
  ],
  "faangTips": [
    "Always discuss trade-offs between time and space",
    "Mention edge cases before coding"
  ],
  "overallRating": "Good",
  "summary": "Brief 2-3 sentence summary of the review"
}

Be specific, actionable, and focus on FAANG interview standards.`;
    
    // Call Claude API
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 4096,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ]
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Claude API error: ${errorData.error?.message || response.statusText}`);
    }
    
    const data = await response.json();
    const analysisText = data.content[0].text;
    
    // Extract JSON from response (Claude might wrap it in markdown)
    const jsonMatch = analysisText.match(/```(?:json)?\s*({[\s\S]*?})\s*```/) || analysisText.match(/({[\s\S]*})/);
    
    if (jsonMatch) {
      const analysis = JSON.parse(jsonMatch[1]);
      
      // Save to history
      await saveToHistory({
        code,
        language,
        problemTitle,
        analysis,
        timestamp: Date.now()
      });
      
      return analysis;
    } else {
      throw new Error('Failed to parse Claude response');
    }
  } catch (error) {
    console.error('Analysis error:', error);
    throw error;
  }
}

// Save analysis to history
async function saveToHistory(entry) {
  try {
    const result = await chrome.storage.local.get(['reviewHistory']);
    const history = result.reviewHistory || [];
    
    // Keep only last 50 reviews
    history.unshift(entry);
    if (history.length > 50) {
      history.pop();
    }
    
    await chrome.storage.local.set({ reviewHistory: history });
  } catch (error) {
    console.error('Error saving to history:', error);
  }
}

// Initialize extension
chrome.runtime.onInstalled.addListener(() => {
  console.log('CodeReview AI Extension installed');
});
