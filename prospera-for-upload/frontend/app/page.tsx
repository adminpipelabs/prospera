'use client';

import React, { useState, useEffect } from 'react';
import ReportViewer from './components/ReportViewer';
import { api, apiConfig, llmApi, debugApi } from './lib/api';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  message: string;
  timestamp: string;
  provider?: string;
  isAnalysis?: boolean;
  smartContext?: {
    business_type?: string;
    goal?: string;
    optimization?: string;
  };
}

interface LLMProvider {
  id: 'claude' | 'openai' | 'gemini' | 'perplexity';
  name: string;
  icon: string;
  color: string;
  enabled: boolean;
}

interface SmartAnalysis {
  detected_context: {
    business_type: string;
    industry: string;
    company_size: string;
    market_scope: string;
  };
  detected_goal: {
    primary: string;
    urgency: string;
    specificity: string;
  };
  optimized_prompts: Record<string, {
    reasoning: string;
    focus_areas: string[];
  }>;
}

interface BusinessGoal {
  id: string;
  goalText: string;
  goalCategory: string;
  goalType: string;
  supportingData: Record<string, any>;
  usageCount: number;
  lastUsedAt?: string;
  createdAt: string;
  isSearchable: boolean;
  needsSupportingData: boolean;
}

interface SmartQuestion {
  field: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'multiselect' | 'checkbox';
  options?: string[];
  placeholder?: string;
  description?: string;
  required: boolean;
}

