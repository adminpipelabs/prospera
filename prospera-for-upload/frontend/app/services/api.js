import { getApiUrl, config } from '../config';

class ApiService {
  constructor() {
    this.baseUrl = config.API_URL;
  }

  // Generic request method
  async request(endpoint, options = {}) {
    const url = getApiUrl(endpoint);
    
    const defaultOptions = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    };

    const finalOptions = { ...defaultOptions, ...options };

    try {
      const response = await fetch(url, finalOptions);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Health check
  async healthCheck() {
    return this.request(config.ENDPOINTS.HEALTH);
  }

  // Ping endpoint
  async ping() {
    return this.request(config.ENDPOINTS.PING);
  }

  // Chat with AI with enhanced context and engagement
  async chat(message, conversationId = null, userContext = null, preferredModel = 'auto') {
    return this.request(config.ENDPOINTS.CHAT, {
      method: 'POST',
      body: JSON.stringify({
        message,
        conversation_id: conversationId,
        company_context: userContext?.company_context || null,
        model: preferredModel
      })
    });
  }

  // Find opportunities
  async findOpportunities(profile, query) {
    return this.request(config.ENDPOINTS.OPPORTUNITIES, {
      method: 'POST',
      body: JSON.stringify({
        profile,
        query
      })
    });
  }

  // Get industries
  async getIndustries() {
    return this.request(config.ENDPOINTS.INDUSTRIES);
  }

  // Analyze company URL
  async analyzeCompanyUrl(url) {
    // Extract company name and domain from URL for the new backend format
    let domain = url.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
    let companyName = domain.split('.')[0];
    
    // New backend expects CompanyVerificationRequest format
    return this.request('/api/company/verify', {
      method: 'POST',
      body: JSON.stringify({
        company_name: companyName,
        website_url: url,
        domain: domain
      })
    });
  }
}

// Export singleton instance
export const apiService = new ApiService();
export default apiService; 