# \ud83d\ude80 CodeReview AI - Complete Setup & Usage Guide

## \ud83c\udf89 What You've Built

A professional browser extension that provides **FAANG-level code reviews** using Claude AI. It works on all major coding platforms and gives you instant feedback on:

- ⏱️ Time & Space Complexity
- \ud83c\udfaf Code Quality Score (0-100)
- \ud83d\ude80 Optimization Suggestions  
- \ud83d\udcac Follow-up Interview Questions
- \ud83d\udca1 FAANG Interview Tips

---

## \ud83d\udcce Quick Start (3 Steps)

### Step 1: Build the Extension

```bash
cd /app/frontend
yarn build
```

✅ **Output**: Production-ready extension in `/app/frontend/build/`

### Step 2: Load in Browser

#### For Chrome/Edge/Brave:
1. Open **chrome://extensions/**
2. Toggle ON "Developer mode" (top-right corner)
3. Click **"Load unpacked"**
4. Select folder: `/app/frontend/build`
5. Done! \u26a1 Extension icon appears in toolbar

#### For Firefox:
1. Open **about:debugging#/runtime/this-firefox**
2. Click **"Load Temporary Add-on"**
3. Navigate to `/app/frontend/build`
4. Select **manifest.json**
5. Done! Extension loads temporarily

### Step 3: Configure API Key

1. Click the extension icon in your toolbar
2. Click **"Settings"** tab
3. Enter your Claude API key:
   ```
   sk-ant-api03-8wa...LgAA
   ```
4. Click **"Save API Key"**
5. ✅ Green badge shows "Configured"

---

## \ud83c\udfae How to Use on Coding Platforms

### Example: LeetCode

1. **Go to any problem**
   - Example: https://leetcode.com/problems/two-sum/

2. **Write your solution** (JavaScript)
   ```javascript
   function twoSum(nums, target) {
       for (let i = 0; i < nums.length; i++) {
           for (let j = i + 1; j < nums.length; j++) {
               if (nums[i] + nums[j] === target) {
                   return [i, j];
               }
           }
       }
   }
   ```

3. **Look for the floating button**
   - A purple ⚡ button appears in the **bottom-right corner**
   - It has a glowing animation

4. **Click the ⚡ button**
   - A beautiful glass panel slides in from the right
   - Shows: "CodeReview AI" header

5. **Click "🚀 Analyze My Code"**
   - Panel shows "Analyzing your code with Claude AI..."
   - Wait 10-15 seconds

6. **Review the results!**
   You'll see:
   - ⏱️ **Time Complexity**: O(n²) - "Nested loops iterate..."
   - \ud83d\udcbe **Space Complexity**: O(1) - "Only constant variables..."
   - ⭐ **Overall Rating**: Good (or Excellent/Needs Improvement)
   - ✨ **Strengths**: "Clear variable naming, simple logic"
   - ⚠️ **Weaknesses**: "Can be optimized, missing edge cases"
   - \ud83d\ude80 **Optimizations**: "Use HashMap for O(n) solution..."
   - \ud83d\udcac **Follow-ups**: "What if array is sorted?", "Handle duplicates?"
   - \ud83c\udfaf **FAANG Tips**: "Discuss time-space tradeoff upfront"

7. **Click "🔄 Re-analyze"** to analyze again after making changes

8. **Click × to close** the panel

---

## \ud83c\udf10 Supported Platforms

The extension automatically works on:

| Platform | URL Pattern | Status |
|----------|-------------|--------|
| LeetCode | leetcode.com | ✅ Full Support |
| HackerRank | hackerrank.com | ✅ Full Support |
| CodeForces | codeforces.com | ✅ Full Support |
| CodeChef | codechef.com | ✅ Full Support |
| AtCoder | atcoder.jp | ✅ Full Support |
| TopCoder | topcoder.com | ✅ Full Support |
| Exercism | exercism.org | ✅ Full Support |
| HackerEarth | hackerearth.com | ✅ Full Support |

**Note**: Currently optimized for **JavaScript** code. Other languages can be added by modifying `content.js`.

---

## \ud83d\udcca Dashboard & History

### Viewing Your Progress

