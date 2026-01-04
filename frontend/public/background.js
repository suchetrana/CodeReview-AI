// Background Service Worker for CodeReview AI Extension
// Supports multiple AI providers: Claude, OpenAI, Gemini, Groq

const DEFAULT_API_KEYS = {
  groq: 'YOUR_GROQ_API_KEY_HERE',
  gemini: 'YOUR_GEMINI_API_KEY_HERE',
  claude: 'YOUR_CLAUDE_API_KEY_HERE'
};

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'analyzeCode') {
    analyzeCode(request.code, request.language, request.problemTitle, request.problemDescription)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep channel open for async response
  }
  
  if (request.action === 'fixCode') {
    fixCode(request.code, request.language, request.problemTitle, request.problemDescription, request.errors)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (request.action === 'getApiKey') {
    chrome.storage.sync.get(['apiProvider', 'claudeApiKey', 'openaiApiKey', 'geminiApiKey', 'groqApiKey'], (result) => {
      sendResponse({ 
        provider: result.apiProvider || 'groq',
        claudeApiKey: result.claudeApiKey || null,
        openaiApiKey: result.openaiApiKey || null,
        geminiApiKey: result.geminiApiKey || null,
        groqApiKey: result.groqApiKey || null
      });
    });
    return true;
  }
  
  if (request.action === 'saveApiKey') {
    const settingsUpdates = {};
    if (request.provider) settingsUpdates.apiProvider = request.provider;
    if (request.claudeApiKey !== undefined) settingsUpdates.claudeApiKey = request.claudeApiKey;
    if (request.openaiApiKey !== undefined) settingsUpdates.openaiApiKey = request.openaiApiKey;
    if (request.geminiApiKey !== undefined) settingsUpdates.geminiApiKey = request.geminiApiKey;
    if (request.groqApiKey !== undefined) settingsUpdates.groqApiKey = request.groqApiKey;
    
    chrome.storage.sync.set(settingsUpdates, () => {
      sendResponse({ success: true });
    });
    return true;
  }
});

function buildPrompt(code, language, problemTitle, problemDescription) {
  const descSection = problemDescription ? `

Problem Description & Constraints:
${problemDescription.substring(0, 3000)}
` : '';

  return `You are a static analysis tool. Find the first failure in this code.

Problem: ${problemTitle || 'Coding Challenge'}${descSection}
Language: ${language}

Code:
\`\`\`${language}
${code}
\`\`\`

IMPORTANT: Analyze the code against the EXACT constraints given in the problem description above.
Check for: array bounds, integer overflow, edge cases (empty input, single element, max constraints), off-by-one errors.

Return JSON:
{
  "timeComplexity": {
    "result": "O(n)",
    "explanation": "Loop iterates n times"
  },
  "spaceComplexity": {
    "result": "O(1)",
    "explanation": "Only scalar variables allocated"
  },
  "codeQuality": {
    "score": 0,
    "weaknesses": ["Fails when input is empty", "Index out of bounds when n=0"]
  },
  "optimizations": [
    {
      "title": "Add boundary check",
      "description": "Check array length before access",
      "impact": "Prevents crash on empty input"
    }
  ],
  "overallRating": "Correct with proof" | "Correct but unverifiable" | "Incorrect under edge case" | "Logic incomplete",
  "summary": "What fails and why",
  "failingInput": "[1,2,3] with target=10",
  "expectedOutput": "-1",
  "actualOutput": "undefined",
  "brokenInvariant": "Assumes array is non-empty but no guard exists"
}

RULES:
1. Use: "Fails when", "Assumes", "Violated when", "Holds only if"
2. Never use: "can be improved", "good structure", "robust", "efficient", "best practice", "seems", "might", "could"
3. failingInput MUST be concrete (actual values, not descriptions)
4. Return ONLY valid JSON, no markdown`;
}


function buildFixPrompt(code, language, problemTitle, problemDescription, errors) {
  const descSection = problemDescription ? `

Problem Description & Constraints:
${problemDescription.substring(0, 3000)}
` : '';

  return `Fix errors in this ${language} code. Return minimal diff.

Problem: ${problemTitle || 'Coding Challenge'}${descSection}

Code:
\`\`\`${language}
${code}
\`\`\`

${errors ? `Errors:\n${errors}\n` : ''}

Return JSON:
{
  "fixedCode": "complete corrected code",
  "errors": [
    {
      "line": 5,
      "original": "broken line",
      "fixed": "corrected line",
      "explanation": "Fails when X / Assumes Y"
    }
  ],
  "summary": "What was broken, what now holds",
  "wasCorrect": false
}

If no errors exist, set wasCorrect=true.

RULES:
1. fixedCode must compile/run
2. Return ONLY changed lines in errors array
3. Use: "Fails when", "Assumes", "Violated when"
4. Never use: "improved", "robust", "efficient", "best practice"
5. Return ONLY valid JSON`;
}

