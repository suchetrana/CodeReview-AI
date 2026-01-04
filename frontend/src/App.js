import React, { useState, useEffect } from 'react';
import { Settings, Clock, TrendingUp, Award, CheckCircle, AlertCircle, ChevronRight, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Badge } from './components/ui/badge';
import { ScrollArea } from './components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { toast } from 'sonner';
import './App.css';

// AI Provider configurations
const AI_PROVIDERS = {
  groq: {
    name: 'Groq (Free)',
    placeholder: 'gsk_...',
    url: 'https://console.groq.com/keys',
    description: 'Fast & Free tier available - Recommended for testing'
  },
  openai: {
    name: 'OpenAI GPT-4',
    placeholder: 'sk-...',
    url: 'https://platform.openai.com/api-keys',
    description: 'Most capable, requires paid API access'
  },
  gemini: {
    name: 'Google Gemini',
    placeholder: 'AIza...',
    url: 'https://aistudio.google.com/app/apikey',
    description: 'Free tier available with Google account'
  },
  claude: {
    name: 'Claude (Anthropic)',
    placeholder: 'sk-ant-api03-...',
    url: 'https://console.anthropic.com/settings/keys',
    description: 'Excellent for code review, requires paid access'
  }
};

function App() {
  const [provider, setProvider] = useState('groq');
  const [apiKeys, setApiKeys] = useState({
    claude: '',
    openai: '',
    gemini: '',
    groq: ''
  });
  const [isConfigured, setIsConfigured] = useState(false);
  const [reviewHistory, setReviewHistory] = useState([]);
  const [stats, setStats] = useState({
    totalReviews: 0,
    avgScore: 0,
    topComplexity: 'N/A'
  });

  useEffect(() => {
    // Load API key and history
    loadSettings();
  }, []);

  const loadSettings = () => {
    // Check if running in extension context
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.sync.get(['apiProvider', 'claudeApiKey', 'openaiApiKey', 'geminiApiKey', 'groqApiKey'], (result) => {
        const savedProvider = result.apiProvider || 'groq';
        setProvider(savedProvider);
        
        const keys = {
          claude: result.claudeApiKey || '',
          openai: result.openaiApiKey || '',
          gemini: result.geminiApiKey || '',
          groq: result.groqApiKey || ''
        };
        setApiKeys(keys);
        
        // Check if current provider has a key
        if (keys[savedProvider]) {
          setIsConfigured(true);
        }
      });

      chrome.storage.local.get(['reviewHistory'], (result) => {
        if (result.reviewHistory) {
          setReviewHistory(result.reviewHistory);
          calculateStats(result.reviewHistory);
        }
      });
    } else {
      // Mock data for development
      const mockHistory = [
        {
          problemTitle: 'Two Sum',
          language: 'javascript',
          timestamp: Date.now() - 3600000,
          analysis: {
            overallRating: 'Good',
            timeComplexity: { result: 'O(n)' },
            spaceComplexity: { result: 'O(n)' },
            codeQuality: { score: 85 }
          }
        },
        {
          problemTitle: 'Longest Substring',
          language: 'javascript',
          timestamp: Date.now() - 7200000,
          analysis: {
            overallRating: 'Excellent',
            timeComplexity: { result: 'O(n)' },
            spaceComplexity: { result: 'O(1)' },
            codeQuality: { score: 95 }
          }
        }
      ];
      setReviewHistory(mockHistory);
      calculateStats(mockHistory);
    }
  };

  const calculateStats = (history) => {
    if (history.length === 0) return;
    
    const totalReviews = history.length;
    const avgScore = history.reduce((acc, item) => 
      acc + (item.analysis?.codeQuality?.score || 0), 0) / totalReviews;
    
    setStats({
      totalReviews,
      avgScore: Math.round(avgScore),
      topComplexity: 'O(n)'
    });
  };

  const handleApiKeyChange = (value) => {
    setApiKeys(prev => ({ ...prev, [provider]: value }));
  };

  const handleSaveApiKey = () => {
    const currentKey = apiKeys[provider];
    if (!currentKey || currentKey.trim() === '') {
      toast.error('Please enter a valid API key');
      return;
    }

    if (typeof chrome !== 'undefined' && chrome.storage) {
      const saveData = {
        apiProvider: provider,
        [`${provider}ApiKey`]: currentKey
      };
      
      chrome.storage.sync.set(saveData, () => {
        setIsConfigured(true);
        toast.success(`${AI_PROVIDERS[provider].name} API key saved!`);
      });
    } else {
      // Mock save for development
      setIsConfigured(true);
      toast.success(`${AI_PROVIDERS[provider].name} API key saved! (Demo mode)`);
    }
  };

  const handleProviderChange = (newProvider) => {
    setProvider(newProvider);
    // Check if this provider already has a key saved
    setIsConfigured(!!apiKeys[newProvider]);
    
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.sync.set({ apiProvider: newProvider });
    }
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(hours / 24);
    
    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    return 'Just now';
  };

  const getRatingColor = (rating) => {
    switch (rating) {
      case 'Excellent': return 'bg-success/10 text-success border-success/20';
      case 'Good': return 'bg-primary/10 text-primary border-primary/20';
      default: return 'bg-warning/10 text-warning border-warning/20';
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header - Clean, minimal */}
      <header className="border-b border-border">
        <div className="max-w-3xl mx-auto px-6 py-5">
          <div className="flex items-center justify-between animate-in">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-semibold text-sm">CR</span>
              </div>
              <div>
                <h1 className="text-lg font-semibold text-foreground tracking-tight">CodeReview</h1>
              </div>
            </div>
            {isConfigured && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="status-dot active"></span>
                <span>{AI_PROVIDERS[provider].name.split(' ')[0]}</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Accent line */}
      <div className="h-px bg-primary/30 line-reveal"></div>

      <main className="max-w-3xl mx-auto px-6 py-8">
        <Tabs defaultValue={isConfigured ? "dashboard" : "settings"} className="w-full">
          <TabsList className="w-full max-w-xs bg-muted/50 border border-border p-1 rounded-lg mb-8 animate-in delay-1">
            <TabsTrigger value="dashboard" className="flex-1 text-sm">Overview</TabsTrigger>
            <TabsTrigger value="settings" className="flex-1 text-sm">Setup</TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6">
            {!isConfigured ? (
              <div className="card-base p-6 animate-in delay-2">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center flex-shrink-0">
                    <AlertCircle className="w-5 h-5 text-warning" />
                  </div>
                  <div>
                    <h3 className="font-medium text-foreground mb-1">Setup required</h3>
                    <p className="text-sm text-muted-foreground">
                      Add your API key in Setup tab to start reviewing code.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Stats - Minimal grid */}
                <div className="grid grid-cols-3 gap-4 animate-in delay-2">
                  <div className="card-base p-4 hover-lift">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Reviews</p>
                    <p className="text-2xl font-semibold text-foreground">{stats.totalReviews}</p>
                  </div>
                  <div className="card-base p-4 hover-lift">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Avg Score</p>
                    <p className="text-2xl font-semibold text-foreground">{stats.avgScore}<span className="text-sm text-muted-foreground">%</span></p>
                  </div>
                  <div className="card-base p-4 hover-lift">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Complexity</p>
                    <p className="text-2xl font-semibold text-foreground mono">{stats.topComplexity}</p>
                  </div>
                </div>

                {/* Review History - Clean list */}
                <div className="card-base animate-in delay-3">
                  <div className="p-4 border-b border-border">
                    <h2 className="font-medium text-foreground">Recent</h2>
                  </div>
                  <ScrollArea className="h-[360px] custom-scrollbar">
                    {reviewHistory.length === 0 ? (
                      <div className="p-8 text-center">
                        <p className="text-muted-foreground text-sm mb-1">No reviews yet</p>
                        <p className="text-xs text-muted-foreground/60">
                          Click the floating button on any coding platform
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y divide-border">
                        {reviewHistory.map((review, index) => (
                          <div key={index} className="p-4 transition-base hover:bg-muted/30">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <h3 className="font-medium text-foreground text-sm">
                                  {review.problemTitle}
                                </h3>
                                <p className="text-xs text-muted-foreground">
                                  {review.language} · {formatTimestamp(review.timestamp)}
                                </p>
                              </div>
                              <Badge variant="outline" className={`text-xs ${getRatingColor(review.analysis?.overallRating)}`}>
                                {review.analysis?.overallRating || 'N/A'}
                              </Badge>
                            </div>
                            <div className="flex gap-6 mt-3">
                              <div>
                                <p className="text-xs text-muted-foreground">Time</p>
                                <p className="text-sm mono text-foreground">
                                  {review.analysis?.timeComplexity?.result || '—'}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground">Space</p>
                                <p className="text-sm mono text-foreground">
                                  {review.analysis?.spaceComplexity?.result || '—'}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </div>
              </>
            )}
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            {/* API Configuration */}
            <div className="card-base animate-in delay-2">
              <div className="p-4 border-b border-border">
                <h2 className="font-medium text-foreground">API Configuration</h2>
              </div>
              <div className="p-4 space-y-4">
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground uppercase tracking-wide">Provider</Label>
                  <Select value={provider} onValueChange={handleProviderChange}>
                    <SelectTrigger className="w-full bg-muted/30 border-border">
                      <SelectValue placeholder="Select provider" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="groq">
                        <span className="flex items-center gap-2">
                          <span className="status-dot bg-emerald-500"></span>
                          Groq · Free
                        </span>
                      </SelectItem>
                      <SelectItem value="gemini">
                        <span className="flex items-center gap-2">
                          <span className="status-dot bg-blue-500"></span>
                          Gemini · Free
                        </span>
                      </SelectItem>
                      <SelectItem value="openai">
                        <span className="flex items-center gap-2">
                          <span className="status-dot bg-emerald-400"></span>
                          OpenAI · Paid
                        </span>
                      </SelectItem>
                      <SelectItem value="claude">
                        <span className="flex items-center gap-2">
                          <span className="status-dot bg-orange-500"></span>
                          Claude · Paid
                        </span>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">{AI_PROVIDERS[provider].description}</p>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground uppercase tracking-wide">API Key</Label>
                  <Input
                    type="password"
                    placeholder={AI_PROVIDERS[provider].placeholder}
                    value={apiKeys[provider]}
                    onChange={(e) => handleApiKeyChange(e.target.value)}
                    className="bg-muted/30 border-border mono text-sm"
                  />
                  <a
                    href={AI_PROVIDERS[provider].url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                  >
                    Get API key <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <Button
                  onClick={handleSaveApiKey}
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  Save Configuration
                </Button>

                {isConfigured && (
                  <div className="flex items-center gap-2 p-3 rounded-md bg-success/5 border border-success/10">
                    <CheckCircle className="w-4 h-4 text-success" />
                    <span className="text-sm text-success">Connected to {AI_PROVIDERS[provider].name}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Guide */}
            <div className="card-base animate-in delay-3">
              <div className="p-4 border-b border-border">
                <h2 className="font-medium text-foreground">How it works</h2>
              </div>
              <div className="p-4">
                <ol className="space-y-3">
                  {[
                    { step: '01', text: 'Open any coding platform (LeetCode, HackerRank, etc.)' },
                    { step: '02', text: 'Write your solution in the editor' },
                    { step: '03', text: 'Click the floating button to analyze' }
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-3">
                      <span className="text-xs mono text-primary">{item.step}</span>
                      <span className="text-sm text-muted-foreground">{item.text}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            {/* Supported Platforms - Compact */}
            <div className="card-base animate-in delay-4">
              <div className="p-4 border-b border-border flex items-center justify-between">
                <h2 className="font-medium text-foreground">Platforms</h2>
                <span className="text-xs text-muted-foreground">8 supported</span>
              </div>
              <div className="p-4">
                <div className="flex flex-wrap gap-2">
                  {['LeetCode', 'HackerRank', 'CodeForces', 'CodeChef', 'AtCoder', 'TopCoder', 'Exercism', 'HackerEarth'].map(platform => (
                    <span key={platform} className="px-2 py-1 text-xs rounded bg-muted/50 text-muted-foreground border border-border">
                      {platform}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Languages - Minimal */}
            <div className="card-base animate-in delay-5">
              <div className="p-4 border-b border-border flex items-center justify-between">
                <h2 className="font-medium text-foreground">Languages</h2>
                <span className="text-xs text-muted-foreground">20+ supported</span>
              </div>
              <div className="p-4">
                <div className="flex flex-wrap gap-2">
                  {['JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'Go', 'Rust', 'Ruby'].map(lang => (
                    <span key={lang} className="px-2 py-1 text-xs rounded bg-muted/50 text-muted-foreground border border-border mono">
                      {lang}
                    </span>
                  ))}
                  <span className="px-2 py-1 text-xs rounded bg-muted/50 text-muted-foreground border border-border">
                    +12 more
                  </span>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer accent */}
      <div className="fixed bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent"></div>
    </div>
  );
}

export default App;