1. Click the extension icon
2. You're on the **Dashboard** tab by default
3. See your stats:
   - 📊 **Total Reviews**: Number of code reviews you've done
   - 📈 **Average Score**: Your average code quality score
   - ⏱️ **Top Complexity**: Most common time complexity in your solutions

### Review History

Scroll down to see:
- Recent reviews with problem name
- Time & space complexity for each
- Overall rating (Excellent/Good/Needs Improvement)
- Timestamp (e.g., "2h ago")

**Storage**: Last 50 reviews saved locally in your browser

---

## \ud83c\udfa8 Design Highlights

### Color Palette
- **Primary Purple**: #8b5cf6 - Main brand color
- **Cyan Accent**: #22d3ee - Highlights and success states
- **Blue**: #3b82f6 - Interactive elements
- **Dark Background**: #1c2333 - Easy on eyes

### Visual Effects
- 🌊 **Glassmorphism**: Frosted glass panels with blur
- ✨ **Smooth Animations**: 300ms slide-in transitions
- 🌟 **Glow Effects**: Purple/cyan shadows on hover
- 🎯 **Custom Scrollbars**: Styled to match theme

### Typography
- **UI Text**: Space Grotesk (geometric, modern)
- **Code**: IBM Plex Mono (technical, clear)

---

## \ud83d\udd27 File Structure

```
/app/frontend/
├── build/                  # Production build (load this in browser!)
│   ├── manifest.json       # Extension configuration
│   ├── background.js       # Claude API integration
│   ├── content.js          # Code detection & UI injection
│   ├── content.css         # Panel styles
│   ├── index.html          # Popup page
│   ├── static/             # React app bundles
│   └── icon*.png           # Extension icons
│
├── src/                    # React source code
│   ├── App.js              # Main popup UI
│   ├── index.js            # React entry
│   ├── index.css           # Design system & tokens
│   └── components/         # Shadcn UI components
│
├── public/                 # Static files (copied to build/)
│   ├── manifest.json
│   ├── background.js
│   ├── content.js
│   └── content.css
│
└── Documentation files
    ├── README.md           # Main documentation
    ├── EXTENSION_GUIDE.md  # Setup instructions
    └── FEATURES.md         # Feature overview
```

---

## \ud83d\udc1b Troubleshooting

### Issue: Extension Icon Not Showing

**Solution**:
1. Go to chrome://extensions/
2. Verify extension is enabled (blue toggle)
3. Click the puzzle piece icon (🧩) in Chrome toolbar
4. Pin the CodeReview AI extension

### Issue: Floating Button Not Appearing

**Possible Causes**:
1. Not on a supported platform → Check supported platforms list
2. Page not fully loaded → Refresh the page
3. Ad blocker interference → Disable for coding platforms

**Debug**:
1. Right-click on page → Inspect
2. Open Console tab
3. Look for "CodeReview AI Extension loaded" message
4. If missing, check content script permissions

### Issue: "API Key Not Configured" Error

**Solution**:
1. Click extension icon
2. Go to Settings tab
3. Enter API key: `sk-ant-api03-8wa...LgAA`
4. Click "Save API Key"
5. Refresh the coding platform page

### Issue: Analysis Takes Too Long / Times Out

**Possible Causes**:
1. Very long code (>5000 lines) → Break into smaller functions
2. Network slow → Check internet connection
3. Claude API rate limit → Wait a minute and try again

### Issue: Code Not Detected

**Solutions**:
1. Make sure code is in the editor (not just in your mind!)
2. Try typing something in the editor first
3. Refresh the page and try again
4. Check if editor uses Monaco or CodeMirror (supported)

---

## \ud83d\udd12 Privacy & Security

### What's Stored Locally
- ✅ API key (chrome.storage.sync) - encrypted by browser
- ✅ Review history (chrome.storage.local) - max 50 reviews
- ✅ Settings preferences

### What's Sent to Claude API
- ✅ Your code (only when you click "Analyze")
- ✅ Programming language
- ✅ Problem title (if available)

### What's NOT Collected
- ❌ No tracking/analytics
- ❌ No telemetry
- ❌ No data sold to third parties
- ❌ No account creation required

### API Key Security
- Stored in Chrome's secure storage (same as passwords)
- Never logged or exposed
- Can be deleted anytime from Settings
- Only sent to official Claude API endpoint

