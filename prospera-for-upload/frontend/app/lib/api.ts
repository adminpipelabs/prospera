// Clean API Configuration for Fullstack Railway Deployment  
// Use relative URLs for same-domain fullstack deployment
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';

export const apiConfig = {
  baseUrl: API_BASE_URL,
  endpoints: {
    // Core API
    status: '/api/status',
    providers: '/api/providers', // Alternative working endpoint for provider info
    llm: '/api/llm', // Secure LLM proxy endpoint
    chat: '/api/chat', // Legacy endpoint for compatibility
    smartAnalysis: '/api/smart-analysis',
    
    // Goals API
    goals: '/api/goals',
    goalUse: '/api/goals/use',
    goalQuestions: (goalId: string) => `/api/goals/${goalId}/smart-questions`,
    goalSupportingData: (goalId: string) => `/api/goals/${goalId}/supporting-data`,
    
    // Reports API
    reportGenerate: '/api/reports/generate',
    reportPdf: (reportId: string) => `/api/reports/${reportId}/pdf`,
    reportShare: (reportId: string) => `/api/reports/${reportId}/share`,
    
    // Debug endpoints
    debugEnv: '/api/debug/env',
    testProvider: '/api/debug/env', // POST endpoint for testing providers
  }
};

// Clean API helper functions
export const api = {
  get: async (endpoint: string) => {
    const response = await fetch(`${apiConfig.baseUrl}${endpoint}`);
    return response.json();
  },
  
  post: async (endpoint: string, data: any) => {
    const response = await fetch(`${apiConfig.baseUrl}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return response.json();
  },
  
  put: async (endpoint: string, data: any) => {
    const response = await fetch(`${apiConfig.baseUrl}${endpoint}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return response.json();
  },
  
  delete: async (endpoint: string) => {
    const response = await fetch(`${apiConfig.baseUrl}${endpoint}`, {
      method: 'DELETE'
    });
    return response.json();
  }
};

// Secure LLM API functions - ONLY call internal backend, never external APIs
export const llmApi = {
  // Call LLM provider through secure backend proxy
  callProvider: async (provider: 'openai' | 'claude' | 'gemini' | 'perplexity', message: string, options?: {
    model?: string;
    maxTokens?: number;
  }) => {
    try {
      const fullUrl = `${apiConfig.baseUrl}${apiConfig.endpoints.llm}`;
      console.log(`🔗 Calling LLM API: ${fullUrl} for provider: ${provider}`);
      
      const response = await fetch(fullUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          provider,
          model: options?.model,
          maxTokens: options?.maxTokens
        })
      });
      
      // Check if HTTP response was successful
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }
      
      const result = await response.json();
      console.log(`📡 Backend response for ${provider}:`, result);
      
      if (!result.success) {
        console.error(`❌ Provider ${provider} failed:`, result.error);
        throw new Error(result.error || `${provider} API call failed`);
      }
      
      console.log(`✅ Provider ${provider} succeeded:`, result.response?.substring(0, 100));
      return result;
    } catch (error) {
      console.error(`LLM API call failed for ${provider}:`, error);
      throw error;
    }
  },

  // Get available providers from secure backend
  getAvailableProviders: async () => {
    try {
      const fullUrl = `${apiConfig.baseUrl}${apiConfig.endpoints.providers}`;
      console.log(`🔗 Loading providers from: ${fullUrl}`);
      
      const response = await fetch(fullUrl, {
        method: 'GET'
      });
      
      // Check if HTTP response was successful
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }
      
      const result = await response.json();
      console.log(`📡 Providers loaded:`, result);
      return result;
    } catch (error) {
      console.error('Failed to get available providers:', error);
      throw error;
    }
  },

  // Test provider connectivity
  testProvider: async (provider: string) => {
    try {
      const response = await fetch(`${apiConfig.baseUrl}${apiConfig.endpoints.testProvider}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider })
      });
      
      return await response.json();
    } catch (error) {
      console.error(`Failed to test ${provider}:`, error);
      throw error;
    }
  }
};

// Debug API functions
export const debugApi = {
  checkEnvironment: async () => {
    try {
      const response = await fetch(`${apiConfig.baseUrl}${apiConfig.endpoints.debugEnv}`);
      return await response.json();
    } catch (error) {
      console.error('Failed to check environment:', error);
      throw error;
    }
  }
};

export default api; 