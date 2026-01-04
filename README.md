# CodeReview AI Extension - Modular Architecture & API Documentation

## Table of Contents
1. [Extension Architecture](#extension-architecture)
2. [API Integration](#api-integration)
3. [Response Flow](#response-flow)
4. [Code Detection System](#code-detection-system)
5. [Platform Support](#platform-support)
6. [Data Models](#data-models)
7. [Security & Privacy](#security--privacy)

---

## Extension Architecture

### Core Components

```
CodeReview AI Extension
├── Manifest (Chrome Extension V3)
│   ├── Permissions: activeTab, storage, scripting
│   └── Service Worker: background.js
├── Background Service (background.js)
│   ├── API Management (Claude, OpenAI, Gemini, Groq)
│   ├── Storage Management
│   └── Message Handling
├── Content Script (content.js)
│   ├── Code Detection
│   ├── UI Injection
│   └── Platform Integration
├── Popup UI (React App)
│   ├── Dashboard
│   ├── Settings
│   └── History Management
└── Styling (content.css)
    └── Glassmorphism Design System
```

### Component Communication Flow

```mermaid
graph TD
    A[Content Script] -->|chrome.runtime.sendMessage| B[Background Service]
    B -->|API Calls| C[AI Providers]
    C -->|JSON Response| B
    B -->|chrome.storage.local| D[Local Storage]
    B -->|Response| A
    A -->|DOM Manipulation| E[Review Panel]
    F[Popup UI] -->|chrome.storage.sync| G[Settings]
    G -->|API Keys| B
```

---

## API Integration

### Supported AI Providers

| Provider | Model | Endpoint | Default Key |
|----------|-------|----------|-------------|
| **Groq** | llama-3.3-70b-versatile | `https://api.groq.com/openai/v1/chat/completions` | ✅ Built-in |
| **Claude** | claude-3-5-sonnet-20241022 | `https://api.anthropic.com/v1/messages` | ✅ Built-in |
| **OpenAI** | gpt-4o | `https://api.openai.com/v1/chat/completions` | ❌ User-provided |
| **Gemini** | gemini-1.5-flash | `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent` | ✅ Built-in |

### API Call Structure

#### 1. Code Analysis Request
```javascript
// Message sent from content.js to background.js
{
  action: 'analyzeCode',
  code: 'function twoSum(nums, target) { ... }',
  language: 'javascript',
  problemTitle: 'Two Sum',
  problemDescription: 'Given an array of integers...'
}
```

#### 2. Background Service Processing
```javascript
// background.js - analyzeCode function
async function analyzeCode(code, language, problemTitle, problemDescription) {
  // 1. Get user's preferred AI provider
  const settings = await chrome.storage.sync.get(['apiProvider', 'apiKey']);
  const provider = settings.apiProvider || 'groq';
  
  // 2. Build specialized prompt
  const prompt = buildPrompt(code, language, problemTitle, problemDescription);
  
  // 3. Call appropriate AI API
  let analysis;
  switch (provider) {
    case 'claude':
      analysis = await callClaude(prompt, settings.claudeApiKey);
      break;
    case 'openai':
      analysis = await callOpenAI(prompt, settings.openaiApiKey);
      break;
    // ... other providers
  }
  
  // 4. Parse and return structured response
  return parseAIResponse(analysis);
}
```

#### 3. API-Specific Implementations

**Claude API Call:**
```javascript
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
  
  const responseBody = await response.json();
  return parseAIResponse(responseBody.content[0].text);
}
```

**Groq API Call:**
```javascript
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
  
  const responseBody = await response.json();
  return parseAIResponse(responseBody.choices[0].message.content);
}
```

---

## Response Flow

### 1. Prompt Engineering

The extension uses specialized prompts for different tasks:

#### Analysis Prompt Structure
```javascript
function buildPrompt(code, language, problemTitle, problemDescription) {
  return `You are a static analysis tool. Find the first failure in this code.

Problem: ${problemTitle || 'Coding Challenge'}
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
```

#### Fix Prompt Structure
```javascript
function buildFixPrompt(code, language, problemTitle, problemDescription, errors) {
  return `Fix errors in this ${language} code. Return minimal diff.

Problem: ${problemTitle || 'Coding Challenge'}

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
}`;
}
```

### 2. Response Parsing

All AI responses go through robust JSON parsing:

```javascript
function parseAIResponse(text) {
  if (typeof text !== "string") {
    throw new Error("Failed to parse AI response as JSON");
  }

  const tryParse = (raw) => {
    try {
      return JSON.parse(raw);
    } catch (err) {
      // Clean common JSON formatting issues
      const cleaned = raw
        .replace(/[\r\n]+/g, " ")
        .replace(/,\s*}/g, "}")
        .replace(/,\s*]/g, "]");
      return JSON.parse(cleaned);
    }
  };

  const trimmed = text.trim();
  
  // Try direct parsing first
  try {
    return tryParse(trimmed);
  } catch (_) {}

  // Extract from code blocks (```json ... ```)
  const fenceRegex = /```(?:json)?\s*([\s\S]*?)\s*```/gi;
  let match;
  while ((match = fenceRegex.exec(text)) !== null) {
    try {
      return tryParse(match[1]);
    } catch (_) {}
  }

  // Find JSON objects in text
  const objectRegex = /{[\s\S]*?}/g;
  const candidates = [];
  while ((match = objectRegex.exec(text)) !== null) {
    const candidate = match[0].trim();
    if (candidate.includes(":")) {
      candidates.push(candidate);
    }
  }

  // Try each candidate, starting from the last (most complete)
  for (let i = candidates.length - 1; i >= 0; i -= 1) {
    try {
      return tryParse(candidates[i]);
    } catch (_) {}
  }

  throw new Error("Failed to parse AI response as JSON");
}
```

### 3. Response Display

#### Analysis Response Rendering
```javascript
function displayAnalysis(analysis, languageName) {
  const verdict = getVerdict(analysis);
  
  // 1. Counterexample Block (if failure exists)
  let failureHTML = '';
  if (analysis.failingInput) {
    failureHTML = `
      <div class="cr-failure">
        <div class="cr-failure-label">Counterexample</div>
        <div class="cr-failure-code">${escapeHtml(analysis.failingInput)}</div>
        <div class="cr-failure-row">
          <span class="cr-failure-key">Expected</span>
          <span class="cr-failure-val expected">${analysis.expectedOutput}</span>
        </div>
        <div class="cr-failure-row">
          <span class="cr-failure-key">Actual</span>
          <span class="cr-failure-val actual">${analysis.actualOutput}</span>
        </div>
      </div>
    `;
  }

  // 2. Verdict + Complexity Metrics
  let verdictHTML = `
    <div class="cr-block">
      <div class="cr-block-header">
        <span class="cr-block-label">Verdict</span>
        <span class="cr-status ${verdict.class}">${verdict.label}</span>
      </div>
    </div>
    <div class="cr-metrics">
      <div class="cr-metric">
        <div class="cr-metric-label">Time</div>
        <div class="cr-metric-value">${analysis.timeComplexity?.result}</div>
      </div>
      <div class="cr-metric">
        <div class="cr-metric-label">Space</div>
        <div class="cr-metric-value">${analysis.spaceComplexity?.result}</div>
      </div>
    </div>
  `;

  // 3. Violations and Fixes
  // ... (collapsible sections for detailed feedback)
  
  content.innerHTML = `${failureHTML}${verdictHTML}${violationsHTML}${fixesHTML}${reasoningHTML}`;
}
```

---

## Code Detection System

### 1. Platform Configuration

The extension detects and adapts to different coding platforms:

```javascript
const platformConfig = {
  'leetcode.com': {
    codeSelector: '.view-lines',
    submitButtonSelector: '[data-e2e-locator="console-submit-button"]',
    languageSelector: '.rounded.items-center.whitespace-nowrap',
    getProblemTitle: () => document.querySelector('[data-cy="question-title"]')?.textContent,
    getProblemDescription: () => {
      const descElement = document.querySelector('[data-track-load="description_content"]') ||
                         document.querySelector('.elfjS') ||
                         document.querySelector('[class*="description"]');
      return descElement?.innerText || '';
    }
  },
  'hackerrank.com': {
    codeSelector: '.CodeMirror-code',
    submitButtonSelector: '.hr-monaco-submit',
    getProblemTitle: () => document.querySelector('.challenge-heading h1')?.textContent,
    getProblemDescription: () => document.querySelector('.challenge-body-html')?.innerText
  },
  'codeforces.com': {
    codeSelector: '.CodeMirror-code',
    submitButtonSelector: 'input[type="submit"]',
    getProblemTitle: () => document.querySelector('.problem-statement .title')?.textContent,
    getProblemDescription: () => document.querySelector('.problem-statement')?.innerText
  }
};
```

### 2. Code Extraction Methods

#### Priority 1: Monaco Editor API (LeetCode)
```javascript
if (window.monaco && window.monaco.editor) {
  const editors = window.monaco.editor.getModels();
  if (editors.length > 0) {
    return editors[0].getValue();
  }
}
```

#### Priority 2: CodeMirror API (Many platforms)
```javascript
if (window.CodeMirror) {
  const cmElement = document.querySelector('.CodeMirror');
  if (cmElement && cmElement.CodeMirror) {
    return cmElement.CodeMirror.getValue();
  }
}
```

#### Priority 3: DOM Fallback
```javascript
const codeElement = document.querySelector(config.codeSelector);
if (codeElement) {
  return codeElement.textContent;
}
```

### 3. Language Detection

#### Comprehensive Language Mapping
```javascript
const languageMap = {
  'javascript': ['javascript', 'js', 'node', 'nodejs', 'ecmascript'],
  'python': ['python', 'python3', 'py', 'pypy'],
  'java': ['java', 'java8', 'java11', 'java17', 'openjdk'],
  'cpp': ['c++', 'cpp', 'c++11', 'c++14', 'c++17', 'gnu c++', 'g++'],
  'csharp': ['c#', 'csharp', 'cs', '.net'],
  'go': ['go', 'golang'],
  'rust': ['rust', 'rs'],
  'kotlin': ['kotlin', 'kt'],
  'swift': ['swift'],
  // ... 40+ more languages
};
```

#### Pattern-Based Detection
```javascript
function detectLanguageFromCode(code) {
  // Java detection (most specific patterns first)
  if (/\bpublic\s+class\s+\w+/.test(code) || 
      /\bpublic\s+static\s+void\s+main/.test(code) || 
      /System\.out\.print(ln)?/.test(code)) {
    return 'java';
  }
  
  // TypeScript detection
  if (/\binterface\s+\w+\s*\{/.test(code) || 
      /:\s*(string|number|boolean|any)\b/.test(code)) {
    return 'typescript';
  }
  
  // Python detection
  if (/\bdef\s+\w+\s*\(/.test(code) || 
      /\bimport\s+\w+/.test(code) && !/\bimport\s+java\./.test(code)) {
    return 'python';
  }
  
  // ... more patterns for 40+ languages
  
  return 'javascript'; // Default fallback
}
```

---

## Platform Support

### Currently Supported Platforms

| Platform | Status | Code Editor | Language Detection | Problem Description |
|----------|--------|-------------|-------------------|-------------------|
| **LeetCode** | ✅ Full | Monaco | ✅ Auto | ✅ Full |
| **HackerRank** | ✅ Full | CodeMirror | ✅ Auto | ✅ Full |
| **Codeforces** | ✅ Full | CodeMirror | ✅ Auto | ✅ Full |
| **CodeChef** | 🔄 Beta | DOM | ✅ Auto | 🔄 Partial |
| **AtCoder** | 🔄 Beta | DOM | ✅ Auto | 🔄 Partial |
| **TopCoder** | 🔄 Beta | DOM | ✅ Auto | 🔄 Partial |

### Platform Detection Logic

```javascript
function getPlatformConfig() {
  const hostname = window.location.hostname;
  for (const [platform, config] of Object.entries(platformConfig)) {
    if (hostname.includes(platform)) {
      return config;
    }
  }
  return null; // Unsupported platform
}
```

---

## Data Models

### 1. Analysis Response Model

```typescript
interface AnalysisResponse {
  timeComplexity: {
    result: string;      // "O(n)", "O(n²)", "O(log n)"
    explanation: string; // Human-readable explanation
  };
  spaceComplexity: {
    result: string;      // "O(1)", "O(n)", "O(n²)"
    explanation: string;
  };
  codeQuality: {
    score: number;       // 0-100
    weaknesses: string[]; // Specific issues found
  };
  optimizations: Array<{
    title: string;        // Actionable improvement title
    description: string;  // How to implement
    impact: string;       // Expected benefit
  }>;
  overallRating: "Correct with proof" | "Correct but unverifiable" | 
                  "Incorrect under edge case" | "Logic incomplete";
  summary: string;        // What fails and why
  failingInput?: string;  // Concrete counterexample
  expectedOutput?: string;
  actualOutput?: string;
  brokenInvariant?: string;
}
```

### 2. Fix Response Model

```typescript
interface FixResponse {
  fixedCode: string;       // Complete corrected code
  errors: Array<{
    line: number;          // Line number (0-based)
    original: string;      // Original broken line
    fixed: string;         // Corrected line
    explanation: string;   // Why it was broken
  }>;
  summary: string;         // What was broken, what now holds
  wasCorrect: boolean;    // True if no errors found
}
```

### 3. Storage Models

#### Review History Entry
```javascript
const historyEntry = {
  code: "function twoSum(...) { ... }",
  language: "javascript",
  problemTitle: "Two Sum",
  analysis: { /* AnalysisResponse */ },
  provider: "groq",
  timestamp: Date.now()
};
```

#### Settings Configuration
```javascript
const settings = {
  apiProvider: "groq",           // "claude" | "openai" | "gemini" | "groq"
  claudeApiKey: "sk-ant-...",
  openaiApiKey: "sk-...",
  geminiApiKey: "...",
  groqApiKey: "gsk_..."
};
```

---

## Security & Privacy

### 1. Data Flow Security

```mermaid
graph LR
    A[User Code] -->|Encrypted HTTPS| B[AI Provider API]
    B -->|JSON Response| C[Background Service]
    C -->|Local Storage| D[Chrome Storage]
    D -->|Encrypted Sync| E[User Devices]
```

### 2. API Key Management

#### Storage Locations
- **API Keys**: `chrome.storage.sync` (encrypted, synced across devices)
- **Review History**: `chrome.storage.local` (device-only, max 50 entries)
- **Settings**: `chrome.storage.sync` (synced across devices)

#### Default API Keys
```javascript
const DEFAULT_API_KEYS = {
  groq: 'YOUR_GROQ_API_KEY_HERE',
  gemini: 'YOUR_GEMINI_API_KEY_HERE',
  claude: 'YOUR_CLAUDE_API_KEY_HERE'
};
```

### 3. Privacy Guarantees

✅ **No tracking/analytics** - No telemetry or usage data collected  
✅ **No data retention** - Code only sent to AI when explicitly requested  
✅ **Local storage** - Review history never leaves your device  
✅ **Encrypted transmission** - All API calls use HTTPS  
✅ **User control** - Can clear history and delete API keys anytime  

### 4. Permission Model

```json
// manifest.json permissions
{
  "permissions": [
    "activeTab",      // Access current tab only
    "storage",        // Local data storage
    "scripting"       // Inject content scripts
  ],
  "host_permissions": [
    "https://api.anthropic.com/*",
    "https://api.openai.com/*",
    "https://api.groq.com/*",
    "https://generativelanguage.googleapis.com/*"
  ]
}
```

---

## Usage Examples

### Example 1: LeetCode Two Sum Analysis

**Input Code:**
```javascript
function twoSum(nums, target) {
    for (let i = 0; i < nums.length; i++) {
        for (let j = i + 1; j < nums.length; j++) {
            if (nums[i] + nums[j] === target) {
                return [i, j];
            }
        }
    }
    return [];
}
```

**Extension Response:**
```json
{
  "timeComplexity": { "result": "O(n²)", "explanation": "Nested loops iterate through all pairs" },
  "spaceComplexity": { "result": "O(1)", "explanation": "Only constant variables allocated" },
  "codeQuality": { "score": 60, "weaknesses": ["Inefficient O(n²) solution"] },
  "optimizations": [
    {
      "title": "Use HashMap for O(n) solution",
      "description": "Store complements in HashMap for constant-time lookup",
      "impact": "Reduces time complexity from O(n²) to O(n)"
    }
  ],
  "overallRating": "Correct but unverifiable",
  "summary": "Solution works but can be optimized"
}
```

### Example 2: Edge Case Failure Detection

**Input Code:**
```javascript
function findMedian(arr) {
    arr.sort((a, b) => a - b);
    const mid = Math.floor(arr.length / 2);
    return arr[mid];
}
```

**Extension Response:**
```json
{
  "timeComplexity": { "result": "O(n log n)", "explanation": "Sort dominates runtime" },
  "spaceComplexity": { "result": "O(1)", "explanation": "In-place sort" },
  "codeQuality": { "score": 0, "weaknesses": ["Fails on even-length arrays"] },
  "overallRating": "Incorrect under edge case",
  "summary": "Returns wrong median for even number of elements",
  "failingInput": "[1, 2, 3, 4]",
  "expectedOutput": "2.5",
  "actualOutput": "3",
  "brokenInvariant": "Assumes array length is odd but no guard exists"
}
```

---

## Troubleshooting

### Common Issues & Solutions

| Issue | Cause | Solution |
|-------|-------|----------|
| **Extension not loading** | Developer mode disabled | Enable Developer mode in chrome://extensions |
| **Floating button missing** | Unsupported platform | Check platform compatibility list |
| **API key error** | Invalid/expired key | Update API key in extension settings |
| **Analysis timeout** | Network issues | Check internet connection, retry |
| **JSON parse error** | AI response malformed | Try different AI provider |

### Debug Mode

Enable console logging:
```javascript
// In content.js
console.log('CodeReview AI Extension loaded');
console.log('Detected platform:', window.location.hostname);
console.log('Extracted code:', code);
console.log('Detected language:', language);
```

---

## Future Enhancements

### Planned Features

1. **More Languages**: Add support for Solidity, Move, Cairo
2. **Custom Prompts**: User-defined analysis templates
3. **Export Options**: PDF, Markdown, CSV export for reviews
4. **Team Features**: Shared review history and collaboration
5. **IDE Integration**: VS Code, JetBrains plugin support

### Extension Points

```javascript
// Custom prompt templates
const customPrompts = {
  'security': 'Focus on security vulnerabilities...',
  'performance': 'Analyze performance bottlenecks...',
  'readability': 'Evaluate code clarity and maintainability...'
};

// Additional AI providers
const newProviders = {
  'deepseek': 'https://api.deepseek.com/v1/chat/completions',
  'mistral': 'https://api.mistral.ai/v1/chat/completions'
};
```

---

## Conclusion

The CodeReview AI Extension represents a sophisticated integration of multiple AI providers, robust code detection, and intelligent response parsing. Its modular architecture allows for easy extension and customization while maintaining strong security and privacy guarantees.

The extension's strength lies in its:
- **Comprehensive platform support** with adaptive code detection
- **Multi-provider AI integration** with fallback options
- **Intelligent response parsing** handling various AI output formats
- **Privacy-first design** with local storage and encrypted transmission
- **Extensible architecture** supporting future enhancements

This documentation serves as a complete reference for understanding, extending, and maintaining the extension's functionality.