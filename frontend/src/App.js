import React, { useState, useEffect } from 'react';
import { Settings, Zap, Clock, TrendingUp, Award, CheckCircle, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Badge } from './components/ui/badge';
import { ScrollArea } from './components/ui/scroll-area';
import { toast } from 'sonner';
import './App.css';

function App() {
  const [apiKey, setApiKey] = useState('');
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadSettings = () => {
    // Check if running in extension context
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.sync.get(['claudeApiKey'], (result) => {
        if (result.claudeApiKey) {
          setApiKey(result.claudeApiKey);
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

  const handleSaveApiKey = () => {
    if (!apiKey || apiKey.trim() === '') {
      toast.error('Please enter a valid API key');
      return;
    }

    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.sync.set({ claudeApiKey: apiKey }, () => {
        setIsConfigured(true);
        toast.success('API key saved successfully!');
      });
    } else {
      // Mock save for development
      setIsConfigured(true);
      toast.success('API key saved successfully! (Demo mode)');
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
      case 'Excellent': return 'bg-success/20 text-success border-success/30';
      case 'Good': return 'bg-primary/20 text-primary border-primary/30';
      default: return 'bg-warning/20 text-warning border-warning/30';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background dark">
      {/* Header */}
      <div className="glass-border bg-card/50 backdrop-blur-xl border-b">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-primary flex items-center justify-center shadow-glow">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">CodeReview AI</h1>
                <p className="text-sm text-muted-foreground">FAANG-Level Code Analysis</p>
              </div>
            </div>
            {isConfigured && (
              <Badge className="bg-success/20 text-success border-success/30">
                <CheckCircle className="w-3 h-3 mr-1" />
                Configured
              </Badge>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <Tabs defaultValue={isConfigured ? "dashboard" : "settings"} className="w-full">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-2 mb-8">
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6">
            {!isConfigured ? (
              <Card className="glass-border">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-warning" />
                    Setup Required
                  </CardTitle>
                  <CardDescription>
                    Please configure your Claude API key in the Settings tab to start analyzing code.
                  </CardDescription>
                </CardHeader>
              </Card>
            ) : (
              <>
                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Card className="glass-border transition-smooth hover:shadow-glow-cyan">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        Total Reviews
                      </CardTitle>
                      <Award className="w-4 h-4 text-secondary" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold text-foreground">{stats.totalReviews}</div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Code submissions analyzed
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="glass-border transition-smooth hover:shadow-glow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        Average Score
                      </CardTitle>
                      <TrendingUp className="w-4 h-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold text-foreground">{stats.avgScore}%</div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Code quality rating
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="glass-border transition-smooth hover:shadow-glow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        Top Complexity
                      </CardTitle>
                      <Clock className="w-4 h-4 text-accent" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold text-foreground font-mono">{stats.topComplexity}</div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Most common time complexity
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {/* Review History */}
                <Card className="glass-border">
                  <CardHeader>
                    <CardTitle>Recent Reviews</CardTitle>
                    <CardDescription>
                      Your latest code analysis results
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[400px] custom-scrollbar">
                      {reviewHistory.length === 0 ? (
                        <div className="text-center py-12">
                          <Zap className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                          <p className="text-muted-foreground mb-2">No reviews yet</p>
                          <p className="text-sm text-muted-foreground">
                            Visit a coding platform and click the floating ⚡ button to analyze your code
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {reviewHistory.map((review, index) => (
                            <div
                              key={index}
                              className="p-4 rounded-lg glass-border transition-smooth hover:bg-muted/50"
                            >
                              <div className="flex items-start justify-between mb-2">
                                <div>
                                  <h3 className="font-semibold text-foreground">
                                    {review.problemTitle}
                                  </h3>
                                  <p className="text-sm text-muted-foreground">
                                    {review.language} • {formatTimestamp(review.timestamp)}
                                  </p>
                                </div>
                                <Badge className={getRatingColor(review.analysis?.overallRating)}>
                                  {review.analysis?.overallRating || 'N/A'}
                                </Badge>
                              </div>
                              <div className="grid grid-cols-2 gap-4 mt-3">
                                <div>
                                  <p className="text-xs text-muted-foreground">Time Complexity</p>
                                  <p className="text-sm font-mono text-secondary">
                                    {review.analysis?.timeComplexity?.result || 'N/A'}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-xs text-muted-foreground">Space Complexity</p>
                                  <p className="text-sm font-mono text-secondary">
                                    {review.analysis?.spaceComplexity?.result || 'N/A'}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </ScrollArea>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            <Card className="glass-border">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="w-5 h-5 text-primary" />
                  API Configuration
                </CardTitle>
                <CardDescription>
                  Configure your Claude API key to enable code analysis
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="apiKey">Claude API Key</Label>
                  <Input
                    id="apiKey"
                    type="password"
                    placeholder="sk-ant-api03-..."
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="font-mono"
                  />
                  <p className="text-xs text-muted-foreground">
                    Get your API key from{' '}
                    <a
                      href="https://console.anthropic.com/settings/keys"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      console.anthropic.com
                    </a>
                  </p>
                </div>
                <Button
                  onClick={handleSaveApiKey}
                  className="w-full gradient-primary text-white hover:opacity-90"
                >
                  Save API Key
                </Button>
              </CardContent>
            </Card>

            <Card className="glass-border">
              <CardHeader>
                <CardTitle>How to Use</CardTitle>
                <CardDescription>
                  Get started with CodeReview AI in 3 simple steps
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ol className="space-y-4">
                  <li className="flex gap-3">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold">
                      1
                    </div>
                    <div>
                      <p className="font-medium text-foreground">Visit a Coding Platform</p>
                      <p className="text-sm text-muted-foreground">
                        Navigate to LeetCode, HackerRank, or any supported coding platform
                      </p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-secondary/20 text-secondary flex items-center justify-center font-bold">
                      2
                    </div>
                    <div>
                      <p className="font-medium text-foreground">Write Your Code</p>
                      <p className="text-sm text-muted-foreground">
                        Solve the problem using JavaScript in the code editor
                      </p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-accent/20 text-accent flex items-center justify-center font-bold">
                      3
                    </div>
                    <div>
                      <p className="font-medium text-foreground">Click the Lightning Button</p>
                      <p className="text-sm text-muted-foreground">
                        Click the floating ⚡ button to get instant AI-powered code review
                      </p>
                    </div>
                  </li>
                </ol>
              </CardContent>
            </Card>

            <Card className="glass-border border-primary/30">
              <CardHeader>
                <CardTitle className="text-primary">Supported Platforms</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  {['LeetCode', 'HackerRank', 'CodeForces', 'CodeChef', 'AtCoder', 'TopCoder', 'Exercism', 'HackerEarth'].map(platform => (
                    <div key={platform} className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                      <CheckCircle className="w-4 h-4 text-success" />
                      <span className="text-sm text-foreground">{platform}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default App;