async function fixCode(code, language, problemTitle, problemDescription, errors) {
  try {
    const settings = await new Promise((resolve) => chrome.storage.sync.get(['apiProvider', 'claudeApiKey', 'openaiApiKey', 'geminiApiKey', 'groqApiKey'], resolve));
    const provider = settings.apiProvider || 'groq';
    
    let fixResult;
    const prompt = buildFixPrompt(code, language, problemTitle, problemDescription, errors);
    
    switch (provider) {
      case 'openai':
        const openaiKey = settings.openaiApiKey;
        if (!openaiKey) throw new Error('OpenAI API key not configured.');
        fixResult = await callOpenAI(prompt, openaiKey);
        break;
        
      case 'gemini':
        const geminiKey = settings.geminiApiKey || DEFAULT_API_KEYS.gemini;
        fixResult = await callGemini(prompt, geminiKey);
        break;
        
      case 'groq':
        const groqKey = settings.groqApiKey || DEFAULT_API_KEYS.groq;
        fixResult = await callGroq(prompt, groqKey);
        break;
        
      case 'claude':
      default:
        const claudeKey = settings.claudeApiKey || DEFAULT_API_KEYS.claude;
        fixResult = await callClaude(prompt, claudeKey);
        break;
    }
    
    return fixResult;
  } catch (error) {
    console.error('Fix code error:', error);
    throw error;
  }
}

async function callGroq(prompt, apiKey) {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: 'You are an expert programmer. Always respond with valid JSON only.' },
        { role: 'user', content: prompt }
      ],
      max_tokens: 4096,
      temperature: 0.3
    })
  });
  
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`Groq API error: ${errorData.error?.message || response.statusText}`);
  }
  
  const responseBody = await response.json();
  return parseAIResponse(responseBody.choices[0].message.content);
}

async function callGemini(prompt, apiKey) {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 4096 }
    })
  });
  
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`Gemini API error: ${errorData.error?.message || response.statusText}`);
  }
  
  const responseBody = await response.json();
  return parseAIResponse(responseBody.candidates[0].content.parts[0].text);
}

async function callOpenAI(prompt, apiKey) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: 'You are an expert programmer. Always respond with valid JSON only.' },
        { role: 'user', content: prompt }
      ],
      max_tokens: 4096,
      temperature: 0.3
    })
  });
  
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`OpenAI API error: ${errorData.error?.message || response.statusText}`);
  }
  
  const responseBody = await response.json();
  return parseAIResponse(responseBody.choices[0].message.content);
}

async function callClaude(prompt, apiKey) {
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
      messages: [{ role: 'user', content: prompt }]
    })
  });
  
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`Claude API error: ${errorData.error?.message || response.statusText}`);
  }
  
  const responseBody = await response.json();
  return parseAIResponse(responseBody.content[0].text);
}

async function analyzeCode(code, language, problemTitle, problemDescription) {
  try {
    const settings = await new Promise((resolve) => chrome.storage.sync.get(['apiProvider', 'claudeApiKey', 'openaiApiKey', 'geminiApiKey', 'groqApiKey'], resolve));
    const provider = settings.apiProvider || 'groq';
    
    let analysis;
    
    switch (provider) {
      case 'openai':
        const openaiKey = settings.openaiApiKey;
        if (!openaiKey) {
          throw new Error('OpenAI API key not configured. Please set it in the extension popup.');
        }
        analysis = await analyzeWithOpenAI(code, language, problemTitle, problemDescription, openaiKey);
        break;
        
      case 'gemini':
        const geminiKey = settings.geminiApiKey || DEFAULT_API_KEYS.gemini;
        analysis = await analyzeWithGemini(code, language, problemTitle, problemDescription, geminiKey);
        break;
        
      case 'groq':
        const groqKey = settings.groqApiKey || DEFAULT_API_KEYS.groq;
        analysis = await analyzeWithGroq(code, language, problemTitle, problemDescription, groqKey);
        break;
        
      case 'claude':
      default:
        const claudeKey = settings.claudeApiKey || DEFAULT_API_KEYS.claude;
        analysis = await analyzeWithClaude(code, language, problemTitle, problemDescription, claudeKey);
        break;
    }
    
    // Save to history
    await saveToHistory({
      code,
      language,
      problemTitle,
      analysis,
      provider,
      timestamp: Date.now()
    });
    
    return analysis;
  } catch (error) {
    console.error('Analysis error:', error);
    throw error;
  }
}

