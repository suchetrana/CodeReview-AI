// Content Script for CodeReview AI Extension
// Detects code submissions on coding platforms and injects review UI

(function() {
  'use strict';
  
  let reviewPanel = null;
  let isAnalyzing = false;
  
  // Language detection mapping
  const languageMap = {
    'javascript': ['javascript', 'js', 'node', 'nodejs'],
    'python': ['python', 'python3', 'py', 'pypy'],
    'java': ['java', 'java8', 'java11', 'java17'],
    'cpp': ['c++', 'cpp', 'c++11', 'c++14', 'c++17', 'c++20', 'gnu c++']
  };
  
  // Platform-specific selectors
  const platformConfig = {
    'leetcode.com': {
      codeSelector: '.view-lines',
      submitButtonSelector: '[data-e2e-locator="console-submit-button"]',
      languageSelector: '.rounded.items-center.whitespace-nowrap',
      getProblemTitle: () => document.querySelector('[data-cy="question-title"]')?.textContent || 'LeetCode Problem',
      getLanguage: () => {
        const langElement = document.querySelector('[class*="lang"]');
        return detectLanguageFromText(langElement?.textContent || '');
      }
    },
    'hackerrank.com': {
      codeSelector: '.CodeMirror-code',
      submitButtonSelector: '.hr-monaco-submit',
      languageSelector: '.select-language',
      getProblemTitle: () => document.querySelector('.challenge-heading h1')?.textContent || 'HackerRank Challenge',
      getLanguage: () => {
        const langElement = document.querySelector('.select-language');
        return detectLanguageFromText(langElement?.value || langElement?.textContent || '');
      }
    },
    'codeforces.com': {
      codeSelector: '.CodeMirror-code',
      submitButtonSelector: 'input[type="submit"]',
      languageSelector: 'select[name="programTypeId"]',
      getProblemTitle: () => document.querySelector('.problem-statement .title')?.textContent || 'Codeforces Problem',
      getLanguage: () => {
        const langElement = document.querySelector('select[name="programTypeId"]');
        return detectLanguageFromText(langElement?.options[langElement.selectedIndex]?.text || '');
      }
    }
  };
  
  // Detect language from text
  function detectLanguageFromText(text) {
    const lowerText = text.toLowerCase();
    
    for (const [lang, keywords] of Object.entries(languageMap)) {
      if (keywords.some(keyword => lowerText.includes(keyword))) {
        return lang;
      }
    }
    
    // Fallback: try to detect from code patterns
    return 'javascript'; // Default
  }
  
  // Detect language from code content
  function detectLanguageFromCode(code) {
    // Python indicators
    if (/\bdef\s+\w+\s*\(/.test(code) || /\bimport\s+\w+/.test(code) || /:\s*$\n\s{4}/m.test(code)) {
      return 'python';
    }
    
    // Java indicators
    if (/\bpublic\s+class\s+\w+/.test(code) || /\bpublic\s+static\s+void\s+main/.test(code) || /System\.out\.println/.test(code)) {
      return 'java';
    }
    
    // C++ indicators
    if (/#include\s*<.*>/.test(code) || /\bstd::/.test(code) || /\bcout\s*<</.test(code) || /\bcin\s*>>/.test(code)) {
      return 'cpp';
    }
    
    // JavaScript indicators (default)
    if (/\bfunction\s+\w+\s*\(/.test(code) || /\bconst\s+\w+\s*=/.test(code) || /\blet\s+\w+/.test(code) || /console\.log/.test(code)) {
      return 'javascript';
    }
    
    return 'javascript'; // Default fallback
  }
  
  // Get current platform config
  function getPlatformConfig() {
    const hostname = window.location.hostname;
    for (const [platform, config] of Object.entries(platformConfig)) {
      if (hostname.includes(platform)) {
        return config;
      }
    }
    return null;
  }
  
  // Extract code from editor
  function extractCode() {
    const config = getPlatformConfig();
    if (!config) return null;
    
    // Try Monaco editor first (used by LeetCode)
    if (window.monaco && window.monaco.editor) {
      const editors = window.monaco.editor.getModels();
      if (editors.length > 0) {
        return editors[0].getValue();
      }
    }
    
    // Try CodeMirror (used by many platforms)
    if (window.CodeMirror) {
      const cmElement = document.querySelector('.CodeMirror');
      if (cmElement && cmElement.CodeMirror) {
        return cmElement.CodeMirror.getValue();
      }
    }
    
    // Fallback: try to get from DOM
    const codeElement = document.querySelector(config.codeSelector);
    if (codeElement) {
      return codeElement.textContent;
    }
    
    return null;
  }
  
  // Create and inject review panel
  function createReviewPanel() {
    if (reviewPanel) return;
    
    reviewPanel = document.createElement('div');
    reviewPanel.id = 'codereview-ai-panel';
    reviewPanel.style.cssText = `
      position: fixed;
      top: 80px;
      right: 20px;
      width: 420px;
      max-height: calc(100vh - 100px);
      background: linear-gradient(135deg, rgba(139, 92, 246, 0.1), rgba(59, 130, 246, 0.1));
      backdrop-filter: blur(12px);
      border: 1px solid rgba(139, 92, 246, 0.3);
      border-radius: 16px;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3), 0 0 40px rgba(139, 92, 246, 0.2);
      z-index: 999999;
      display: flex;
      flex-direction: column;
      font-family: 'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      overflow: hidden;
      animation: slideIn 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55);
    `;
    
    reviewPanel.innerHTML = `
      <style>
        @keyframes slideIn {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        
        .cr-header {
          padding: 20px;
          background: rgba(17, 24, 39, 0.6);
          border-bottom: 1px solid rgba(139, 92, 246, 0.3);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .cr-title {
          font-size: 18px;
          font-weight: 700;
          background: linear-gradient(135deg, #8b5cf6, #3b82f6);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        
        .cr-close {
          background: none;
          border: none;
          color: #9ca3af;
          cursor: pointer;
          font-size: 24px;
          padding: 0;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 8px;
          transition: all 0.3s;
        }
        
        .cr-close:hover {
          background: rgba(139, 92, 246, 0.2);
          color: #8b5cf6;
        }
        
        .cr-content {
          padding: 20px;
          overflow-y: auto;
          max-height: calc(100vh - 200px);
          color: #e5e7eb;
        }
        
        .cr-content::-webkit-scrollbar {
          width: 8px;
        }
        
        .cr-content::-webkit-scrollbar-track {
          background: rgba(17, 24, 39, 0.4);
          border-radius: 4px;
        }
        
        .cr-content::-webkit-scrollbar-thumb {
          background: rgba(139, 92, 246, 0.5);
          border-radius: 4px;
        }
        
        .cr-content::-webkit-scrollbar-thumb:hover {
          background: rgba(139, 92, 246, 0.7);
        }
        
        .cr-section {
          margin-bottom: 20px;
          background: rgba(17, 24, 39, 0.4);
          border: 1px solid rgba(139, 92, 246, 0.2);
          border-radius: 12px;
          padding: 16px;
        }
        
        .cr-section-title {
          font-size: 14px;
          font-weight: 600;
          color: #8b5cf6;
          margin-bottom: 12px;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .cr-complexity {
          font-family: 'IBM Plex Mono', monospace;
          font-size: 16px;
          font-weight: 600;
          color: #22d3ee;
          margin-bottom: 8px;
        }
        
        .cr-text {
          font-size: 13px;
          line-height: 1.6;
          color: #d1d5db;
        }
        
        .cr-badge {
          display: inline-block;
          padding: 4px 12px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 600;
          background: rgba(139, 92, 246, 0.2);
          color: #a78bfa;
          border: 1px solid rgba(139, 92, 246, 0.3);
        }
        
        .cr-badge.success {
          background: rgba(16, 185, 129, 0.2);
          color: #34d399;
          border-color: rgba(16, 185, 129, 0.3);
        }
        
        .cr-badge.warning {
          background: rgba(245, 158, 11, 0.2);
          color: #fbbf24;
          border-color: rgba(245, 158, 11, 0.3);
        }
        
        .cr-list {
          list-style: none;
          padding: 0;
          margin: 0;
        }
        
        .cr-list li {
          padding: 8px 0;
          padding-left: 24px;
          position: relative;
          font-size: 13px;
          line-height: 1.6;
          color: #d1d5db;
        }
        
        .cr-list li:before {
          content: '▹';
          position: absolute;
          left: 8px;
          color: #8b5cf6;
          font-weight: bold;
        }
        
        .cr-loading {
          text-align: center;
          padding: 40px 20px;
        }
        
        .cr-spinner {
          width: 48px;
          height: 48px;
          border: 3px solid rgba(139, 92, 246, 0.2);
          border-top-color: #8b5cf6;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin: 0 auto 16px;
        }
        
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        
        .cr-analyze-btn {
          width: 100%;
          padding: 12px 24px;
          background: linear-gradient(135deg, #8b5cf6, #3b82f6);
          color: white;
          border: none;
          border-radius: 10px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s;
          box-shadow: 0 4px 12px rgba(139, 92, 246, 0.3);
        }
        
        .cr-analyze-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(139, 92, 246, 0.4);
        }
        
        .cr-analyze-btn:active {
          transform: translateY(0);
        }
        
        .cr-analyze-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        
        .cr-error {
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.3);
          color: #fca5a5;
          padding: 12px;
          border-radius: 8px;
          font-size: 13px;
        }
      </style>
      
      <div class="cr-header">
        <div class="cr-title">⚡ CodeReview AI</div>
        <button class="cr-close" id="cr-close-btn">×</button>
      </div>
      <div class="cr-content" id="cr-content">
        <button class="cr-analyze-btn" id="cr-analyze-btn">
          🚀 Analyze My Code
        </button>
      </div>
    `;
    
    document.body.appendChild(reviewPanel);
    
    // Add event listeners
    document.getElementById('cr-close-btn').addEventListener('click', () => {
      reviewPanel.style.animation = 'slideIn 0.3s reverse';
      setTimeout(() => {
        reviewPanel.remove();
        reviewPanel = null;
      }, 300);
    });
    
    document.getElementById('cr-analyze-btn').addEventListener('click', analyzeCurrentCode);
  }
  
  // Analyze current code
  async function analyzeCurrentCode() {
    if (isAnalyzing) return;
    
    const code = extractCode();
    if (!code || code.trim().length === 0) {
      showError('No code found. Please write some code first!');
      return;
    }
    
    isAnalyzing = true;
    const content = document.getElementById('cr-content');
    const config = getPlatformConfig();
    const problemTitle = config ? config.getProblemTitle() : 'Coding Problem';
    
    // Detect language
    let language = 'javascript';
    if (config && config.getLanguage) {
      language = config.getLanguage();
    }
    // Fallback: detect from code content
    if (language === 'javascript') {
      language = detectLanguageFromCode(code);
    }
    
    const languageNames = {
      'javascript': 'JavaScript',
      'python': 'Python',
      'java': 'Java',
      'cpp': 'C++'
    };
    
    // Show loading state
    content.innerHTML = `
      <div class="cr-loading">
        <div class="cr-spinner"></div>
        <div class="cr-text">Analyzing your ${languageNames[language] || language} code with Claude AI...</div>
        <div class="cr-text" style="margin-top: 8px; font-size: 12px; opacity: 0.7;">This may take 10-15 seconds</div>
      </div>
    `;
    
    try {
      // Send to background script for analysis
      chrome.runtime.sendMessage({
        action: 'analyzeCode',
        code: code,
        language: language,
        problemTitle: problemTitle
      }, (response) => {
        if (response.success) {
          displayAnalysis(response.data, languageNames[language] || language);
        } else {
          showError(response.error || 'Analysis failed');
        }
        isAnalyzing = false;
      });
    } catch (error) {
      showError(error.message);
      isAnalyzing = false;
    }
  }
  
  // Display analysis results
  function displayAnalysis(analysis, languageName) {
    const content = document.getElementById('cr-content');
    
    let strengthsHTML = '';
    if (analysis.codeQuality?.strengths?.length > 0) {
      strengthsHTML = `
        <div class="cr-section">
          <div class="cr-section-title">✨ Strengths</div>
          <ul class="cr-list">
            ${analysis.codeQuality.strengths.map(s => `<li>${s}</li>`).join('')}
          </ul>
        </div>
      `;
    }
    
    let weaknessesHTML = '';
    if (analysis.codeQuality?.weaknesses?.length > 0) {
      weaknessesHTML = `
        <div class="cr-section">
          <div class="cr-section-title">⚠️ Areas to Improve</div>
          <ul class="cr-list">
            ${analysis.codeQuality.weaknesses.map(w => `<li>${w}</li>`).join('')}
          </ul>
        </div>
      `;
    }
    
    let optimizationsHTML = '';
    if (analysis.optimizations?.length > 0) {
      optimizationsHTML = `
        <div class="cr-section">
          <div class="cr-section-title">🚀 Optimization Suggestions</div>
          ${analysis.optimizations.map(opt => `
            <div style="margin-bottom: 12px;">
              <div style="font-weight: 600; color: #22d3ee; margin-bottom: 4px;">${opt.title}</div>
              <div class="cr-text" style="margin-bottom: 4px;">${opt.description}</div>
              <div class="cr-badge success">Impact: ${opt.impact}</div>
            </div>
          `).join('')}
        </div>
      `;
    }
    
    let followUpHTML = '';
    if (analysis.followUpQuestions?.length > 0) {
      followUpHTML = `
        <div class="cr-section">
          <div class="cr-section-title">💬 Follow-up Questions</div>
          <ul class="cr-list">
            ${analysis.followUpQuestions.map(q => `<li>${q}</li>`).join('')}
          </ul>
        </div>
      `;
    }
    
    let faangTipsHTML = '';
    if (analysis.faangTips?.length > 0) {
      faangTipsHTML = `
        <div class="cr-section">
          <div class="cr-section-title">🎯 FAANG Interview Tips</div>
          <ul class="cr-list">
            ${analysis.faangTips.map(tip => `<li>${tip}</li>`).join('')}
          </ul>
        </div>
      `;
    }
    
    const ratingBadgeClass = analysis.overallRating === 'Excellent' ? 'success' : 
                              analysis.overallRating === 'Good' ? '' : 'warning';
    
    const languageBadge = languageName ? `<div class="cr-badge" style="margin-left: 8px; background: rgba(59, 130, 246, 0.2); color: #3b82f6; border-color: rgba(59, 130, 246, 0.3);">${languageName}</div>` : '';
    
    content.innerHTML = `
      <div class="cr-section">
        <div class="cr-section-title">📊 Overall Rating</div>
        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <div class="cr-badge ${ratingBadgeClass}" style="font-size: 14px; padding: 6px 16px;">
            ${analysis.overallRating || 'Good'}
          </div>
          ${languageBadge}
        </div>
        <div class="cr-text" style="margin-top: 12px;">${analysis.summary || ''}</div>
      </div>
      
      <div class="cr-section">
        <div class="cr-section-title">⏱️ Time Complexity</div>
        <div class="cr-complexity">${analysis.timeComplexity?.result || 'N/A'}</div>
        <div class="cr-text">${analysis.timeComplexity?.explanation || ''}</div>
      </div>
      
      <div class="cr-section">
        <div class="cr-section-title">💾 Space Complexity</div>
        <div class="cr-complexity">${analysis.spaceComplexity?.result || 'N/A'}</div>
        <div class="cr-text">${analysis.spaceComplexity?.explanation || ''}</div>
      </div>
      
      ${strengthsHTML}
      ${weaknessesHTML}
      ${optimizationsHTML}
      ${followUpHTML}
      ${faangTipsHTML}
      
      <button class="cr-analyze-btn" id="cr-analyze-btn">
        🔄 Re-analyze Code
      </button>
    `;
    
    // Re-attach analyze button listener
    document.getElementById('cr-analyze-btn').addEventListener('click', analyzeCurrentCode);
  }
  
  // Show error message
  function showError(message) {
    const content = document.getElementById('cr-content');
    content.innerHTML = `
      <div class="cr-error">
        <strong>⚠️ Error:</strong><br>
        ${message}
      </div>
      <button class="cr-analyze-btn" id="cr-analyze-btn" style="margin-top: 16px;">
        🔄 Try Again
      </button>
    `;
    
    document.getElementById('cr-analyze-btn').addEventListener('click', analyzeCurrentCode);
  }
  
  // Add floating action button
  function addFloatingButton() {
    const fab = document.createElement('button');
    fab.id = 'codereview-fab';
    fab.innerHTML = '⚡';
    fab.style.cssText = `
      position: fixed;
      bottom: 30px;
      right: 30px;
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: linear-gradient(135deg, #8b5cf6, #3b82f6);
      color: white;
      border: none;
      font-size: 28px;
      cursor: pointer;
      box-shadow: 0 8px 20px rgba(139, 92, 246, 0.4);
      z-index: 999998;
      transition: all 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55);
      display: flex;
      align-items: center;
      justify-content: center;
    `;
    
    fab.addEventListener('mouseenter', () => {
      fab.style.transform = 'scale(1.1) rotate(10deg)';
      fab.style.boxShadow = '0 12px 30px rgba(139, 92, 246, 0.6)';
    });
    
    fab.addEventListener('mouseleave', () => {
      fab.style.transform = 'scale(1) rotate(0deg)';
      fab.style.boxShadow = '0 8px 20px rgba(139, 92, 246, 0.4)';
    });
    
    fab.addEventListener('click', () => {
      if (!reviewPanel) {
        createReviewPanel();
      } else {
        reviewPanel.style.animation = 'slideIn 0.3s reverse';
        setTimeout(() => {
          reviewPanel.remove();
          reviewPanel = null;
        }, 300);
      }
    });
    
    document.body.appendChild(fab);
  }
  
  // Initialize extension when page loads
  function init() {
    const config = getPlatformConfig();
    if (config) {
      console.log('CodeReview AI Extension loaded');
      addFloatingButton();
    }
  }
  
  // Wait for page to be fully loaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
