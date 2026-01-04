// Content Script for CodeReview AI Extension
// Detects code submissions on coding platforms and injects review UI

(function() {
  'use strict';
  
let reviewPanel = null;
  let isAnalyzing = false;
  let currentAnalysis = null;
  let currentCode = null;
  let currentLanguage = null;
  let currentProblemTitle = null;
  
  // Language detection mapping - comprehensive support for all major languages
  const languageMap = {
    'javascript': ['javascript', 'js', 'node', 'nodejs', 'node.js', 'ecmascript'],
    'typescript': ['typescript', 'ts'],
    'python': ['python', 'python3', 'py', 'pypy', 'python2', 'cpython'],
    'java': ['java', 'java8', 'java11', 'java17', 'java21', 'openjdk'],
    'cpp': ['c++', 'cpp', 'c++11', 'c++14', 'c++17', 'c++20', 'c++23', 'gnu c++', 'g++', 'clang++'],
    'c': ['c', 'c89', 'c99', 'c11', 'c17', 'c23', 'gnu c', 'gcc', 'clang'],
    'csharp': ['c#', 'csharp', 'cs', '.net', 'dotnet', 'mono'],
    'go': ['go', 'golang'],
    'rust': ['rust', 'rs', 'rustc'],
    'kotlin': ['kotlin', 'kt', 'kts'],
    'swift': ['swift'],
    'scala': ['scala'],
    'ruby': ['ruby', 'rb', 'jruby'],
    'php': ['php', 'php7', 'php8'],
    'perl': ['perl', 'pl'],
    'r': ['r', 'rlang'],
    'dart': ['dart', 'flutter'],
    'lua': ['lua'],
    'haskell': ['haskell', 'hs', 'ghc'],
    'elixir': ['elixir', 'ex', 'exs'],
    'erlang': ['erlang', 'erl'],
    'clojure': ['clojure', 'clj', 'cljc'],
    'fsharp': ['f#', 'fsharp', 'fs'],
    'ocaml': ['ocaml', 'ml'],
    'sql': ['sql', 'mysql', 'postgresql', 'postgres', 'sqlite', 'oracle', 'mssql', 'plsql', 'tsql'],
    'bash': ['bash', 'sh', 'shell', 'zsh', 'fish'],
    'powershell': ['powershell', 'ps1', 'pwsh'],
    'objective-c': ['objective-c', 'objc', 'objectivec'],
    'assembly': ['assembly', 'asm', 'x86', 'arm', 'mips', 'nasm'],
    'vb': ['vb', 'visual basic', 'vb.net', 'vba', 'vbscript'],
    'matlab': ['matlab', 'octave'],
    'julia': ['julia', 'jl'],
    'groovy': ['groovy', 'gvy'],
    'nim': ['nim', 'nimrod'],
    'zig': ['zig'],
    'v': ['vlang', 'v'],
    'crystal': ['crystal', 'cr'],
    'cobol': ['cobol', 'cob'],
    'fortran': ['fortran', 'f90', 'f95', 'f03', 'f08'],
    'pascal': ['pascal', 'delphi', 'pas'],
    'prolog': ['prolog', 'pl'],
    'scheme': ['scheme', 'scm', 'racket'],
    'lisp': ['lisp', 'common lisp', 'cl', 'elisp'],
    'solidity': ['solidity', 'sol'],
    'move': ['move'],
    'cairo': ['cairo'],
  };
  
  // Platform-specific selectors
  const platformConfig = {
    'leetcode.com': {
      codeSelector: '.view-lines',
      submitButtonSelector: '[data-e2e-locator="console-submit-button"]',
      languageSelector: '.rounded.items-center.whitespace-nowrap',
      getProblemTitle: () => document.querySelector('[data-cy="question-title"]')?.textContent || 'LeetCode Problem',
      getProblemDescription: () => {
        // Try multiple selectors for LeetCode problem description
        const descElement = document.querySelector('[data-track-load="description_content"]') ||
                           document.querySelector('.elfjS') ||
                           document.querySelector('[class*="description"]') ||
                           document.querySelector('.content__u3I1');
        if (descElement) {
          return descElement.innerText || descElement.textContent || '';
        }
        return '';
      },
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
      getProblemDescription: () => {
        const descElement = document.querySelector('.challenge-body-html') ||
                           document.querySelector('.problem-statement') ||
                           document.querySelector('.challenge_problem_statement');
        if (descElement) {
          return descElement.innerText || descElement.textContent || '';
        }
        return '';
      },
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
      getProblemDescription: () => {
        const descElement = document.querySelector('.problem-statement');
        if (descElement) {
          return descElement.innerText || descElement.textContent || '';
        }
        return '';
      },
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
  
  // Detect language from code content - comprehensive patterns
  function detectLanguageFromCode(code) {
    // Java indicators - CHECK FIRST (most specific patterns)
    if (/\bpublic\s+class\s+\w+/.test(code) || 
        /\bpublic\s+static\s+void\s+main/.test(code) || 
        /System\.out\.print(ln)?/.test(code) || 
        /\bprivate\s+(static\s+)?(final\s+)?[\w<>\[\]]+\s+\w+/.test(code) ||
        /\bprotected\s+/.test(code) ||
        /\bimport\s+java\./.test(code) ||
        /\bextends\s+\w+/.test(code) && /\bclass\s+\w+/.test(code) ||
        /\bimplements\s+\w+/.test(code) ||
        /\bthrows\s+\w+Exception/.test(code) ||
        /\bnew\s+\w+\s*\(/.test(code) && /\bclass\b/.test(code) ||
        /\b(int|String|boolean|double|float|long|char|byte|short)\s+\w+\s*[=;]/.test(code) && /\bclass\b/.test(code) ||
        /\bArrayList</.test(code) ||
        /\bHashMap</.test(code) ||
        /\bScanner\s+\w+/.test(code) ||
        /\.length\b/.test(code) && /\bfor\s*\(int/.test(code)) {
      return 'java';
    }
    
    // TypeScript indicators
    if (/\binterface\s+\w+\s*\{/.test(code) || /:\s*(string|number|boolean|any)\b/.test(code) || /\btype\s+\w+\s*=/.test(code) || /<.*>.*=>/.test(code)) {
      return 'typescript';
    }
    
    // Python indicators
    if (/\bdef\s+\w+\s*\(/.test(code) || /\bimport\s+\w+/.test(code) && !/\bimport\s+java\./.test(code) || /:\s*$\n\s{4}/m.test(code) || /\bself\b/.test(code) || /\bprint\s*\(/.test(code) && !/System\.out/.test(code)) {
      return 'python';
    }
    
    // C++ indicators
    if (/#include\s*<.*>/.test(code) || /\bstd::/.test(code) || /\bcout\s*<</.test(code) || /\bcin\s*>>/.test(code) || /\bvector</.test(code) || /\busing\s+namespace\s+std/.test(code)) {
      return 'cpp';
    }
    
    // C indicators (check after C++ to avoid false positives)
    if (/#include\s*<.*\.h>/.test(code) && !/\bclass\b/.test(code) && !/\bstd::/.test(code)) {
      return 'c';
    }
    
    // C# indicators
    if (/\busing\s+System/.test(code) || /\bnamespace\s+\w+/.test(code) && /\bclass\s+\w+/.test(code) || /Console\.WriteLine/.test(code) || /\bvar\s+\w+\s*=/.test(code) && /\bpublic\b/.test(code)) {
      return 'csharp';
    }
    
    // Go indicators
    if (/\bpackage\s+\w+/.test(code) || /\bfunc\s+\w*\s*\(/.test(code) || /\bfmt\./.test(code) || /:=/.test(code) || /\bgo\s+func/.test(code)) {
      return 'go';
    }
    
    // Rust indicators
    if (/\bfn\s+\w+\s*\(/.test(code) || /\blet\s+mut\s+/.test(code) || /\bimpl\s+\w+/.test(code) || /\buse\s+std::/.test(code) || /->.*\{/.test(code) || /\bpub\s+fn/.test(code) || /\bmatch\s+.*\{/.test(code)) {
      return 'rust';
    }
    
    // Kotlin indicators
    if (/\bfun\s+\w+\s*\(/.test(code) || /\bval\s+\w+/.test(code) || /\bprintln\s*\(/.test(code) && !/System\.out/.test(code) || /\bdata\s+class/.test(code) || /\bcompanion\s+object/.test(code)) {
      return 'kotlin';
    }
    
    // Swift indicators
    if (/\bfunc\s+\w+\s*\(.*\)\s*(->|{)/.test(code) || /\bvar\s+\w+\s*:/.test(code) || /\blet\s+\w+\s*:/.test(code) || /\bguard\s+let/.test(code) || /\bprint\s*\(/.test(code) && /\bfunc\b/.test(code)) {
      return 'swift';
    }
    
    // Ruby indicators
    if (/\bdef\s+\w+/.test(code) && /\bend\b/.test(code) || /\bputs\s+/.test(code) || /\brequire\s+['"]/.test(code) || /\battr_(reader|writer|accessor)/.test(code) || /\bclass\s+\w+\s*</.test(code)) {
      return 'ruby';
    }
    
    // PHP indicators
    if (/<\?php/.test(code) || /\$\w+\s*=/.test(code) || /\bfunction\s+\w+\s*\(.*\$/.test(code) || /\becho\s+/.test(code) || /->/.test(code) && /\$/.test(code)) {
      return 'php';
    }
    
    // Scala indicators
    if (/\bdef\s+\w+\s*[:\(=]/.test(code) && /\bval\s+\w+/.test(code) || /\bobject\s+\w+/.test(code) || /\bcase\s+class/.test(code) || /\bprintln\s*\(/.test(code) && /\bdef\b/.test(code)) {
      return 'scala';
    }
    
    // Haskell indicators
    if (/\bmodule\s+\w+\s+where/.test(code) || /\bimport\s+qualified/.test(code) || /::\s*[\[\(]?[\w\s\->]+/.test(code) || /\bdo\s*$/.test(code) || /\b<-\b/.test(code)) {
      return 'haskell';
    }
    
    // R indicators
    if (/\bfunction\s*\(.*\)\s*\{/.test(code) && /<-/.test(code) || /\blibrary\s*\(/.test(code) || /\bdata\.frame\s*\(/.test(code)) {
      return 'r';
    }
    
    // SQL indicators
    if (/\bSELECT\s+.*\bFROM\b/i.test(code) || /\bINSERT\s+INTO\b/i.test(code) || /\bCREATE\s+TABLE\b/i.test(code) || /\bUPDATE\s+.*\bSET\b/i.test(code)) {
      return 'sql';
    }
    
    // Bash/Shell indicators
    if (/^#!/.test(code) || /\becho\s+/.test(code) && /\$\{?\w+\}?/.test(code) || /\bif\s+\[\s*/.test(code) || /\bfi\b/.test(code)) {
      return 'bash';
    }
    
    // Lua indicators
    if (/\bfunction\s+\w+\s*\(/.test(code) && /\bend\b/.test(code) || /\blocal\s+\w+/.test(code) || /\bprint\s*\(/.test(code) && /\blocal\b/.test(code)) {
      return 'lua';
    }
    
    // Dart indicators
    if (/\bvoid\s+main\s*\(\)/.test(code) && /\bprint\s*\(/.test(code) || /\bclass\s+\w+\s+extends\s+\w+Widget/.test(code) || /\bFuture</.test(code) || /\basync\s*\{/.test(code)) {
      return 'dart';
    }
    
    // Elixir indicators
    if (/\bdefmodule\s+\w+/.test(code) || /\bdef\s+\w+.*\bdo\b/.test(code) || /\bIO\.puts/.test(code) || /\|>\s*/.test(code)) {
      return 'elixir';
    }
    
    // Clojure indicators
    if (/\(defn\s+/.test(code) || /\(def\s+/.test(code) || /\(ns\s+/.test(code) || /\(println\s+/.test(code)) {
      return 'clojure';
    }
    
    // F# indicators
    if (/\blet\s+\w+\s*=/.test(code) && /\bprintfn\s+/.test(code) || /\bmodule\s+\w+/.test(code) && /\|>/.test(code)) {
      return 'fsharp';
    }
    
    // Solidity indicators
    if (/\bpragma\s+solidity/.test(code) || /\bcontract\s+\w+/.test(code) || /\bmapping\s*\(/.test(code) || /\bpayable\b/.test(code)) {
      return 'solidity';
    }
    
    // JavaScript indicators (default fallback with confirmation)
    if (/\bfunction\s+\w+\s*\(/.test(code) || /\bconst\s+\w+\s*=/.test(code) || /\blet\s+\w+/.test(code) || /console\.log/.test(code) || /=>\s*\{?/.test(code)) {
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
      top: 50%;
      right: 20px;
      transform: translateY(-50%);
      width: 400px;
      max-height: 80vh;
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 16px;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
      z-index: 999999;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      animation: panelReveal 0.3s ease-out forwards;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    `;
    
reviewPanel.innerHTML = `
      <style>
        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }
        
        :root {
          --bg-primary: #ffffff;
          --bg-secondary: #f9fafb;
          --bg-tertiary: #f3f4f6;
          --bg-card: #ffffff;
          --border: #e5e7eb;
          --border-hover: #d1d5db;
          --text-primary: #111827;
          --text-secondary: #6b7280;
          --text-muted: #9ca3af;
          --accent: #3b82f6;
          --accent-dim: #dbeafe;
          --danger: #ef4444;
          --danger-dim: #fee2e2;
          --warning: #f59e0b;
          --warning-dim: #fef3c7;
          --success: #10b981;
          --success-dim: #d1fae5;
        }
        
@keyframes panelReveal {
          0% { opacity: 0; transform: translateY(-20px) scale(0.95); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }

        @keyframes fadeIn {
          0% { opacity: 0; transform: translateY(8px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        
        #codereview-ai-panel * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }
        
#codereview-ai-panel {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          color: var(--text-primary);
          font-size: 14px;
          line-height: 1.5;
          -webkit-font-smoothing: antialiased;
          background: var(--bg-primary);
        }
        
/* === HEADER === */
        .cr-header {
          padding: 20px 24px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid var(--border);
          background: var(--bg-primary);
        }
        
        .cr-brand {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        
        .cr-logo {
          width: 32px;
          height: 32px;
          background: linear-gradient(135deg, var(--accent), #2563eb);
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 14px;
          box-shadow: 0 2px 8px rgba(59, 130, 246, 0.2);
        }
        
        .cr-title {
          font-size: 18px;
          font-weight: 600;
          color: var(--text-primary);
        }

        .cr-title-sub {
          font-size: 13px;
          color: var(--text-muted);
          font-weight: 400;
        }

        .cr-header-actions {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .cr-mode-toggle {
          display: flex;
          background: var(--bg-tertiary);
          border-radius: 8px;
          padding: 3px;
          border: 1px solid var(--border);
        }

        .cr-mode-btn {
          padding: 8px 16px;
          font-size: 13px;
          font-weight: 500;
          background: transparent;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          border-radius: 6px;
          transition: all 0.2s ease;
        }

        .cr-mode-btn.active {
          background: var(--bg-primary);
          color: var(--accent);
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }

        .cr-mode-btn:hover:not(.active) {
          color: var(--text-secondary);
        }
        
        .cr-close {
          width: 36px;
          height: 36px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          color: var(--text-muted);
          cursor: pointer;
          font-size: 18px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 8px;
          transition: all 0.2s ease;
        }
        
        .cr-close:hover {
          background: var(--danger-dim);
          color: var(--danger);
          border-color: var(--danger);
        }

        .cr-export-btn {
          width: 36px;
          height: 36px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          color: var(--text-muted);
          cursor: pointer;
          font-size: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 8px;
          transition: all 0.2s ease;
        }
        
        .cr-export-btn:hover {
          background: var(--accent-dim);
          color: var(--accent);
          border-color: var(--accent);
        }
        
/* === NAV BUTTONS === */
        .cr-nav {
          padding: 20px 24px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          background: var(--bg-primary);
          border-bottom: 1px solid var(--border);
        }
        
        .cr-nav-btn {
          width: 100%;
          padding: 16px 20px;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          border: none;
          border-radius: 12px;
        }
        
        .cr-nav-btn.primary {
          background: linear-gradient(135deg, var(--accent), #2563eb);
          color: white;
          box-shadow: 0 4px 12px rgba(59, 130, 246, 0.15);
        }
        
        .cr-nav-btn.primary:hover {
          background: linear-gradient(135deg, #2563eb, #1d4ed8);
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(59, 130, 246, 0.25);
        }
        
        .cr-nav-btn.primary:active {
          transform: translateY(0);
          box-shadow: 0 4px 12px rgba(59, 130, 246, 0.15);
        }
        
        .cr-nav-btn.secondary {
          background: var(--bg-secondary);
          color: var(--text-primary);
          border: 2px solid var(--border);
        }
        
        .cr-nav-btn.secondary:hover {
          background: var(--bg-tertiary);
          border-color: var(--accent);
          transform: translateY(-1px);
        }
        
        .cr-nav-btn-icon {
          font-size: 18px;
        }
        
/* === CONTENT === */
        .cr-content {
          flex: 1;
          padding: 24px;
          overflow-y: auto;
          background: var(--bg-primary);
        }
        
        .cr-content::-webkit-scrollbar {
          width: 4px;
        }
        
        .cr-content::-webkit-scrollbar-track {
          background: var(--bg-tertiary);
        }
        
        .cr-content::-webkit-scrollbar-thumb {
          background: var(--border);
          border-radius: 2px;
        }

        .cr-content::-webkit-scrollbar-thumb:hover {
          background: var(--border-hover);
        }
        
/* === BLOCKS === */
        .cr-block {
          margin-bottom: 20px;
          border-radius: 12px;
          background: var(--bg-card);
          border: 1px solid var(--border);
          overflow: hidden;
          animation: fadeIn 0.3s ease forwards;
          animation-delay: calc(var(--i, 0) * 0.05s);
          opacity: 0;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
        }
        
        .cr-block-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 20px;
          border-bottom: 1px solid var(--border);
          background: var(--bg-secondary);
        }
        
        .cr-block-label {
          font-size: 14px;
          font-weight: 600;
          color: var(--text-primary);
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .cr-block-label.error { color: var(--danger); }
        .cr-block-label.warn { color: var(--warning); }
        .cr-block-label.ok { color: var(--success); }

        .cr-block-body {
          padding: 20px;
        }

/* === STATUS BADGE === */
        .cr-status {
          display: inline-flex;
          align-items: center;
          padding: 6px 14px;
          font-size: 12px;
          font-weight: 600;
          border-radius: 16px;
          border: 1px solid;
        }

        .cr-status.verified {
          background: var(--success-dim);
          color: var(--success);
          border-color: var(--success);
        }

        .cr-status.fails {
          background: var(--danger-dim);
          color: var(--danger);
          border-color: var(--danger);
        }

        .cr-status.incomplete {
          background: var(--warning-dim);
          color: var(--warning);
          border-color: var(--warning);
        }

        .cr-status.unprovable {
          background: var(--bg-tertiary);
          color: var(--text-muted);
          border-color: var(--border);
        }
        
/* === FAILURE BLOCK === */
        .cr-failure {
          background: var(--danger-dim);
          border: 2px solid var(--danger);
          border-radius: 12px;
          padding: 20px;
          margin-bottom: 20px;
          animation: fadeIn 0.3s ease forwards;
        }

        .cr-failure-label {
          font-size: 14px;
          font-weight: 600;
          color: var(--danger);
          margin-bottom: 16px;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .cr-failure-code {
          background: var(--bg-primary);
          padding: 16px;
          margin-bottom: 16px;
          font-size: 14px;
          font-family: 'SF Mono', Monaco, 'Consolas', monospace;
          color: var(--text-primary);
          border-radius: 8px;
          border: 1px solid var(--border);
        }

        .cr-failure-row {
          display: flex;
          font-size: 14px;
          padding: 6px 0;
        }

        .cr-failure-key {
          width: 90px;
          color: var(--text-muted);
          flex-shrink: 0;
          font-weight: 600;
        }

        .cr-failure-val {
          color: var(--text-primary);
          font-weight: 600;
        }

        .cr-failure-val.expected { color: var(--success); }
        .cr-failure-val.actual { color: var(--danger); }

/* === COLLAPSIBLE === */
        .cr-collapse {
          border: 1px solid var(--border);
          margin-bottom: 20px;
          background: var(--bg-card);
          border-radius: 12px;
          overflow: hidden;
        }

        .cr-collapse-header {
          padding: 16px 20px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: var(--bg-secondary);
          border-bottom: 1px solid transparent;
          transition: all 0.2s ease;
        }

        .cr-collapse-header:hover {
          background: var(--bg-tertiary);
        }

        .cr-collapse-header.expanded {
          border-bottom-color: var(--border);
        }

        .cr-collapse-title {
          font-size: 14px;
          font-weight: 600;
          color: var(--text-primary);
        }

        .cr-collapse-toggle {
          font-size: 16px;
          color: var(--text-muted);
          font-weight: 600;
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 6px;
          background: var(--bg-primary);
          border: 1px solid var(--border);
          transition: all 0.2s ease;
        }

        .cr-collapse-toggle:hover {
          background: var(--bg-tertiary);
          color: var(--text-primary);
        }

        .cr-collapse-body {
          display: none;
          padding: 20px;
        }

        .cr-collapse-body.expanded {
          display: block;
        }

/* === METRICS === */
        .cr-metrics {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
          margin-bottom: 20px;
        }

        .cr-metric {
          background: var(--bg-secondary);
          border: 1px solid var(--border);
          padding: 20px;
          text-align: center;
          border-radius: 12px;
        }

        .cr-metric-label {
          font-size: 12px;
          font-weight: 500;
          color: var(--text-muted);
          margin-bottom: 8px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .cr-metric-value {
          font-size: 24px;
          font-weight: 700;
          color: var(--accent);
        }

/* === DIFF === */
        .cr-diff {
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          border-radius: 6px;
          font-size: 12px;
          font-family: 'SF Mono', Monaco, 'Consolas', monospace;
          overflow: hidden;
        }

        .cr-diff-line {
          padding: 6px 12px;
          border-left: 3px solid transparent;
        }

        .cr-diff-line.removed {
          background: var(--danger-dim);
          color: var(--danger);
          border-left-color: var(--danger);
        }

        .cr-diff-line.added {
          background: var(--success-dim);
          color: var(--success);
          border-left-color: var(--success);
        }

        .cr-diff-line.context {
          color: var(--text-muted);
        }

/* === CODE === */
        .cr-code {
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          border-radius: 6px;
          padding: 12px;
          font-size: 12px;
          font-family: 'SF Mono', Monaco, 'Consolas', monospace;
          line-height: 1.5;
          color: var(--text-primary);
          overflow-x: auto;
          white-space: pre-wrap;
          word-break: break-word;
          max-height: 200px;
          overflow-y: auto;
        }

/* === LIST === */
        .cr-list {
          list-style: none;
        }

        .cr-list li {
          padding: 10px 0;
          padding-left: 20px;
          position: relative;
          font-size: 13px;
          color: var(--text-primary);
          line-height: 1.5;
          border-bottom: 1px solid var(--border);
        }

        .cr-list li:last-child {
          border-bottom: none;
        }

        .cr-list li::before {
          content: '';
          position: absolute;
          left: 0;
          top: 14px;
          width: 6px;
          height: 6px;
          background: var(--accent);
          border-radius: 50%;
        }

        .cr-list li.error::before { background: var(--danger); }
        .cr-list li.warn::before { background: var(--warning); }

/* === TEXT === */
        .cr-text {
          font-size: 13px;
          line-height: 1.5;
          color: var(--text-primary);
        }

        .cr-text strong {
          color: var(--text-primary);
          font-weight: 600;
        }
        
/* === BUTTONS === */
        .cr-btn {
          padding: 8px 16px;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
          border: 1px solid var(--border);
          border-radius: 8px;
          background: var(--bg-primary);
          color: var(--text-primary);
        }
        
        .cr-btn:hover {
          background: var(--accent);
          color: white;
          border-color: var(--accent);
          transform: translateY(-1px);
          box-shadow: 0 4px 8px rgba(59, 130, 246, 0.15);
        }
        
/* === LOADING === */
        .cr-loading {
          text-align: center;
          padding: 60px 20px;
        }
        
        .cr-loader {
          width: 32px;
          height: 32px;
          border: 4px solid var(--border);
          border-top-color: var(--accent);
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
          margin: 0 auto 20px;
        }
        
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        
        .cr-loading-text {
          font-size: 14px;
          font-weight: 500;
          color: var(--text-secondary);
        }
        
/* === ERROR === */
        .cr-error-block {
          background: var(--danger-dim);
          border: 1px solid var(--danger);
          border-radius: 8px;
          padding: 16px;
        }
        
        .cr-error-title {
          font-weight: 600;
          color: var(--danger);
          font-size: 13px;
          margin-bottom: 8px;
        }
        
        .cr-error-msg {
          color: var(--danger);
          font-size: 12px;
          line-height: 1.5;
        }
        
/* === EMPTY === */
        .cr-empty {
          text-align: center;
          padding: 60px 20px;
        }
        
        .cr-empty-glyph {
          font-size: 48px;
          color: var(--text-muted);
          margin-bottom: 20px;
          opacity: 0.6;
        }
        
        .cr-empty-title {
          font-size: 18px;
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: 8px;
        }
        
        .cr-empty-desc {
          color: var(--text-muted);
          font-size: 14px;
        }

        /* === EXPORT MENU === */
        .cr-export-menu {
          position: absolute;
          top: 60px;
          right: 24px;
          width: 280px;
          background: var(--bg-primary);
          border: 1px solid var(--border);
          border-radius: 12px;
          box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);
          z-index: 1000000;
          animation: fadeIn 0.2s ease;
        }

        .cr-export-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 20px;
          border-bottom: 1px solid var(--border);
        }

        .cr-export-title {
          font-size: 14px;
          font-weight: 600;
          color: var(--text-primary);
        }

        .cr-export-close {
          width: 24px;
          height: 24px;
          background: transparent;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          font-size: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 4px;
          transition: all 0.2s ease;
        }

        .cr-export-close:hover {
          background: var(--bg-tertiary);
          color: var(--text-primary);
        }

        .cr-export-options {
          padding: 8px;
        }

        .cr-export-option {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          background: transparent;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .cr-export-option:hover {
          background: var(--bg-secondary);
        }

        .cr-export-icon {
          font-size: 20px;
          width: 24px;
          text-align: center;
        }

        .cr-export-info {
          flex: 1;
          text-align: left;
        }

        .cr-export-name {
          font-size: 14px;
          font-weight: 500;
          color: var(--text-primary);
          margin-bottom: 2px;
        }

        .cr-export-desc {
          font-size: 12px;
          color: var(--text-muted);
        }

        /* === PROGRESS BAR === */
        .cr-progress {
          height: 4px;
          background: var(--border);
          border-radius: 2px;
          overflow: hidden;
          margin-top: 8px;
        }

        .cr-progress-bar {
          height: 100%;
          background: var(--accent);
          border-radius: 2px;
          transition: width 0.3s ease;
        }
      </style>
      
      <div class="cr-header">
<div class="cr-brand">
          <div class="cr-logo">CR</div>
          <div class="cr-title">CodeReview<span class="cr-title-sub">AI</span></div>
        </div>
<div class="cr-header-actions">
        <div class="cr-mode-toggle">
          <button class="cr-mode-btn active" id="cr-mode-patch">Diff</button>
          <button class="cr-mode-btn" id="cr-mode-reason">Details</button>
        </div>
        <button class="cr-export-btn" id="cr-export-btn" title="Export Review">
          📄
        </button>
        <button class="cr-close" id="cr-close-btn">×</button>
      </div>
      </div>
      
<div class="cr-nav">
        <button class="cr-nav-btn primary" id="cr-analyze-btn">
          <span class="cr-nav-btn-icon">⚡</span>
          Analyze My Code
        </button>
        <button class="cr-nav-btn secondary" id="cr-fix-btn">
          <span class="cr-nav-btn-icon">🔧</span>
          Fix Issues
        </button>
      </div>
      
      <div class="cr-content" id="cr-content">
<div class="cr-empty">
          <div class="cr-empty-glyph">🔍</div>
          <div class="cr-empty-title">Ready to Analyze</div>
          <div class="cr-empty-desc">Click Analyze to review your code</div>
        </div>
        <div class="cr-export-menu" id="cr-export-menu" style="display: none;">
          <div class="cr-export-header">
            <span class="cr-export-title">Export Review</span>
            <button class="cr-export-close" id="cr-export-close">×</button>
          </div>
          <div class="cr-export-options">
            <button class="cr-export-option" data-format="pdf">
              <span class="cr-export-icon">📄</span>
              <div class="cr-export-info">
                <div class="cr-export-name">PDF Document</div>
                <div class="cr-export-desc">Professional formatted report</div>
              </div>
            </button>
            <button class="cr-export-option" data-format="markdown">
              <span class="cr-export-icon">📝</span>
              <div class="cr-export-info">
                <div class="cr-export-name">Markdown</div>
                <div class="cr-export-desc">For documentation & GitHub</div>
              </div>
            </button>
            <button class="cr-export-option" data-format="csv">
              <span class="cr-export-icon">📊</span>
              <div class="cr-export-info">
                <div class="cr-export-name">CSV Data</div>
                <div class="cr-export-desc">For spreadsheets & analysis</div>
              </div>
            </button>
          </div>
        </div>
      </div>
    `;
    
    document.body.appendChild(reviewPanel);
    
    // Make export menu positioned relative to reviewPanel
    reviewPanel.style.position = 'relative';
    
    // Add event listeners
    document.getElementById('cr-close-btn').addEventListener('click', () => {
      reviewPanel.style.animation = 'slideIn 0.3s reverse';
      setTimeout(() => {
        reviewPanel.remove();
        reviewPanel = null;
      }, 300);
    });
    
document.getElementById('cr-analyze-btn').addEventListener('click', analyzeCurrentCode);
    document.getElementById('cr-fix-btn').addEventListener('click', fixCurrentCode);
    document.getElementById('cr-export-btn').addEventListener('click', toggleExportMenu);
    document.getElementById('cr-export-close').addEventListener('click', closeExportMenu);
    
    // Export option listeners
    document.querySelectorAll('.cr-export-option').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const format = e.currentTarget.dataset.format;
        exportReview(format);
      });
    });
    
    // Close export menu when clicking outside
    document.addEventListener('click', (e) => {
      const menu = document.getElementById('cr-export-menu');
      const exportBtn = document.getElementById('cr-export-btn');
      if (menu && menu.style.display === 'block' && 
          !menu.contains(e.target) && 
          !exportBtn.contains(e.target)) {
        closeExportMenu();
      }
    });
  }
  
// Export menu functions
  function toggleExportMenu() {
    const menu = document.getElementById('cr-export-menu');
    if (menu.style.display === 'none' || !menu.style.display) {
      menu.style.display = 'block';
      menu.style.position = 'absolute';
    } else {
      closeExportMenu();
    }
  }

  function closeExportMenu() {
    const menu = document.getElementById('cr-export-menu');
    if (menu) menu.style.display = 'none';
  }

  // Export functions
  function exportReview(format) {
    if (!currentAnalysis) {
      showError('No analysis to export. Please analyze code first!');
      return;
    }

    closeExportMenu();

    switch (format) {
      case 'pdf':
        exportToPDF();
        break;
      case 'markdown':
        exportToMarkdown();
        break;
      case 'csv':
        exportToCSV();
        break;
    }
  }

  function exportToPDF() {
    // Create HTML content for PDF
    const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Code Review Report - ${currentProblemTitle}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 40px; }
        .header { border-bottom: 2px solid #3b82f6; padding-bottom: 20px; margin-bottom: 30px; }
        .title { font-size: 24px; font-weight: 600; color: #111827; margin-bottom: 8px; }
        .subtitle { font-size: 14px; color: #6b7280; }
        .section { margin-bottom: 30px; }
        .section-title { font-size: 18px; font-weight: 600; color: #111827; margin-bottom: 12px; border-left: 4px solid #3b82f6; padding-left: 12px; }
        .metrics { display: flex; gap: 30px; margin-bottom: 20px; }
        .metric { text-align: center; }
        .metric-label { font-size: 12px; text-transform: uppercase; color: #6b7280; margin-bottom: 4px; }
        .metric-value { font-size: 20px; font-weight: 600; color: #3b82f6; }
        .code { background: #f3f4f6; padding: 16px; border-radius: 8px; font-family: monospace; white-space: pre-wrap; margin-bottom: 16px; }
        .status { display: inline-block; padding: 4px 12px; border-radius: 12px; font-size: 12px; font-weight: 600; }
        .status.success { background: #d1fae5; color: #10b981; }
        .status.error { background: #fee2e2; color: #ef4444; }
        .status.warning { background: #fef3c7; color: #f59e0b; }
        .list { margin: 0; padding-left: 20px; }
        .list li { margin-bottom: 8px; }
        .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e7eb; font-size: 12px; color: #6b7280; }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="title">Code Review Report</div>
        <div class="subtitle">${currentProblemTitle} • ${currentLanguage} • ${new Date().toLocaleDateString()}</div>
      </div>
      
      <div class="section">
        <div class="section-title">Summary</div>
        <div class="metrics">
          <div class="metric">
            <div class="metric-label">Time Complexity</div>
            <div class="metric-value">${currentAnalysis.timeComplexity?.result || 'N/A'}</div>
          </div>
          <div class="metric">
            <div class="metric-label">Space Complexity</div>
            <div class="metric-value">${currentAnalysis.spaceComplexity?.result || 'N/A'}</div>
          </div>
          <div class="metric">
            <div class="metric-label">Rating</div>
            <div class="metric-value">${currentAnalysis.codeQuality?.score || 'N/A'}/100</div>
          </div>
        </div>
        <div>
          <span class="status ${getStatusClass(currentAnalysis.overallRating)}">${currentAnalysis.overallRating || 'Unknown'}</span>
        </div>
      </div>

      <div class="section">
        <div class="section-title">Code</div>
        <div class="code">${escapeHtml(currentCode || '')}</div>
      </div>

      ${currentAnalysis.failingInput ? `
      <div class="section">
        <div class="section-title">Counterexample</div>
        <div class="code">Input: ${escapeHtml(currentAnalysis.failingInput)}</div>
        <p><strong>Expected:</strong> ${escapeHtml(currentAnalysis.expectedOutput || '')}</p>
        <p><strong>Actual:</strong> ${escapeHtml(currentAnalysis.actualOutput || '')}</p>
      </div>
      ` : ''}

      ${currentAnalysis.codeQuality?.weaknesses?.length > 0 ? `
      <div class="section">
        <div class="section-title">Issues Found</div>
        <ul class="list">
          ${currentAnalysis.codeQuality.weaknesses.map(w => `<li>${escapeHtml(w)}</li>`).join('')}
        </ul>
      </div>
      ` : ''}

      ${currentAnalysis.optimizations?.length > 0 ? `
      <div class="section">
        <div class="section-title">Optimizations</div>
        <ul class="list">
          ${currentAnalysis.optimizations.map(opt => `<li><strong>${escapeHtml(opt.title)}:</strong> ${escapeHtml(opt.description)}</li>`).join('')}
        </ul>
      </div>
      ` : ''}

      <div class="section">
        <div class="section-title">Analysis Details</div>
        ${currentAnalysis.summary ? `<p>${escapeHtml(currentAnalysis.summary)}</p>` : ''}
        ${currentAnalysis.timeComplexity?.explanation ? `<p><strong>Time:</strong> ${escapeHtml(currentAnalysis.timeComplexity.explanation)}</p>` : ''}
        ${currentAnalysis.spaceComplexity?.explanation ? `<p><strong>Space:</strong> ${escapeHtml(currentAnalysis.spaceComplexity.explanation)}</p>` : ''}
      </div>

      <div class="footer">
        Generated by CodeReview AI Extension on ${new Date().toLocaleString()}
      </div>
    </body>
    </html>`;

    // Open in new window and trigger print dialog
    const printWindow = window.open('', '_blank');
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    
    // Wait for content to load then print
    setTimeout(() => {
      printWindow.print();
    }, 500);
  }

  function exportToMarkdown() {
    const markdown = `# Code Review Report

**Problem:** ${currentProblemTitle}  
**Language:** ${currentLanguage}  
**Date:** ${new Date().toLocaleDateString()}

## Summary

| Metric | Value |
|--------|-------|
| Time Complexity | ${currentAnalysis.timeComplexity?.result || 'N/A'} |
| Space Complexity | ${currentAnalysis.spaceComplexity?.result || 'N/A'} |
| Code Quality Score | ${currentAnalysis.codeQuality?.score || 'N/A'}/100 |
| Overall Rating | ${currentAnalysis.overallRating || 'Unknown'} |

${currentAnalysis.timeComplexity?.explanation ? `\n**Time Analysis:** ${currentAnalysis.timeComplexity.explanation}` : ''}
${currentAnalysis.spaceComplexity?.explanation ? `\n**Space Analysis:** ${currentAnalysis.spaceComplexity.explanation}` : ''}

## Code

\`\`\`${currentLanguage}
${currentCode || ''}
\`\`\`

${currentAnalysis.failingInput ? `
## Counterexample

**Input:** \`${currentAnalysis.failingInput}\`
- **Expected:** ${currentAnalysis.expectedOutput || ''}
- **Actual:** ${currentAnalysis.actualOutput || ''}
` : ''}

${currentAnalysis.codeQuality?.weaknesses?.length > 0 ? `
## Issues Found

${currentAnalysis.codeQuality.weaknesses.map(w => `- ${w}`).join('\n')}
` : ''}

${currentAnalysis.optimizations?.length > 0 ? `
## Optimizations

${currentAnalysis.optimizations.map(opt => `- **${opt.title}:** ${opt.description}`).join('\n')}
` : ''}

${currentAnalysis.summary ? `
## Analysis Summary

${currentAnalysis.summary}
` : ''}

---
*Generated by CodeReview AI Extension*`;

    downloadFile(markdown, `code-review-${currentProblemTitle.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}.md`, 'text/markdown');
  }

  function exportToCSV() {
    const csv = [
      'Problem,Language,Date,Time Complexity,Space Complexity,Score,Rating,Issues,Summary',
      [
        `"${currentProblemTitle}"`,
        `"${currentLanguage}"`,
        `"${new Date().toLocaleDateString()}"`,
        `"${currentAnalysis.timeComplexity?.result || ''}"`,
        `"${currentAnalysis.spaceComplexity?.result || ''}"`,
        `"${currentAnalysis.codeQuality?.score || ''}"`,
        `"${currentAnalysis.overallRating || ''}"`,
        `"${(currentAnalysis.codeQuality?.weaknesses || []).join('; ')}"`,
        `"${(currentAnalysis.summary || '').replace(/"/g, '""')}"`
      ].join(',')
    ].join('\n');

    downloadFile(csv, `code-review-${currentProblemTitle.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}.csv`, 'text/csv');
  }

  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function getStatusClass(rating) {
    const r = (rating || '').toLowerCase();
    if (r.includes('correct') && r.includes('proof')) return 'success';
    if (r.includes('incorrect') || r.includes('fail')) return 'error';
    if (r.includes('incomplete') || r.includes('logic')) return 'warning';
    return 'warning';
  }

  // Analyze current code
  async function analyzeCurrentCode() {
    if (isAnalyzing) return;
    
    const code = extractCode();
    if (!code || code.trim().length === 0) {
      showError('No code found. Please write some code first!');
      return;
    }
    
    // Store current data for export
    currentCode = code;
    
    isAnalyzing = true;
    const content = document.getElementById('cr-content');
    const config = getPlatformConfig();
    const problemTitle = config ? config.getProblemTitle() : 'Coding Problem';
    currentProblemTitle = problemTitle;
    
// Detect language
    let language = 'javascript';
    if (config && config.getLanguage) {
      language = config.getLanguage();
    }
    // Fallback: detect from code content
    if (language === 'javascript') {
      language = detectLanguageFromCode(code);
    }
    
    // Store current data for export
    currentCode = code;
    currentLanguage = language;
    currentProblemTitle = problemTitle;
    
    const languageNames = {
      'javascript': 'JavaScript',
      'typescript': 'TypeScript',
      'python': 'Python',
      'java': 'Java',
      'cpp': 'C++',
      'c': 'C',
      'csharp': 'C#',
      'go': 'Go',
      'rust': 'Rust',
      'kotlin': 'Kotlin',
      'swift': 'Swift',
      'scala': 'Scala',
      'ruby': 'Ruby',
      'php': 'PHP',
      'perl': 'Perl',
      'r': 'R',
      'dart': 'Dart',
      'lua': 'Lua',
      'haskell': 'Haskell',
      'elixir': 'Elixir',
      'erlang': 'Erlang',
      'clojure': 'Clojure',
      'fsharp': 'F#',
      'ocaml': 'OCaml',
      'sql': 'SQL',
      'bash': 'Bash',
      'powershell': 'PowerShell',
      'objective-c': 'Objective-C',
      'assembly': 'Assembly',
      'vb': 'Visual Basic',
      'matlab': 'MATLAB',
      'julia': 'Julia',
      'groovy': 'Groovy',
      'nim': 'Nim',
      'zig': 'Zig',
      'v': 'V',
      'crystal': 'Crystal',
      'cobol': 'COBOL',
      'fortran': 'Fortran',
      'pascal': 'Pascal',
      'prolog': 'Prolog',
      'scheme': 'Scheme',
      'lisp': 'Lisp',
      'solidity': 'Solidity',
      'move': 'Move',
      'cairo': 'Cairo'
    };
    
    // Show loading state
    content.innerHTML = `
      <div class="cr-loading">
        <div class="cr-loader"></div>
        <div class="cr-loading-text">Scanning ${languageNames[language] || language}</div>
      </div>
    `;
    
    // Extract problem description with constraints
    const problemDescription = config && config.getProblemDescription ? config.getProblemDescription() : '';
    
    try {
      // Send to background script for analysis
      chrome.runtime.sendMessage({
        action: 'analyzeCode',
        code: code,
        language: language,
        problemTitle: problemTitle,
        problemDescription: problemDescription
}, (response) => {
        if (response.success) {
          currentAnalysis = response.data;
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
  
  // Fix current code
  async function fixCurrentCode() {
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
    
// Detect language - prioritize code detection over platform detection
    let language = detectLanguageFromCode(code);
    currentLanguage = language;
    
    // Show loading state
    content.innerHTML = `
      <div class="cr-loading">
        <div class="cr-loader"></div>
        <div class="cr-loading-text">Generating patch for ${languageNames[language] || language}</div>
      </div>
    `;
    
    // Extract problem description with constraints
    const problemDescription = config && config.getProblemDescription ? config.getProblemDescription() : '';
    
    try {
      chrome.runtime.sendMessage({
        action: 'fixCode',
        code: code,
        language: language,
        problemTitle: problemTitle,
        problemDescription: problemDescription,
        errors: null
      }, (response) => {
        if (response.success) {
          displayFixedCode(response.data, languageNames[language] || language);
        } else {
          showError(response.error || 'Fix failed');
        }
        isAnalyzing = false;
      });
    } catch (error) {
      showError(error.message);
      isAnalyzing = false;
    }
  }
  
  function displayFixedCode(result, languageName) {
    const content = document.getElementById('cr-content');
    
    if (result.wasCorrect) {
      content.innerHTML = `
        <div class="cr-block" style="--i: 0;">
          <div class="cr-block-header">
            <span class="cr-block-label ok">Verdict</span>
            <span class="cr-status verified">Verified</span>
          </div>
          <div class="cr-block-body">
            <p class="cr-text">No errors detected in ${languageName} code.</p>
          </div>
        </div>
      `;
      return;
    }

    // DIFF BLOCK
    let diffHTML = '';
    if (result.errors && result.errors.length > 0) {
      diffHTML = `
        <div class="cr-block" style="--i: 0;">
          <div class="cr-block-header">
            <span class="cr-block-label error">Δ Patch</span>
            <div style="display: flex; gap: 8px;">
              <button class="cr-btn" id="cr-toggle-mode"><span id="cr-mode-label">Diff</span></button>
              <button class="cr-btn" id="cr-copy-code">Copy</button>
            </div>
          </div>
          <div class="cr-block-body" id="cr-diff-container"></div>
        </div>
      `;
    }

    // VIOLATIONS
    let violationsHTML = '';
    if (result.errors && result.errors.length > 0) {
      violationsHTML = `
        <div class="cr-collapse" style="--i: 1;">
          <div class="cr-collapse-header" onclick="this.classList.toggle('expanded'); this.nextElementSibling.classList.toggle('expanded'); this.querySelector('.cr-collapse-toggle').textContent = this.classList.contains('expanded') ? '−' : '+';">
            <span class="cr-collapse-title">${result.errors.length} Violation${result.errors.length > 1 ? 's' : ''}</span>
            <span class="cr-collapse-toggle">+</span>
          </div>
          <div class="cr-collapse-body">
            <ul class="cr-list">
              ${result.errors.map((err, i) => `
                <li class="error"><strong>${err.line ? `L${err.line}` : `#${i + 1}`}</strong> — ${filterLanguage(err.explanation || 'No explanation')}</li>
              `).join('')}
            </ul>
          </div>
        </div>
      `;
    }

    // SUMMARY
    let summaryHTML = '';
    if (result.summary) {
      summaryHTML = `
        <div class="cr-collapse" style="--i: 2;">
          <div class="cr-collapse-header" onclick="this.classList.toggle('expanded'); this.nextElementSibling.classList.toggle('expanded'); this.querySelector('.cr-collapse-toggle').textContent = this.classList.contains('expanded') ? '−' : '+';">
            <span class="cr-collapse-title">Summary</span>
            <span class="cr-collapse-toggle">+</span>
          </div>
          <div class="cr-collapse-body">
            <p class="cr-text">${filterLanguage(result.summary)}</p>
          </div>
        </div>
      `;
    }
    
    content.innerHTML = `${diffHTML}${violationsHTML}${summaryHTML}`;

    // DIFF RENDERING
    let showDiff = true;

    function renderDiff() {
      const container = document.getElementById('cr-diff-container');
      if (!container) return;

      if (showDiff) {
        const diffLines = result.errors.map(err => {
          let lines = '';
          if (err.original) lines += `<div class="cr-diff-line removed">− ${escapeHtml(err.original)}</div>`;
          if (err.fixed) lines += `<div class="cr-diff-line added">+ ${escapeHtml(err.fixed)}</div>`;
          return lines;
        }).filter(l => l).join('<div class="cr-diff-line context">···</div>');
        container.innerHTML = `<div class="cr-diff">${diffLines || '<div class="cr-diff-line context">No changes</div>'}</div>`;
      } else {
        container.innerHTML = `<div class="cr-code">${escapeHtml(result.fixedCode || '')}</div>`;
      }
    }

    renderDiff();

    document.getElementById('cr-toggle-mode')?.addEventListener('click', () => {
      showDiff = !showDiff;
      document.getElementById('cr-mode-label').textContent = showDiff ? 'Diff' : 'Full';
      renderDiff();
    });
    
    document.getElementById('cr-copy-code')?.addEventListener('click', () => {
      navigator.clipboard.writeText(result.fixedCode || '').then(() => {
        const btn = document.getElementById('cr-copy-code');
        btn.textContent = '✓';
        setTimeout(() => { btn.textContent = 'Copy'; }, 1500);
      });
    });

    setupModeToggle();
  }
  
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function filterLanguage(text) {
    return text
      .replace(/\bcan be improved\b/gi, '')
      .replace(/\bgood structure\b/gi, '')
      .replace(/\brobust\b/gi, '')
      .replace(/\befficient\b/gi, '')
      .replace(/\bbest practice\b/gi, '')
      .replace(/\bseems to\b/gi, '')
      .replace(/\bmight\b/gi, '')
      .replace(/\bpossibly\b/gi, '')
      .replace(/\bpotentially\b/gi, '')
      .replace(/\bcould be\b/gi, '')
      .replace(/\bappears to\b/gi, '')
      .replace(/\blooks like\b/gi, '')
      .replace(/\bI think\b/gi, '')
      .replace(/\bI believe\b/gi, '')
      .replace(/\bprobably\b/gi, '')
      .trim()
      .replace(/\s+/g, ' ');
  }

  function getVerdict(analysis) {
    const rating = (analysis.overallRating || '').toLowerCase();
    if (rating.includes('correct') && rating.includes('proof')) {
      return { label: 'VERIFIED', class: 'verified' };
    }
    if (rating.includes('incorrect') || rating.includes('edge') || rating.includes('fail')) {
      return { label: 'FAILS EDGE CASE', class: 'fails' };
    }
    if (rating.includes('incomplete') || rating.includes('logic')) {
      return { label: 'LOGIC INCOMPLETE', class: 'incomplete' };
    }
    return { label: 'UNPROVABLE', class: 'unprovable' };
  }

  function displayAnalysis(analysis, languageName) {
    const content = document.getElementById('cr-content');
    const verdict = getVerdict(analysis);
    
    // 1. FAILURE BLOCK
    let failureHTML = '';
    if (analysis.failingInput) {
      failureHTML = `
        <div class="cr-failure" style="--i: 0;">
          <div class="cr-failure-label">Counterexample</div>
          <div class="cr-failure-code">${escapeHtml(analysis.failingInput)}</div>
          <div class="cr-failure-row">
            <span class="cr-failure-key">Expected</span>
            <span class="cr-failure-val expected">${escapeHtml(analysis.expectedOutput || '—')}</span>
          </div>
          <div class="cr-failure-row">
            <span class="cr-failure-key">Actual</span>
            <span class="cr-failure-val actual">${escapeHtml(analysis.actualOutput || '—')}</span>
          </div>
        </div>
      `;
    }

    // 2. VERDICT + METRICS
    let verdictHTML = `
      <div class="cr-block" style="--i: 1;">
        <div class="cr-block-header">
          <span class="cr-block-label">Verdict</span>
          <span class="cr-status ${verdict.class}">${verdict.label}</span>
        </div>
      </div>

      <div class="cr-metrics" style="--i: 2;">
        <div class="cr-metric">
          <div class="cr-metric-label">Time</div>
          <div class="cr-metric-value">${analysis.timeComplexity?.result || '—'}</div>
        </div>
        <div class="cr-metric">
          <div class="cr-metric-label">Space</div>
          <div class="cr-metric-value">${analysis.spaceComplexity?.result || '—'}</div>
        </div>
      </div>
    `;

    // 3. VIOLATIONS (collapsible)
    let violationsHTML = '';
    const violations = analysis.codeQuality?.weaknesses?.map(w => filterLanguage(w)).filter(w => w) || [];
    if (violations.length > 0 || analysis.brokenInvariant) {
      violationsHTML = `
        <div class="cr-collapse" style="--i: 3;">
          <div class="cr-collapse-header" onclick="this.classList.toggle('expanded'); this.nextElementSibling.classList.toggle('expanded'); this.querySelector('.cr-collapse-toggle').textContent = this.classList.contains('expanded') ? '−' : '+';">
            <span class="cr-collapse-title">Violations (${violations.length})</span>
            <span class="cr-collapse-toggle">+</span>
          </div>
          <div class="cr-collapse-body">
            ${analysis.brokenInvariant ? `<p class="cr-text" style="margin-bottom: 12px;"><strong>Invariant:</strong> ${filterLanguage(analysis.brokenInvariant)}</p>` : ''}
            ${violations.length > 0 ? `
              <ul class="cr-list">
                ${violations.map(v => `<li class="error">${v}</li>`).join('')}
              </ul>
            ` : ''}
          </div>
        </div>
      `;
    }

    // 4. FIXES
    let fixesHTML = '';
    if (analysis.optimizations?.length > 0) {
      fixesHTML = `
        <div class="cr-block" style="--i: 4;">
          <div class="cr-block-header">
            <span class="cr-block-label warn">Suggested Fixes</span>
          </div>
          <div class="cr-block-body">
            <ul class="cr-list">
              ${analysis.optimizations.map(opt => 
                `<li class="warn"><strong>${filterLanguage(opt.title)}</strong> — ${filterLanguage(opt.description)}</li>`
              ).join('')}
            </ul>
          </div>
        </div>
      `;
    }

    // 5. REASONING (collapsed)
    let reasoningHTML = '';
    const hasReasoning = analysis.summary || analysis.timeComplexity?.explanation || analysis.spaceComplexity?.explanation;
    if (hasReasoning) {
      reasoningHTML = `
        <div class="cr-collapse" id="cr-reasoning-block" style="--i: 5;">
          <div class="cr-collapse-header" onclick="this.classList.toggle('expanded'); this.nextElementSibling.classList.toggle('expanded'); this.querySelector('.cr-collapse-toggle').textContent = this.classList.contains('expanded') ? '−' : '+';">
            <span class="cr-collapse-title">Reasoning</span>
            <span class="cr-collapse-toggle">+</span>
          </div>
          <div class="cr-collapse-body">
            ${analysis.summary ? `<p class="cr-text" style="margin-bottom: 12px;">${filterLanguage(analysis.summary)}</p>` : ''}
            ${analysis.timeComplexity?.explanation ? `<p class="cr-text" style="margin-bottom: 12px;"><strong>Time:</strong> ${filterLanguage(analysis.timeComplexity.explanation)}</p>` : ''}
            ${analysis.spaceComplexity?.explanation ? `<p class="cr-text"><strong>Space:</strong> ${filterLanguage(analysis.spaceComplexity.explanation)}</p>` : ''}
          </div>
        </div>
      `;
    }

    content.innerHTML = `${failureHTML}${verdictHTML}${violationsHTML}${fixesHTML}${reasoningHTML}`;
    setupModeToggle();
  }

  function setupModeToggle() {
    const patchBtn = document.getElementById('cr-mode-patch');
    const reasonBtn = document.getElementById('cr-mode-reason');
    const reasoningBlock = document.getElementById('cr-reasoning-block');

    if (patchBtn && reasonBtn) {
      patchBtn.addEventListener('click', () => {
        patchBtn.classList.add('active');
        reasonBtn.classList.remove('active');
        if (reasoningBlock) {
          const header = reasoningBlock.querySelector('.cr-collapse-header');
          const body = reasoningBlock.querySelector('.cr-collapse-body');
          if (header) header.classList.remove('expanded');
          if (body) body.classList.remove('expanded');
          const toggle = reasoningBlock.querySelector('.cr-collapse-toggle');
          if (toggle) toggle.textContent = '+';
        }
      });

      reasonBtn.addEventListener('click', () => {
        reasonBtn.classList.add('active');
        patchBtn.classList.remove('active');
        if (reasoningBlock) {
          const header = reasoningBlock.querySelector('.cr-collapse-header');
          const body = reasoningBlock.querySelector('.cr-collapse-body');
          if (header) header.classList.add('expanded');
          if (body) body.classList.add('expanded');
          const toggle = reasoningBlock.querySelector('.cr-collapse-toggle');
          if (toggle) toggle.textContent = '−';
        }
      });
    }
  }
  
  // Show error message
  function showError(message) {
    const content = document.getElementById('cr-content');
    content.innerHTML = `
      <div class="cr-error-block">
        <div class="cr-error-title">ERROR</div>
        <div class="cr-error-msg">${message}</div>
      </div>
    `;
  }
  
  // Add floating action button
  function addFloatingButton() {
    const fab = document.createElement('button');
    fab.id = 'codereview-fab';
    fab.innerHTML = '⚡';
fab.style.cssText = `
      position: fixed;
      bottom: 24px;
      right: 24px;
      width: 56px;
      height: 56px;
      background: linear-gradient(135deg, #3b82f6, #2563eb);
      color: white;
      border: none;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 20px;
      font-weight: 600;
      cursor: pointer;
      z-index: 999998;
      transition: all 0.3s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 16px;
      box-shadow: 0 8px 20px rgba(59, 130, 246, 0.2);
    `;
    
fab.addEventListener('mouseenter', () => {
      fab.style.background = 'linear-gradient(135deg, #2563eb, #1d4ed8)';
      fab.style.transform = 'translateY(-3px) scale(1.05)';
      fab.style.boxShadow = '0 12px 30px rgba(59, 130, 246, 0.35)';
    });
    
    fab.addEventListener('mouseleave', () => {
      fab.style.background = 'linear-gradient(135deg, #3b82f6, #2563eb)';
      fab.style.transform = 'translateY(0) scale(1)';
      fab.style.boxShadow = '0 8px 20px rgba(59, 130, 246, 0.2)';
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
