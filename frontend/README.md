# CodeReview AI - Browser Extension

## 🚀 FAANG-Level Code Analysis Extension

A powerful browser extension that provides instant AI-powered code reviews using Claude AI, designed to help you write production-ready code that meets FAANG interview standards.

## ✨ Features

- **🔍 Smart Code Detection**: Automatically detects code on popular coding platforms
- **⚡ Instant Analysis**: Get real-time code reviews with a single click
- **📊 Complexity Analysis**: Time and space complexity analysis
- **🎯 FAANG Standards**: Reviews aligned with top tech company interview standards
- **💡 Optimization Suggestions**: Actionable recommendations to improve your code
- **❓ Follow-up Questions**: Common interview questions related to your solution
- **📈 Review History**: Track your progress over time

## 🌐 Supported Platforms

- LeetCode
- HackerRank
- CodeForces
- CodeChef
- AtCoder
- TopCoder
- Exercism
- HackerEarth

## 🛠️ Installation

### Chrome/Edge

1. **Build the extension**:
   ```bash
   cd /app/frontend
   yarn build
   ```

2. **Load in Chrome**:
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top right)
   - Click "Load unpacked"
   - Select the `/app/frontend/build` directory

3. **Configure API Key**:
   - Click the extension icon in your toolbar
   - Go to "Settings" tab
   - Enter your Claude API key from https://console.anthropic.com/settings/keys
   - Click "Save API Key"

### Firefox

1. **Build the extension**:
   ```bash
   cd /app/frontend
   yarn build
   ```

2. **Load in Firefox**:
   - Open Firefox and navigate to `about:debugging#/runtime/this-firefox`
   - Click "Load Temporary Add-on"
   - Navigate to `/app/frontend/build` and select `manifest.json`

3. **Configure API Key**: Same as Chrome instructions above

## 📖 How to Use

1. **Visit a Coding Platform**: Navigate to any supported platform (e.g., LeetCode)

2. **Write Your Code**: Solve a problem using JavaScript in the code editor

3. **Click the Lightning Button**: 
   - A floating ⚡ button appears in the bottom-right corner
   - Click it to open the review panel

4. **Analyze Your Code**:
   - Click "🚀 Analyze My Code" button
   - Wait 10-15 seconds for AI analysis
   - Review the comprehensive feedback

## 🎨 Design Philosophy

The extension features a modern, developer-focused design:

- **Color System**: Purple/blue/cyan palette optimized for dark mode
- **Typography**: IBM Plex Mono for code, Space Grotesk for UI
- **Glassmorphism**: Frosted glass effects with backdrop blur
- **Smooth Animations**: Subtle transitions and micro-interactions
- **Accessibility**: WCAG AA compliant contrast ratios

## 🔒 Privacy & Security

- API keys are stored locally in your browser (chrome.storage.sync)
- Code is only sent to Claude API when you explicitly click "Analyze"
- No data is stored on external servers (except Claude's processing)
- Review history is stored locally in your browser

## 🧪 Development

### Project Structure

```
/app/frontend/
├── public/
│   ├── manifest.json       # Extension manifest (Chrome v3)
│   ├── background.js       # Service worker for API calls
│   ├── content.js         # Content script for platform integration
│   ├── content.css        # Styles for injected UI
│   └── index.html         # Popup HTML
├── src/
│   ├── App.js             # Main popup UI component
│   ├── index.js           # React entry point
│   ├── index.css          # Design system & global styles
│   └── components/        # Shadcn UI components
└── tailwind.config.js     # Tailwind configuration
```

### Local Development

```bash
# Install dependencies
cd /app/frontend
yarn install

# Start development server (for popup UI testing)
yarn start

# Build for production
yarn build

# The extension files will be in /app/frontend/build
```

### Testing

1. **Popup UI**: Run `yarn start` and test at http://localhost:3000
2. **Extension**: Load unpacked extension in Chrome and test on coding platforms
3. **Content Script**: Check browser console on coding platforms for logs

## 🤖 API Configuration

The extension uses Claude 3.5 Sonnet for code analysis:

- **Model**: `claude-3-5-sonnet-20241022`
- **Max Tokens**: 4096
- **Endpoint**: `https://api.anthropic.com/v1/messages`

## 📝 What You Get in Each Review

### Time Complexity
- Big O notation (e.g., O(n), O(log n))
- Detailed explanation of analysis

### Space Complexity
- Memory usage in Big O notation
- Explanation of space requirements

### Code Quality Score
- 0-100 rating
- List of strengths
- List of areas to improve

### Optimization Suggestions
- Specific improvements with code examples
- Impact assessment (time/space savings)
- Implementation difficulty

### Follow-up Questions
- Common interview questions about your approach
- Edge cases to consider
- Alternative solutions to discuss

### FAANG Interview Tips
- Best practices for technical interviews
- Communication strategies
- Common pitfalls to avoid

## 🐛 Troubleshooting

### Extension Not Working

1. **Check API Key**: Verify it's correctly entered in Settings
2. **Check Console**: Open browser DevTools → Console for error messages
3. **Reload Extension**: Go to chrome://extensions and click reload
4. **Check Permissions**: Ensure extension has access to the coding platform

### Code Not Detected

1. **Supported Platform**: Verify you're on a supported platform
2. **Page Loaded**: Wait for the page to fully load
3. **Editor Visible**: Ensure the code editor is visible on the page
4. **Refresh Page**: Try reloading the platform page

### Analysis Fails

1. **API Key Valid**: Check if your Claude API key is active
2. **API Credits**: Verify you have API credits remaining
3. **Network**: Check your internet connection
4. **Code Length**: Very long code (>10000 chars) may timeout

## 🚀 Future Enhancements

- [ ] Support for more languages (Python, Java, C++, etc.)
- [ ] Real-time code suggestions as you type
- [ ] Code comparison with optimal solutions
- [ ] Integration with GitHub Copilot
- [ ] Export reviews as PDF/Markdown
- [ ] Collaborative review sessions
- [ ] Custom review templates
- [ ] Performance benchmarking

## 📄 License

MIT License - Feel free to use and modify!

## 🙏 Acknowledgments

- **Anthropic Claude**: Powering the AI analysis
- **Shadcn UI**: Beautiful React components
- **Tailwind CSS**: Utility-first styling
- **Lucide Icons**: Clean, consistent icons

---

**Built with ❤️ for developers who want to level up their coding skills**