export default function Home() {
  const [businessUrl, setBusinessUrl] = useState('');
  const [businessGoal, setBusinessGoal] = useState('');
  const [saveGoal, setSaveGoal] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [chatMessage, setChatMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [availableProviders, setAvailableProviders] = useState<string[]>([]);
  const [showSmartPreview, setShowSmartPreview] = useState(false);
  const [smartAnalysis, setSmartAnalysis] = useState<SmartAnalysis | null>(null);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);
  const [savedGoals, setSavedGoals] = useState<BusinessGoal[]>([]);
  const [showSavedGoals, setShowSavedGoals] = useState(false);
  const [isLoadingGoals, setIsLoadingGoals] = useState(false);
  
  // Supporting Data Form State
  const [showSupportingDataForm, setShowSupportingDataForm] = useState(false);
  const [currentGoalForData, setCurrentGoalForData] = useState<BusinessGoal | null>(null);
  const [smartQuestions, setSmartQuestions] = useState<SmartQuestion[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [isSavingData, setIsSavingData] = useState(false);
  
  // Report Generation State
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [generatedReport, setGeneratedReport] = useState<any>(null);
  const [showReportViewer, setShowReportViewer] = useState(false);
  
  const [providers, setProviders] = useState<LLMProvider[]>([
    { id: 'claude', name: 'Claude', icon: '🔵', color: 'text-blue-400', enabled: true },
    { id: 'openai', name: 'OpenAI', icon: '🟢', color: 'text-green-400', enabled: true },
    { id: 'gemini', name: 'Gemini', icon: '🟡', color: 'text-yellow-400', enabled: false },
    { id: 'perplexity', name: 'Perplexity', icon: '🔴', color: 'text-red-400', enabled: false }
  ]);

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      id: '1',
      sender: 'bot',
      message: `Hi! I'm Prospera, your smart AI business intelligence agent with advanced goal management!

🎯 **NEW: Supporting Data Collection** - I can now collect detailed information about your goals to enable better opportunity matching!

💾 **Goal Storage** - I save your business objectives and reuse them for daily analysis!

🧠 **Smart Analysis** - I analyze your business context and optimize prompts for each AI provider!

🚀 **Quick Start**: 
1. Enter your company website URL
2. Describe what you want to achieve 
3. I'll guide you through collecting supporting details
4. Get targeted AI analysis and enable opportunity matching!

Let's get started! What does your business do?`,
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  // Form steps configuration
  const getFormSteps = (goalType: string) => {
    const baseSteps = [
      {
        title: "Company Context",
        description: "Tell us about your company",
        fields: ['companySize', 'budgetRange']
      },
      {
        title: "Goal Specifics", 
        description: "Details about your goal",
        fields: getGoalSpecificFields(goalType)
      },
      {
        title: "Timeline & Requirements",
        description: "When and how",
        fields: ['timeline', 'urgency', 'requirements']
      },
      {
        title: "Matching Preferences",
        description: "Opportunity matching",
        fields: ['isSearchable']
      }
    ];
    
    return baseSteps.filter(step => step.fields.length > 0);
  };

  const getGoalSpecificFields = (goalType: string): string[] => {
    const fieldMaps = {
      'distribution': ['targetMarkets', 'productType', 'distributorType'],
      'partnership': ['partnershipType', 'partnerSize', 'partnerLocation'],
      'sales': ['salesTarget', 'customerType', 'salesChannels'],
      'expansion': ['expansionType', 'targetRegions'],
      'general': ['businessPriority', 'challengeArea']
    };
    
    return fieldMaps[goalType as keyof typeof fieldMaps] || fieldMaps['general'];
  };

  // Load available providers from secure backend
  useEffect(() => {
    console.log('🔄 Loading providers on page load...');
    llmApi.getAvailableProviders()
      .then(data => {
        console.log('✅ Providers loaded successfully:', data);
        const available = data.available_providers || [];
        setAvailableProviders(available);
        
        // Update provider states based on availability
        setProviders(prev => prev.map(p => ({
          ...p,
          enabled: available.includes(p.id) && (p.id === 'claude' || p.id === 'openai') // Default to Claude and OpenAI
        })));
      })
      .catch(err => {
        console.error('❌ Provider loading failed:', err);
        console.error('This is why all providers show as unavailable');
      });
  }, []);

  // Test frontend-backend connection
  const testConnection = async () => {
    try {
      console.log('🔧 Testing frontend-backend connection...');
      const response = await fetch('/api/test-simple');
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const result = await response.json();
      console.log('✅ Connection test result:', result);
      
      const testMessage: ChatMessage = {
        id: Date.now().toString(),
        sender: 'bot',
        message: `✅ Connection Test Successful!\n\nResponse: ${result.message}\nTimestamp: ${result.timestamp}`,
        timestamp: new Date().toLocaleTimeString(),
        provider: 'System Test'
      };
      setChatHistory(prev => [...prev, testMessage]);
      
    } catch (error) {
      console.error('❌ Connection test failed:', error);
      const errorMessage: ChatMessage = {
        id: Date.now().toString(),
        sender: 'bot',
        message: `❌ Connection Test Failed!\n\nError: ${error instanceof Error ? error.message : 'Unknown error'}\n\nThis explains why providers aren't loading.`,
        timestamp: new Date().toLocaleTimeString(),
        provider: 'System Test'
      };
      setChatHistory(prev => [...prev, errorMessage]);
    }
  };

  // Load saved goals when URL changes
  useEffect(() => {
    if (businessUrl.trim() && businessUrl.includes('.')) {
      loadSavedGoals(businessUrl);
    } else {
      setSavedGoals([]);
      setShowSavedGoals(false);
    }
  }, [businessUrl]);

  const loadSavedGoals = async (url: string) => {
    setIsLoadingGoals(true);
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/goals?url=${encodeURIComponent(url)}`);
      const result = await response.json();
      
      if (result.success && result.goals.length > 0) {
        setSavedGoals(result.goals);
        setShowSavedGoals(true);
      } else {
        setSavedGoals([]);
        setShowSavedGoals(false);
      }
    } catch (error) {
      console.error('Failed to load saved goals:', error);
    }
    setIsLoadingGoals(false);
  };

  const loadSmartQuestions = async (goalId: string) => {
    setIsLoadingQuestions(true);
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/goals/${goalId}/smart-questions`);
      const result = await response.json();
      
      if (result.success) {
        setSmartQuestions(result.questions);
        setCurrentGoalForData(result.goal);
        setFormData(result.goal.supportingData || {});
        setCurrentStep(0);
        setShowSupportingDataForm(true);
      }
    } catch (error) {
      console.error('Failed to load smart questions:', error);
    }
    setIsLoadingQuestions(false);
  };

  const saveSupportingData = async () => {
    if (!currentGoalForData) return;
    
    setIsSavingData(true);
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/goals/${currentGoalForData.id}/supporting-data`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ supporting_data: formData })
      });
      
      const result = await response.json();
      
      if (result.success) {
        setShowSupportingDataForm(false);
        setCurrentGoalForData(null);
        setFormData({});
        
        // Reload goals to show updated data
        if (businessUrl) {
          loadSavedGoals(businessUrl);
        }
        
        // Show success message
        const successMessage: ChatMessage = {
          id: Date.now().toString(),
          sender: 'bot',
          message: `✅ Supporting data saved successfully! Your goal "${currentGoalForData.goalText}" is now enhanced with detailed information for better opportunity matching.`,
          timestamp: new Date().toLocaleTimeString()
        };
        setChatHistory(prev => [...prev, successMessage]);
      }
    } catch (error) {
      console.error('Failed to save supporting data:', error);
    }
    setIsSavingData(false);
  };

  const toggleProvider = (providerId: string) => {
    setProviders(prev => prev.map(p => 
      p.id === providerId ? { ...p, enabled: !p.enabled } : p
    ));
  };

  const generateSmartPreview = async (message: string, url?: string) => {
    if (!message.trim()) return;
    
    setIsGeneratingPreview(true);
    
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/smart-analysis`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: message,
          company_url: url || undefined
        })
      });
      
      const result = await response.json();
      
      if (result.success) {
        setSmartAnalysis(result);
        setShowSmartPreview(true);
      } else {
        console.error('Smart analysis failed:', result.error);
      }
      
    } catch (error) {
      console.error('Smart preview error:', error);
    }
    
    setIsGeneratingPreview(false);
  };

  const useExistingGoal = async (goal: BusinessGoal) => {
    setBusinessGoal(goal.goalText);
    setShowSavedGoals(false);
    
    // Log goal usage
    try {
      await fetch(`${apiConfig.baseUrl}/api/goals/use`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goalId: goal.id })
      });
      
      // Reload goals to update usage count
      if (businessUrl) {
        loadSavedGoals(businessUrl);
      }
    } catch (error) {
      console.error('Failed to log goal usage:', error);
    }
  };

  const deleteGoal = async (goalId: string) => {
    try {
      const response = await fetch(`${apiConfig.baseUrl}/api/goals/${goalId}`, {
        method: 'DELETE'
      });
      
      if (response.ok) {
        // Remove from local state
        setSavedGoals(prev => prev.filter(g => g.id !== goalId));
      }
    } catch (error) {
      console.error('Failed to delete goal:', error);
    }
  };

  const handleAnalyzeWithGoal = async () => {
    if (!businessUrl.trim() && !businessGoal.trim()) return;
    
    // Generate smart preview first
    const analysisText = businessGoal.trim() 
      ? `${businessGoal} for business: ${businessUrl || 'this business'}`
      : `Analyze this business: ${businessUrl}`;
    
    await generateSmartPreview(analysisText, businessUrl);
    
    setIsAnalyzing(true);
    
    // Add user message
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      message: businessGoal.trim() 
        ? `🎯 Goal: ${businessGoal}${businessUrl ? `\n🌐 Company: ${businessUrl}` : ''}`
        : `🌐 Please analyze: ${businessUrl}`,
      timestamp: new Date().toLocaleTimeString()
    };
    
    setChatHistory(prev => [...prev, userMessage]);
    
    // Get enabled providers
    const enabledProviders = providers.filter(p => p.enabled && availableProviders.includes(p.id));
    
    if (enabledProviders.length === 0) {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'bot', 
        message: '⚠️ No AI providers selected. Please select at least one provider above.',
        timestamp: new Date().toLocaleTimeString()
      };
      setChatHistory(prev => [...prev, errorMessage]);
      setIsAnalyzing(false);
      return;
    }

    // Call each enabled provider through secure backend proxy
    for (const provider of enabledProviders) {
      try {
        // Use secure LLM API - NO direct external API calls
        const result = await llmApi.callProvider(
          provider.id as 'openai' | 'claude' | 'gemini' | 'perplexity',
          analysisText
        );
        
        const botMessage: ChatMessage = {
          id: (Date.now() + Math.random()).toString(),
          sender: 'bot',
          message: result.response || `✅ ${provider.name} response received`,
          timestamp: new Date().toLocaleTimeString(),
          provider: provider.name,
          isAnalysis: true,
          smartContext: {
            business_type: 'Secure API',
            goal: 'Backend Proxy',
            optimization: 'API keys secured on backend'
          }
        };
        
        setChatHistory(prev => [...prev, botMessage]);
        
      } catch (error) {
        // Extract detailed error message
        let errorDetail = 'Network error';
        if (error instanceof Error) {
          errorDetail = error.message;
        } else if (typeof error === 'string') {
          errorDetail = error;
        }
        
        const errorMessage: ChatMessage = {
          id: (Date.now() + Math.random()).toString(),
          sender: 'bot',
          message: `❌ ${provider.name} failed: ${errorDetail}`,
          timestamp: new Date().toLocaleTimeString(),
          provider: provider.name
        };
        setChatHistory(prev => [...prev, errorMessage]);
      }
    }
    
    // Reload saved goals after analysis
    if (businessUrl && businessGoal && saveGoal) {
      setTimeout(() => loadSavedGoals(businessUrl), 1000);
    }
    
    setIsAnalyzing(false);
  };

  const handleSendMessage = async () => {
    if (!chatMessage.trim() || isTyping) return;
    
    // Generate smart preview for regular chat
    if (chatMessage.trim().length > 10) {
      await generateSmartPreview(chatMessage, businessUrl || undefined);
    }
    
    setIsTyping(true);
    
    // Add user message
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      message: chatMessage,
      timestamp: new Date().toLocaleTimeString()
    };
    
    setChatHistory(prev => [...prev, userMessage]);
    setChatMessage('');
    
    // Get enabled providers
    const enabledProviders = providers.filter(p => p.enabled && availableProviders.includes(p.id));
    
    if (enabledProviders.length === 0) {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        message: '⚠️ No AI providers selected. Please select at least one provider above.',
        timestamp: new Date().toLocaleTimeString()
      };
      setChatHistory(prev => [...prev, errorMessage]);
      setIsTyping(false);
      return;
    }

    // Call each enabled provider through secure backend proxy
    for (const provider of enabledProviders) {
      try {
        // Use secure LLM API - NO direct external API calls
        const result = await llmApi.callProvider(
          provider.id as 'openai' | 'claude' | 'gemini' | 'perplexity',
          userMessage.message
        );
        
        const botMessage: ChatMessage = {
          id: (Date.now() + Math.random()).toString(),
          sender: 'bot',
          message: result.response || `✅ ${provider.name} response received`,
          timestamp: new Date().toLocaleTimeString(),
          provider: provider.name,
          smartContext: {
            business_type: 'Secure API',
            goal: 'Backend Proxy',
            optimization: 'API keys secured on backend'
          }
        };
        
        setChatHistory(prev => [...prev, botMessage]);
        
      } catch (error) {
        // Extract detailed error message
        let errorDetail = 'Network error';
        if (error instanceof Error) {
          errorDetail = error.message;
        } else if (typeof error === 'string') {
          errorDetail = error;
        }
        
        const errorMessage: ChatMessage = {
          id: (Date.now() + Math.random()).toString(),
          sender: 'bot',
          message: `❌ ${provider.name} failed: ${errorDetail}`,
          timestamp: new Date().toLocaleTimeString(),
          provider: provider.name
        };
        setChatHistory(prev => [...prev, errorMessage]);
      }
    }
    
    setIsTyping(false);
  };

  const handleFieldChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const renderFormField = (question: SmartQuestion) => {
    const value = formData[question.field] || '';
    
    const baseClasses = "w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500";
    
    switch (question.type) {
      case 'select':
        return (
          <select
            value={value}
            onChange={(e) => handleFieldChange(question.field, e.target.value)}
            className={baseClasses}
          >
            <option value="">Select an option</option>
            {question.options?.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        );
        
      case 'multiselect':
        return (
          <div className="space-y-2">
            {question.options?.map(option => (
              <label key={option} className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={(value as string[])?.includes(option) || false}
                  onChange={(e) => {
                    const currentValues = (value as string[]) || [];
                    const newValues = e.target.checked 
                      ? [...currentValues, option]
                      : currentValues.filter(v => v !== option);
                    handleFieldChange(question.field, newValues);
                  }}
                  className="rounded"
                />
                <span className="text-sm text-gray-300">{option}</span>
              </label>
            ))}
          </div>
        );
        
      case 'textarea':
        return (
          <textarea
            value={value}
            onChange={(e) => handleFieldChange(question.field, e.target.value)}
            placeholder={question.placeholder}
            className={`${baseClasses} h-20 resize-none`}
            maxLength={500}
          />
        );
        
      case 'checkbox':
        return (
          <div className="flex items-start space-x-3">
            <input
              type="checkbox"
              checked={value || false}
              onChange={(e) => handleFieldChange(question.field, e.target.checked)}
              className="mt-1"
            />
            <div>
              <span className="text-sm text-gray-300">{question.label}</span>
              {question.description && (
                <p className="text-xs text-gray-500 mt-1">{question.description}</p>
              )}
            </div>
          </div>
        );
        
      default:
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => handleFieldChange(question.field, e.target.value)}
            placeholder={question.placeholder}
            className={baseClasses}
          />
        );
    }
  };

  const getGoalDisplayName = (goal: string) => {
    const goalNames: Record<string, string> = {
      'sales': '💰 Sales Growth',
      'expansion': '🌍 Market Expansion', 
      'partnerships': '🤝 Partnership Development',
      'efficiency': '⚡ Operational Efficiency',
      'competitive': '🎯 Competitive Analysis',
      'general': '📊 General Business Analysis'
    };
    return goalNames[goal] || '📊 Business Analysis';
  };

  const getBusinessTypeIcon = (type: string) => {
    const icons: Record<string, string> = {
      'manufacturing': '🏭',
      'saas': '💻',
      'retail': '🏪',
      'services': '🛠️',
      'unknown': '🏢'
    };
    return icons[type] || '🏢';
  };

  const getCategoryIcon = (category: string) => {
    const icons: Record<string, string> = {
      'sales': '💰',
      'expansion': '🌍',
      'partnerships': '🤝',
      'efficiency': '⚡',
      'marketing': '📢',
      'product': '🚀',
      'general': '📊'
    };
    return icons[category] || '📊';
  };

  const getGoalTypeIcon = (type: string) => {
    const icons: Record<string, string> = {
      'distribution': '📦',
      'partnership': '🤝',
      'sales': '💰',
      'expansion': '🌍',
      'funding': '💸',
      'hiring': '👥',
      'marketing': '📢',
      'product': '🚀',
      'general': '📊'
    };
    return icons[type] || '📊';
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return `${Math.floor(diffDays / 30)} months ago`;
  };

  const getCurrentStepQuestions = () => {
    if (!currentGoalForData || !smartQuestions.length) return [];
    
    const steps = getFormSteps(currentGoalForData.goalType);
    if (currentStep >= steps.length) return [];
    
    const currentFields = steps[currentStep].fields;
    return smartQuestions.filter(q => currentFields.includes(q.field));
  };

  // Debug Functions
  const checkEnvironment = async () => {
    try {
      const envStatus = await debugApi.checkEnvironment();
      
      // Display results in chat
      const debugMessage: ChatMessage = {
        id: (Date.now() + Math.random()).toString(),
        sender: 'bot',
        message: `🔐 **API Security Status**

**Summary:**
- Configured Providers: ${envStatus.summary?.configuredProviders || 0}/${envStatus.summary?.totalProviders || 0}
- Valid Providers: ${envStatus.summary?.validProviders || 0}
- Environment: ${envStatus.environment?.nodeEnv || 'unknown'}

**Provider Status:**
${envStatus.providers?.map((p: any) => 
  `${p.valid ? '✅' : '❌'} ${p.provider}: ${p.configured ? `${p.keyLength} chars` : 'Not configured'}`
).join('\n') || 'No provider data'}

**Issues:**
${envStatus.issues?.recommendations?.length > 0 ? 
  envStatus.issues.recommendations.map((r: string) => `⚠️ ${r}`).join('\n') :
  '✅ No security issues detected'
}

**Security:** ${envStatus.summary?.hasSecurityIssues ? '🚨 Issues found' : '✅ Secure configuration'}`,
        timestamp: new Date().toLocaleTimeString(),
        provider: 'Security Check'
      };
      
      setChatHistory(prev => [...prev, debugMessage]);
      
    } catch (error) {
      const errorMessage: ChatMessage = {
        id: (Date.now() + Math.random()).toString(),
        sender: 'bot',
        message: `❌ Debug check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: new Date().toLocaleTimeString(),
        provider: 'Debug'
      };
      setChatHistory(prev => [...prev, errorMessage]);
    }
  };

  // Report Generation Functions
  const generateReport = async () => {
    setIsGeneratingReport(true);
    try {
      // Collect analysis data from chat history
      const analysisData = {
        companyUrl: businessUrl,
        businessGoal: businessGoal,
        smartContext: smartAnalysis,
        llmResponses: chatHistory.filter(msg => msg.provider && msg.sender === 'bot'),
        analysisTimestamp: new Date().toISOString()
      };

      const response = await fetch(`${apiConfig.baseUrl}/api/reports/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(analysisData)
      });

      const result = await response.json();
      
      if (result.success) {
        setGeneratedReport(result);
        // Auto-show report after generation
        setTimeout(() => setShowReportViewer(true), 1000);
      } else {
        console.error('Report generation failed:', result.error);
      }
    } catch (error) {
      console.error('Report generation error:', error);
    }
    setIsGeneratingReport(false);
  };

  const exportReportPDF = async (reportId: string) => {
    try {
              const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/reports/${reportId}/pdf`, {
        method: 'GET'
      });
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `prospera-business-report-${reportId.slice(0, 8)}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('PDF export error:', error);
    }
  };

  const shareReport = async (reportId: string) => {
    try {
              const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/reports/${reportId}/share`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublic: true })
      });
      
      const result = await response.json();
      
      if (result.success && result.shareUrl) {
        // Copy to clipboard
        await navigator.clipboard.writeText(result.shareUrl);
        
        // Update generated report with share URL
        setGeneratedReport(prev => ({
          ...prev,
          shareUrl: result.shareUrl
        }));
        
        alert('Share URL copied to clipboard!');
      }
    } catch (error) {
      console.error('Share report error:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex">
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="border-b border-gray-800 p-4">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-blue-500 rounded flex items-center justify-center">
                <span className="text-white font-bold">P</span>
              </div>
              <span className="text-xl font-semibold">Prospera AI v2.5 FIXED</span>
              <span className="text-xs bg-purple-600 px-2 py-1 rounded">SMART</span>
              <span className="text-xs bg-green-600 px-2 py-1 rounded">GOALS</span>
              <span className="text-xs bg-orange-600 px-2 py-1 rounded">DATA</span>
            </div>
            <div className="flex items-center space-x-4">
              <button 
                className="px-3 py-2 bg-gray-700 text-white rounded hover:bg-gray-600 text-sm"
                onClick={() => setShowSmartPreview(!showSmartPreview)}
              >
                🧠 Smart Analysis
              </button>
              <button 
                className="px-3 py-2 bg-gray-700 text-white rounded hover:bg-gray-600 text-sm"
                onClick={() => checkEnvironment()}
              >
                🔐 Debug API
              </button>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-sm">Connected</span>
              </div>
              <button className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
                Dashboard
              </button>
            </div>
          </div>
        </header>

        <div className="flex-1 max-w-6xl mx-auto w-full p-6 flex flex-col">
          {/* Goal-Based Business Analysis */}
          <div className="mb-6">
            <h2 className="text-2xl font-bold mb-4">Enhanced Goal Management</h2>
            <p className="text-gray-400 mb-6">Save business objectives, collect supporting data, and enable intelligent opportunity matching</p>
            
            {/* Company URL Input */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                🌐 Company Website (optional)
              </label>
              <input
                type="url"
                placeholder="https://your-company.com"
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={businessUrl}
                onChange={(e) => setBusinessUrl(e.target.value)}
              />
              {isLoadingGoals && (
                <p className="text-xs text-gray-500 mt-1">🔄 Loading saved goals...</p>
              )}
            </div>

            {/* Saved Goals Display */}
            {showSavedGoals && savedGoals.length > 0 && (
              <div className="mb-4 bg-gradient-to-r from-blue-900 to-purple-900 rounded-lg p-4 border border-blue-500">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-lg font-bold text-white">📚 Your Previous Goals</h3>
                  <button 
                    onClick={() => setShowSavedGoals(false)}
                    className="text-gray-400 hover:text-white text-sm"
                  >
                    ➕ Create New Goal
                  </button>
                </div>
                
                <div className="space-y-2">
                  {savedGoals.slice(0, 3).map((goal) => (
                    <div key={goal.id} className="flex items-center justify-between bg-gray-800 rounded p-3">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <span>{getGoalTypeIcon(goal.goalType)}</span>
                          <span className="text-sm font-medium text-white">"{goal.goalText}"</span>
                          {goal.needsSupportingData && (
                            <span className="text-xs bg-orange-600 px-2 py-1 rounded">Needs Details</span>
                          )}
                          {goal.isSearchable && (
                            <span className="text-xs bg-green-600 px-2 py-1 rounded">Searchable</span>
                          )}
                        </div>
                        <p className="text-xs text-gray-400">
                          Used {goal.usageCount} times • {formatDate(goal.createdAt)} • {goal.goalType}
                        </p>
                      </div>
                      <div className="flex space-x-2 ml-3">
                        {goal.needsSupportingData && (
                          <button
                            onClick={() => loadSmartQuestions(goal.id)}
                            disabled={isLoadingQuestions}
                            className="px-3 py-1 bg-orange-600 text-white text-xs rounded hover:bg-orange-700 disabled:opacity-50"
                          >
                            📋 Add Details
                          </button>
                        )}
                        <button
                          onClick={() => useExistingGoal(goal)}
                          className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                        >
                          🔄 Use Again
                        </button>
                        <button
                          onClick={() => deleteGoal(goal.id)}
                          className="px-2 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                
                {savedGoals.length > 3 && (
                  <p className="text-xs text-gray-400 mt-2">
                    And {savedGoals.length - 3} more saved goals...
                  </p>
                )}
              </div>
            )}

            {/* Supporting Data Collection Form */}
            {showSupportingDataForm && currentGoalForData && (
              <div className="mb-6 bg-gradient-to-r from-orange-900 to-red-900 rounded-lg p-6 border border-orange-500">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-white">📋 Add Supporting Data</h3>
                    <p className="text-gray-300 text-sm">Goal: "{currentGoalForData.goalText}"</p>
                    <p className="text-gray-400 text-xs">Type: {getGoalTypeIcon(currentGoalForData.goalType)} {currentGoalForData.goalType}</p>
                  </div>
                  <button 
                    onClick={() => setShowSupportingDataForm(false)}
                    className="text-gray-400 hover:text-white"
                  >✕</button>
                </div>

                {/* Progress Indicator */}
                {(() => {
                  const steps = getFormSteps(currentGoalForData.goalType);
                  return (
                    <div className="mb-6">
                      <div className="flex items-center justify-between mb-2">
                        {steps.map((step, index) => (
                          <div key={index} className={`flex-1 text-center ${
                            index <= currentStep ? 'text-orange-300' : 'text-gray-500'
                          }`}>
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold mx-auto mb-1 ${
                              index <= currentStep ? 'bg-orange-600 text-white' : 'bg-gray-600'
                            }`}>
                              {index + 1}
                            </div>
                            <div className="text-xs font-medium">{step.title}</div>
                            <div className="text-xs text-gray-400">{step.description}</div>
                          </div>
                        ))}
                      </div>
                      <div className="w-full bg-gray-700 rounded-full h-2">
                        <div 
                          className="bg-orange-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
                        >        </div>
      </div>
      
      {/* Report Viewer Modal */}
      {showReportViewer && generatedReport?.reportData && (
        <ReportViewer
          reportData={generatedReport.reportData}
          onClose={() => setShowReportViewer(false)}
          onExportPDF={exportReportPDF}
          onShare={shareReport}
        />
      )}
    </div>
  );
})()}

                {/* Current Step Questions */}
                <div className="space-y-4">
                  {getCurrentStepQuestions().map((question) => (
                    <div key={question.field}>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        {question.label}
                        {question.required && <span className="text-red-400 ml-1">*</span>}
                      </label>
                      {renderFormField(question)}
                      {question.description && question.type !== 'checkbox' && (
                        <p className="text-xs text-gray-500 mt-1">{question.description}</p>
                      )}
                    </div>
                  ))}
                </div>

                {/* Navigation */}
                <div className="flex justify-between mt-6">
                  <button
                    onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                    disabled={currentStep === 0}
                    className="px-4 py-2 text-gray-400 hover:text-white disabled:opacity-50"
                  >
                    ← Previous
                  </button>

                  {(() => {
                    const steps = getFormSteps(currentGoalForData.goalType);
                    return currentStep === steps.length - 1 ? (
                      <button
                        onClick={saveSupportingData}
                        disabled={isSavingData}
                        className="px-6 py-2 bg-orange-600 text-white rounded hover:bg-orange-700 disabled:opacity-50"
                      >
                        {isSavingData ? '💾 Saving...' : '💾 Save Complete Profile'}
                      </button>
                    ) : (
                      <button
                        onClick={() => setCurrentStep(currentStep + 1)}
                        className="px-4 py-2 bg-orange-600 text-white rounded hover:bg-orange-700"
                      >
                        Next →
                      </button>
                    );
                  })()}
                </div>
              </div>
            )}

            {/* Goal Input Section */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                🎯 What do you want to achieve?
              </label>
              <textarea
                value={businessGoal}
                onChange={(e) => setBusinessGoal(e.target.value)}
                placeholder="Describe your business goal or objective..."
                className="w-full h-24 p-3 bg-gray-800 border border-gray-700 rounded text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                maxLength={500}
              />
              
              <div className="mt-2 flex justify-between items-center">
                <div className="text-xs text-gray-500">
                  {businessGoal.length}/500 characters
                </div>
              </div>

              {/* Example Goals */}
              <div className="mt-3">
                <p className="text-sm text-gray-400 mb-2">Examples:</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Find distributors in Asian markets",
                    "Increase online sales by 50%",
                    "Partner with complementary businesses",
                    "Expand to new geographic regions",
                    "Optimize supply chain efficiency",
                    "Launch new product line"
                  ].map((example, index) => (
                    <button
                      key={index}
                      onClick={() => setBusinessGoal(example)}
                      className="text-xs bg-gray-700 hover:bg-gray-600 rounded px-2 py-1 text-gray-300"
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>

              {/* Save Option and Analyze Button */}
              <div className="mt-4 flex items-center justify-between">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={saveGoal}
                    onChange={(e) => setSaveGoal(e.target.checked)}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-400">
                    💾 Save this goal for future use
                  </span>
                </label>

                <button
                  onClick={handleAnalyzeWithGoal}
                  disabled={isAnalyzing || (!businessUrl.trim() && !businessGoal.trim())}
                  className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isAnalyzing ? '🔄 Analyzing...' : '🚀 Smart Analyze'}
                </button>
              </div>
            </div>
            
            <div className="text-center text-gray-400">
              <span>Or just chat: </span>
              <button 
                className="text-blue-400 hover:text-blue-300"
                onClick={() => setChatMessage("How can I grow my business?")}
              >
                How can I grow my business?
              </button>
            </div>
          </div>

          {/* Smart Analysis Preview */}
          {showSmartPreview && smartAnalysis && (
            <div className="mb-6 bg-gradient-to-r from-purple-900 to-blue-900 rounded-lg p-6 border border-purple-500">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-bold text-white">🧠 Smart Analysis Preview</h3>
                <button 
                  onClick={() => setShowSmartPreview(false)}
                  className="text-gray-400 hover:text-white"
                >✕</button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Detected Context */}
                <div className="bg-gray-800 rounded-lg p-4">
                  <h4 className="font-semibold text-blue-400 mb-3">📊 Detected Business Context</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Business Type:</span>
                      <span className="text-white">
                        {getBusinessTypeIcon(smartAnalysis.detected_context.business_type)} {smartAnalysis.detected_context.business_type}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Industry:</span>
                      <span className="text-white">{smartAnalysis.detected_context.industry}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Company Size:</span>
                      <span className="text-white">{smartAnalysis.detected_context.company_size}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Market Scope:</span>
                      <span className="text-white">{smartAnalysis.detected_context.market_scope}</span>
                    </div>
                  </div>
                </div>

                {/* Detected Goal */}
                <div className="bg-gray-800 rounded-lg p-4">
                  <h4 className="font-semibold text-green-400 mb-3">🎯 Analysis Goal</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Primary Goal:</span>
                      <span className="text-white">{getGoalDisplayName(smartAnalysis.detected_goal.primary)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Urgency:</span>
                      <span className="text-white">{smartAnalysis.detected_goal.urgency}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Specificity:</span>
                      <span className="text-white">{smartAnalysis.detected_goal.specificity}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Prompt Optimization Preview */}
              <div className="mt-6">
                <h4 className="font-semibold text-yellow-400 mb-3">⚡ AI Prompt Optimization</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.entries(smartAnalysis.optimized_prompts).map(([provider, data]) => (
                    <div key={provider} className="bg-gray-800 rounded-lg p-3">
                      <div className="flex items-center mb-2">
                        <span className="text-sm font-semibold capitalize text-white">{provider}</span>
                        <span className="ml-2 text-xs text-gray-400">
                          {data.focus_areas.join(', ')}
                        </span>
                      </div>
                      <p className="text-xs text-gray-300">{data.reasoning}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* LLM Provider Selection */}
          <div className="mb-4">
            <div className="flex items-center space-x-4 mb-2">
              <span className="text-sm text-gray-400">AI Providers:</span>
              {providers.map(provider => (
                <label key={provider.id} className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={provider.enabled}
                    onChange={() => toggleProvider(provider.id)}
                    disabled={!availableProviders.includes(provider.id)}
                    className="rounded"
                  />
                  <span className={`text-sm ${provider.enabled ? provider.color : 'text-gray-500'}`}>
                    {provider.icon} {provider.name}
                  </span>
                  {!availableProviders.includes(provider.id) && (
                    <span className="text-xs text-gray-600">(unavailable)</span>
                  )}
                </label>
              ))}
              <button
                onClick={() => generateSmartPreview(businessGoal || chatMessage || "general business analysis")}
                disabled={isGeneratingPreview}
                className="text-xs bg-purple-600 px-2 py-1 rounded hover:bg-purple-700 disabled:opacity-50"
              >
                {isGeneratingPreview ? '🔄' : '🧠 Preview'}
              </button>
              <button
                onClick={testConnection}
                className="text-xs bg-red-600 px-2 py-1 rounded hover:bg-red-700"
              >
                🔧 Test Connection
              </button>
            </div>
            <p className="text-xs text-gray-500">
              Select AI providers to use. Each gets optimized prompts based on your business context and goals.
            </p>
          </div>

          {/* Chat Interface */}
          <div className="flex-1 bg-gray-800 rounded-lg flex flex-col">
            {/* Chat Messages */}
            <div className="flex-1 p-6 overflow-y-auto max-h-96">
              {chatHistory.map((msg) => (
                <div key={msg.id} className="flex items-start space-x-4 mb-4">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center bg-blue-500">
                    <span className="text-white font-bold">
                      {msg.sender === 'bot' ? '🤖' : '👤'}
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      {msg.provider && (
                        <span className="text-xs bg-gray-700 px-2 py-1 rounded">
                          {msg.provider}
                        </span>
                      )}
                      {msg.smartContext && (
                        <span className="text-xs bg-purple-600 px-2 py-1 rounded">
                          Smart: {msg.smartContext.business_type} • {msg.smartContext.goal}
                        </span>
                      )}
                    </div>
                    <p className="text-white mb-2 whitespace-pre-line">{msg.message}</p>
                    {msg.smartContext?.optimization && (
                      <div className="text-xs text-purple-300 bg-gray-700 p-2 rounded mt-2">
                        🧠 {msg.smartContext.optimization}
                      </div>
                    )}
                    <div className="text-xs text-gray-500">{msg.timestamp}</div>
                  </div>
                </div>
              ))}
              
              {/* Report Generation Section - Show after analysis completion */}
              {chatHistory.length > 1 && chatHistory.some(msg => msg.provider) && !isTyping && (
                <div className="mt-6 bg-gradient-to-r from-green-800 to-blue-800 rounded-lg p-6 border border-green-500">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center bg-green-600">
                      <span className="text-white font-bold">📄</span>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white">
                        Generate Business Intelligence Report
                      </h3>
                      <p className="text-green-200 text-sm">
                        Create a professional summary of your analysis to save, share, and reference
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-4">
                    <button
                      onClick={() => generateReport()}
                      disabled={isGeneratingReport}
                      className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                    >
                      {isGeneratingReport ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          <span>Generating...</span>
                        </>
                      ) : (
                        <>
                          <span>📊</span>
                          <span>Generate Report</span>
                        </>
                      )}
                    </button>
                    
                    {generatedReport && (
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => setShowReportViewer(true)}
                          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                        >
                          👁️ View Report
                        </button>
                        <button
                          onClick={() => exportReportPDF(generatedReport.id)}
                          className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
                        >
                          📱 Export PDF
                        </button>
                        <button
                          onClick={() => shareReport(generatedReport.id)}
                          className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
                        >
                          🔗 Share
                        </button>
                      </div>
                    )}
                  </div>
                  
                  {generatedReport && (
                    <div className="mt-4 p-3 bg-gray-800 rounded border">
                      <p className="text-green-300 text-sm">
                        ✅ Report generated successfully • {generatedReport.reportType} • {new Date(generatedReport.createdAt).toLocaleString()}
                      </p>
                      {generatedReport.shareUrl && (
                        <p className="text-blue-300 text-xs mt-1">
                          Share URL: {generatedReport.shareUrl}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
              
              {isTyping && (
                <div className="flex items-start space-x-4 mb-4">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center bg-blue-500">
                    <span className="text-white font-bold">🤖</span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      <span className="text-gray-400 italic">Smart AI is analyzing...</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Chat Input */}
            <div className="border-t border-gray-700 p-4">
              <div className="flex space-x-4">
                <input
                  type="text"
                  placeholder="Ask any business question for smart AI analysis..."
                  className="flex-1 px-4 py-3 bg-gray-700 border border-gray-600 rounded text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  disabled={isTyping}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={isTyping || !chatMessage.trim()}
                  className="px-6 py-3 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Send
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 