---

## \ud83e\uddd1\u200d\ud83d\udcbb Advanced Usage Tips

### 1. Compare Solutions
1. Analyze your initial solution
2. Optimize based on suggestions
3. Analyze again to see improvement
4. Compare the two reviews side-by-side

### 2. Learn Patterns
- Keep track of common optimizations
- Note recurring follow-up questions
- Study FAANG tips for each problem type

### 3. Interview Simulation
- Solve problem without hints
- Analyze your solution
- Answer the follow-up questions out loud
- Explain optimizations to yourself

### 4. Track Progress
- Review your history weekly
- Notice if average score is improving
- Identify patterns in your weak areas

---

## \ud83d\ude80 Future Enhancements (Ideas)

Want to extend this? Here are some ideas:

### Add More Languages
Edit `content.js` line 77:
```javascript
// Change from:
language: 'javascript',

// To:
language: detectLanguage(), // Auto-detect from platform
```

### Add Custom Prompts
Edit `background.js` to customize the Claude prompt for:
- Specific problem types (arrays, trees, graphs)
- Specific learning goals (optimization vs. readability)
- Different interview companies

### Export Reviews
Add a feature to export review history as:
- PDF for study notes
- Markdown for GitHub
- CSV for analysis

---

## \ud83d\udcda Learning Resources

To get the most from this extension:

### Before Using
- Understand basic Big O notation
- Know common data structures
- Practice explaining code out loud

### While Using
- Don't just read the feedback - understand WHY
- Try to implement suggestions yourself
- Research unfamiliar terms or patterns

### After Using
- Keep a coding journal
- Note patterns in your mistakes
- Practice explaining complexity analysis

---

## ✨ Example Full Workflow

### Problem: Reverse a Linked List

1. **Write Initial Solution**:
```javascript
function reverseList(head) {
    let prev = null;
    let curr = head;
    while (curr) {
        let next = curr.next;
        curr.next = prev;
        prev = curr;
        curr = next;
    }
    return prev;
}
```

2. **Click ⚡ Button** → "Analyze My Code"

3. **Review Results**:
   - Time: O(n) ✅
   - Space: O(1) ✅
   - Score: 90/100 ✅
   - Rating: Excellent ⭐⭐⭐

4. **Read Feedback**:
   - Strengths: "Optimal solution, good variable names"
   - Follow-ups: "Can you do it recursively?"
   - FAANG Tip: "Mention iterative vs recursive tradeoffs"

5. **Try Recursive Version** (for practice):
```javascript
function reverseList(head, prev = null) {
    if (!head) return prev;
    let next = head.next;
    head.next = prev;
    return reverseList(next, head);
}
```

6. **Analyze Again** to see the space complexity difference!

---

## \ud83c\udf1f Success Stories (What You'll Achieve)

With regular use of this extension:

### Week 1
- ✅ Understand time/space complexity analysis
- ✅ Recognize common optimization patterns
- ✅ Start thinking about edge cases

### Week 2-4
- ✅ Write more optimal first solutions
- ✅ Anticipate follow-up questions
- ✅ Explain code clearly and confidently

### Month 2-3
- ✅ Hit 80+ average code quality score
- ✅ Master common algorithm patterns
- ✅ Feel confident in coding interviews

---

## \ud83d\udc4f You're All Set!

Your extension is ready to help you level up your coding skills!

### Quick Checklist
- ✅ Extension built (`yarn build`)
- ✅ Loaded in browser (chrome://extensions)
- ✅ API key configured in Settings
- ✅ Tested on a coding platform
- ✅ Received first AI code review

### Next Steps
1. Visit LeetCode or HackerRank
2. Solve a problem
3. Get instant feedback
4. Level up your skills! \ud83d\ude80

---

**Happy Coding! May your complexity be optimal and your interviews successful! \ud83c\udf89**

---

## \ud83d\udce7 Need Help?

- Check the browser console for errors
- Review FEATURES.md for capabilities
- Read README.md for technical details
- Check manifest.json permissions

Remember: This is a **learning tool** - use it to understand WHY certain patterns work, not just WHAT to implement! \ud83e\udde0
