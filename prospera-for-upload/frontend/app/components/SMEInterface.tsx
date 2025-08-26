'use client';

import React, { useState } from 'react';
import { Send, Globe, Brain, Zap, TrendingUp, AlertCircle, CheckCircle, RefreshCw } from 'lucide-react';

interface AnalysisResult {
  success: boolean;
  analysis?: any;
  method?: string;
  fallback?: boolean;
  confidence?: number;
  note?: string;
  userAction?: string;
}

export default function SMEInterface() {
  const [url, setUrl] = useState('');
  const [selectedMode, setSelectedMode] = useState('auto');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [analysisStage, setAnalysisStage] = useState('');

  const stages = [
    'Validating business website...',
    'Extracting business information...',
    'Analyzing with AI providers...',
    'Identifying growth opportunities...',
    'Generating recommendations...'
  ];

  const modes = [
    {
      id: 'auto',
      name: 'Auto Discovery',
      description: 'AI automatically finds opportunities',
      icon: <Zap className="w-5 h-5" />
    },
    {
      id: 'guided',
      name: 'Guided Analysis',
      description: 'Step-by-step opportunity discovery',
      icon: <Brain className="w-5 h-5" />
    },
    {
      id: 'expert',
      name: 'Deep Analysis',
      description: 'Comprehensive business intelligence',
      icon: <TrendingUp className="w-5 h-5" />
    }
  ];

  const handleAnalyze = async () => {
    if (!url.trim()) return;
    
    setIsAnalyzing(true);
    setAnalysisResult(null);
    
    try {
      // Call the working backend endpoint directly
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/simple-analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      
      const result = await response.json();
      setAnalysisResult(result);
      
    } catch (error) {
      setAnalysisResult({
        success: false,
        method: 'error',
        note: 'Analysis failed. Please try again or contact support.'
      });
    } finally {
      setIsAnalyzing(false);
      setAnalysisStage('');
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold text-gray-900">
          Discover Hidden Growth Opportunities
        </h1>
        <p className="text-xl text-gray-600">
          Enter your business website and get AI-powered insights to grow your company
        </p>
      </div>

      {/* URL Input */}
      <div className="bg-white rounded-xl shadow-lg p-8">
        <div className="space-y-6">
          <div className="flex items-center space-x-3">
            <Globe className="w-6 h-6 text-blue-600" />
            <label className="text-lg font-semibold text-gray-800">Your Business Website</label>
          </div>
          
          <div className="flex space-x-4">
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://your-business.com"
              className="flex-1 px-6 py-4 text-lg border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={isAnalyzing}
            />
            <button
              onClick={handleAnalyze}
              disabled={isAnalyzing || !url.trim()}
              className="px-8 py-4 bg-blue-600 text-white text-lg font-semibold rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-3"
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw className="w-6 h-6 animate-spin" />
                  <span>Analyzing...</span>
                </>
              ) : (
                <>
                  <Send className="w-6 h-6" />
                  <span>Discover Opportunities</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Analysis Mode Selection */}
      <div className="bg-white rounded-xl shadow-lg p-8">
        <h3 className="text-xl font-semibold text-gray-900 mb-6">Analysis Depth</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {modes.map((mode) => (
            <button
              key={mode.id}
              onClick={() => setSelectedMode(mode.id)}
              className={`p-6 rounded-xl border-2 transition-all ${
                selectedMode === mode.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center space-x-4">
                <div className={`p-3 rounded-lg ${selectedMode === mode.id ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-600'}`}>
                  {mode.icon}
                </div>
                <div className="text-left">
                  <div className="text-lg font-semibold text-gray-900">{mode.name}</div>
                  <div className="text-sm text-gray-600">{mode.description}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Analysis Progress */}
      {isAnalyzing && (
        <div className="bg-white rounded-xl shadow-lg p-8">
          <div className="flex items-center space-x-4 mb-6">
            <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
            <h3 className="text-xl font-semibold text-gray-900">Analyzing Your Business</h3>
          </div>
          <div className="space-y-4">
            <div className="text-gray-600">{analysisStage}</div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div 
                className="bg-blue-600 h-3 rounded-full transition-all duration-500" 
                style={{width: `${(stages.indexOf(analysisStage) + 1) / stages.length * 100}%`}}
              ></div>
            </div>
            <div className="text-sm text-gray-500">
              This may take 30-60 seconds as we analyze multiple data sources...
            </div>
          </div>
        </div>
      )}

      {/* Results Display */}
      {analysisResult && (
        <div className="space-y-6">
          {/* Success Results */}
          {analysisResult.success && analysisResult.analysis && (
            <div className="bg-white rounded-xl shadow-lg p-8">
              <div className="flex items-center space-x-3 mb-6">
                <CheckCircle className="w-8 h-8 text-green-500" />
                <div>
                  <h3 className="text-2xl font-semibold text-gray-900">Growth Opportunities Discovered</h3>
                  <p className="text-gray-600">
                    Analysis method: {analysisResult.method} • Confidence: {analysisResult.confidence || 'N/A'}%
                  </p>
                </div>
              </div>

              {/* Opportunities Grid */}
              {analysisResult.analysis.opportunities && analysisResult.analysis.opportunities.length > 0 && (
                <div className="mb-8">
                  <h4 className="text-xl font-semibold text-gray-900 mb-4">Growth Opportunities</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {analysisResult.analysis.opportunities.map((opportunity: any, index: number) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                        <div className="flex items-start space-x-3">
                          <div className="bg-blue-100 rounded-lg p-2 flex-shrink-0">
                            <TrendingUp className="w-5 h-5 text-blue-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h5 className="font-semibold text-gray-900 mb-2">{opportunity.title}</h5>
                            <p className="text-sm text-gray-600 mb-3">{opportunity.description}</p>
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <div>
                                <span className="text-gray-500">Difficulty:</span>
                                <span className={`ml-1 font-medium ${
                                  opportunity.difficulty === 'Low' ? 'text-green-600' :
                                  opportunity.difficulty === 'Medium' ? 'text-yellow-600' : 'text-red-600'
                                }`}>{opportunity.difficulty}</span>
                              </div>
                              <div>
                                <span className="text-gray-500">Impact:</span>
                                <span className={`ml-1 font-medium ${
                                  opportunity.revenueImpact === 'High' ? 'text-green-600' :
                                  opportunity.revenueImpact === 'Medium' ? 'text-yellow-600' : 'text-gray-600'
                                }`}>{opportunity.revenueImpact}</span>
                              </div>
                              <div>
                                <span className="text-gray-500">Timeline:</span>
                                <span className="ml-1 font-medium text-gray-700">{opportunity.timeframe}</span>
                              </div>
                              <div>
                                <span className="text-gray-500">Investment:</span>
                                <span className="ml-1 font-medium text-gray-700">{opportunity.investment}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Market Segments */}
              {analysisResult.analysis.marketSegments && analysisResult.analysis.marketSegments.length > 0 && (
                <div className="mb-8">
                  <h4 className="text-xl font-semibold text-gray-900 mb-4">New Market Opportunities</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {analysisResult.analysis.marketSegments.map((market: any, index: number) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-6">
                        <h5 className="font-semibold text-gray-900 mb-2">{market.name}</h5>
                        <p className="text-sm text-gray-600 mb-2">{market.fit}</p>
                        <p className="text-sm text-gray-700">
                          <span className="font-medium">Strategy:</span> {market.strategy}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recommendations */}
              {analysisResult.analysis.recommendations && analysisResult.analysis.recommendations.length > 0 && (
                <div>
                  <h4 className="text-xl font-semibold text-gray-900 mb-4">Next Steps</h4>
                  <ul className="space-y-2">
                    {analysisResult.analysis.recommendations.map((recommendation: string, index: number) => (
                      <li key={index} className="flex items-start space-x-2">
                        <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <span className="text-gray-700">{recommendation}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Fallback Results */}
          {analysisResult.fallback && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
              <div className="flex items-center space-x-3 mb-4">
                <AlertCircle className="w-6 h-6 text-yellow-600" />
                <h3 className="text-lg font-semibold text-yellow-800">Limited Analysis Available</h3>
              </div>
              
              <div className="text-yellow-800 mb-4">{analysisResult.note}</div>
              
              {analysisResult.userAction === 'manual_completion_required' && (
                <div className="bg-white rounded-lg p-4 border border-yellow-200">
                  <h4 className="font-semibold text-gray-900 mb-2">Manual Analysis Framework</h4>
                  <p className="text-sm text-gray-600">
                    Complete the business analysis using our structured framework. This ensures you still get valuable insights even when AI is unavailable.
                  </p>
                  <button className="mt-3 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700">
                    View Manual Framework
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Error Results */}
          {!analysisResult.success && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-6">
              <div className="flex items-center space-x-3 mb-4">
                <AlertCircle className="w-6 h-6 text-red-600" />
                <h3 className="text-lg font-semibold text-red-800">Analysis Failed</h3>
              </div>
              <div className="text-red-800">{analysisResult.note}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
} 