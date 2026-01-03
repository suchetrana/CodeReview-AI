# Browser Extension Setup Guide

## \ud83d\udce6 What You Have

A complete browser extension with:
- **manifest.json** - Extension configuration (Chrome Manifest V3)
- **background.js** - Service worker for Claude API integration
- **content.js** - Injected script that detects code on platforms
- **content.css** - Styles for the floating review panel
- **index.html** + React App - Popup UI for settings and history

## \ud83d\udd27 Building the Extension

### Step 1: Build the React App

```bash
cd /app/frontend
yarn build
```

This creates an optimized production build in `/app/frontend/build/`

### Step 2: Copy Extension Files

The build process automatically includes:
- `manifest.json`
- `background.js`
- `content.js`
- `content.css`
- Icon files (icon16.png, icon48.png, icon128.png)

These are copied from `public/` to `build/` during the build.

### Step 3: Load in Browser

#### Chrome/Edge:
1. Open `chrome://extensions/`
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked"
4. Select `/app/frontend/build` directory
5. The extension icon will appear in your toolbar!

#### Firefox:
1. Open `about:debugging#/runtime/this-firefox`
2. Click "Load Temporary Add-on"
3. Navigate to `/app/frontend/build`
4. Select `manifest.json`

## \u2699\ufe0f Configuration

### Claude API Key

You provided the API key: `sk-ant-api03-8wa...LgAA`

**To configure in the extension:**
1. Click the extension icon in toolbar
2. Go to "Settings" tab
3. Enter your Claude API key
4. Click "Save API Key"

The key is stored securely in your browser's chrome.storage.sync

## \ud83d\udcdd How to Use

### On LeetCode (or any coding platform):

1. **Navigate to a problem page**
   - Example: https://leetcode.com/problems/two-sum/

2. **Write your JavaScript solution**
   - Use the code editor on the platform

3. **Look for the floating ⚡ button**
   - It appears in the bottom-right corner
   - Click it to open the review panel

4. **Click "Analyze My Code"**
   - Wait 10-15 seconds for AI analysis
   - Review the comprehensive feedback:
     - Time & Space Complexity
     - Code Quality Score
     - Optimization Suggestions
     - Follow-up Questions
     - FAANG Interview Tips

## \ud83d\udc1b Current Limitations (Prototype)

Since this is a **frontend prototype**:

1. **Mock Data in Dev Mode**: When running `yarn start`, you'll see sample review history
2. **Real Extension Mode**: When loaded as an unpacked extension, all features work with real Claude API
3. **Platform Detection**: The content script detects code editors on supported platforms
4. **JavaScript Only**: Currently configured for JavaScript code analysis (can be extended to other languages)

## \ud83e\uddea Testing the Extension

### Test the Popup UI (Development):
```bash
cd /app/frontend
yarn start
# Visit http://localhost:3000
```

You'll see:
- Dashboard with mock stats
- Settings page for API configuration
- Beautiful dark theme UI with purple/cyan gradients

### Test the Full Extension:

1. Build and load the extension (see steps above)
2. Visit https://leetcode.com/problems/two-sum/
3. Write a simple solution:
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
4. Click the floating ⚡ button
5. Click "Analyze My Code"
6. See the AI review appear!

## \ud83c\udfa8 Design Features

The extension has a modern, developer-focused design:

### Color Scheme:
- **Primary**: Purple (#8b5cf6) - Code keywords
- **Secondary**: Cyan (#22d3ee) - Highlights
- **Accent**: Blue (#3b82f6) - Interactive elements
- **Dark Background**: (#1c2333) - Main background

### Visual Effects:
- Glassmorphism panels with backdrop blur
- Smooth animations and transitions
- Gradient buttons with glow effects
- Custom scrollbars
- Floating action button with hover effects

### Typography:
- **UI Text**: Space Grotesk (modern, geometric)
- **Code**: IBM Plex Mono (monospace, technical)

## \ud83d\udd12 Privacy

- API key stored locally in browser
- Code only sent to Claude when you click "Analyze"
- Review history stored locally (max 50 reviews)
- No external tracking or analytics

## \ud83d\ude80 Next Steps (If You Want to Extend)

### Add More Languages:
Edit `content.js` line 77:
```javascript
language: 'javascript'  // Change to 'python', 'java', etc.
```

### Add More Platforms:
Edit `manifest.json` and `content.js` to add platform-specific selectors

### Customize Analysis:
Edit `background.js` line 33 to modify the Claude prompt

## \ud83d\udc4d Ready to Use!

Your extension is fully functional and ready to help you write better code!

**Quick Checklist:**
- [ ] Built the extension (`yarn build`)
- [ ] Loaded in browser (chrome://extensions)
- [ ] Configured API key in Settings
- [ ] Tested on a coding platform
- [ ] Received AI code review

Enjoy your FAANG-level code reviews! \ud83c\udf89