async function analyzeWithClaude(code, language, problemTitle, problemDescription, apiKey) {
  const prompt = buildPrompt(code, language, problemTitle, problemDescription);
  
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
      messages: [{ role: 'user', content: prompt }]
    })
  });
  
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`Claude API error: ${errorData.error?.message || response.statusText}`);
  }
  
  const responseBody = await response.json();
  return parseAIResponse(responseBody.content[0].text);
}

async function analyzeWithOpenAI(code, language, problemTitle, problemDescription, apiKey) {
  const prompt = buildPrompt(code, language, problemTitle, problemDescription);
  
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: 'You are an expert FAANG software engineer. Always respond with valid JSON only.' },
        { role: 'user', content: prompt }
      ],
      max_tokens: 4096,
      temperature: 0.7
    })
  });
  
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`OpenAI API error: ${errorData.error?.message || response.statusText}`);
  }
  
  const responseBody = await response.json();
  return parseAIResponse(responseBody.choices[0].message.content);
}

async function analyzeWithGemini(code, language, problemTitle, problemDescription, apiKey) {
  const prompt = buildPrompt(code, language, problemTitle, problemDescription);
  
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents: [{
        parts: [{ text: prompt }]
      }],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 4096
      }
    })
  });
  
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`Gemini API error: ${errorData.error?.message || response.statusText}`);
  }
  
  const responseBody = await response.json();
  const text = responseBody.candidates[0].content.parts[0].text;
  return parseAIResponse(text);
}

async function analyzeWithGroq(code, language, problemTitle, problemDescription, apiKey) {
  const prompt = buildPrompt(code, language, problemTitle, problemDescription);
  
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: 'You are an expert FAANG software engineer. Always respond with valid JSON only.' },
        { role: 'user', content: prompt }
      ],
      max_tokens: 4096,
      temperature: 0.7
    })
  });
  
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`Groq API error: ${errorData.error?.message || response.statusText}`);
  }
  
  const responseBody = await response.json();
  return parseAIResponse(responseBody.choices[0].message.content);
}

function parseAIResponse(text) {
  if (typeof text !== "string") {
    throw new Error("Failed to parse AI response as JSON");
  }

  const tryParse = (raw) => {
    try {
      return JSON.parse(raw);
    } catch (err) {
      const cleaned = raw
        .replace(/[\r\n]+/g, " ")
        .replace(/,\s*}/g, "}")
        .replace(/,\s*]/g, "]");
      return JSON.parse(cleaned);
    }
  };

  const trimmed = text.trim();
  try {
    return tryParse(trimmed);
  } catch (_) {}

  const fenceRegex = /```(?:json)?\s*([\s\S]*?)\s*```/gi;
  let match;
  while ((match = fenceRegex.exec(text)) !== null) {
    try {
      return tryParse(match[1]);
    } catch (_) {}
  }

  const objectRegex = /{[\s\S]*?}/g;
  const candidates = [];
  while ((match = objectRegex.exec(text)) !== null) {
    const candidate = match[0].trim();
    if (candidate.includes(":")) {
      candidates.push(candidate);
    }
  }

  for (let i = candidates.length - 1; i >= 0; i -= 1) {
    try {
      return tryParse(candidates[i]);
    } catch (_) {}
  }

  throw new Error("Failed to parse AI response as JSON");
}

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

chrome.runtime.onInstalled.addListener(() => {
  console.log('CodeReview AI Extension installed');
  chrome.storage.sync.get(['apiProvider', 'groqApiKey', 'geminiApiKey'], (result) => {
    const updates = {};
    
    if (!result.apiProvider) {
      updates.apiProvider = 'groq';
    }
    if (!result.groqApiKey) {
      updates.groqApiKey = DEFAULT_API_KEYS.groq;
    }
    if (!result.geminiApiKey) {
      updates.geminiApiKey = DEFAULT_API_KEYS.gemini;
    }
    
    if (Object.keys(updates).length > 0) {
      chrome.storage.sync.set(updates);
    }
  });
});
