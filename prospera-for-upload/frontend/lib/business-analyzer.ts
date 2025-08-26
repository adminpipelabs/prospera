export class BusinessAnalyzer {
  private providers = ['perplexity', 'openai', 'gemini', 'claude'];

  async analyzeWithMultipleLLMs(businessData: any, providers: string[]) {
    const prompts = this.createAnalysisPrompts(businessData);
    const results: any[] = [];

    // Run analysis for each prompt category
    for (const [category, prompt] of Object.entries(prompts)) {
      const categoryResults = await this.runProvidersForPrompt(prompt, providers);
      
      categoryResults.forEach((result, index) => {
        if (result.success) {
          results.push({
            ...result,
            category,
            provider: providers[index % providers.length]
          });
        }
      });
    }

    return {
      responses: results,
      totalAttempts: Object.keys(prompts).length * providers.length,
      successfulResponses: results.length
    };
  }

  private createAnalysisPrompts(businessData: any) {
    const baseContext = `
      Business Name: ${businessData.name}
      Industry: ${businessData.industry}
      Description: ${businessData.description}
      Services: ${businessData.services?.join(', ')}
      Target Market: ${businessData.targetMarket}
      Website Content Summary: ${businessData.content?.slice(0, 1000)}
    `;

    return {
      opportunities: `
        ${baseContext}
        
        Analyze this SME business and identify 5 specific growth opportunities. For each opportunity provide:
        1. Opportunity title (max 10 words)
        2. Description (50-75 words)
        3. Implementation difficulty (Low/Medium/High)
        4. Potential revenue impact (Low/Medium/High)
        5. Time to implementation (1-3 months, 3-6 months, 6-12 months)
        6. Required investment level (Low/Medium/High)
        
        Focus on practical, actionable opportunities this specific business could realistically pursue.
        
        Respond ONLY in valid JSON format:
        {
          "opportunities": [
            {
              "title": "...",
              "description": "...",
              "difficulty": "...",
              "revenueImpact": "...",
              "timeframe": "...",
              "investment": "..."
            }
          ]
        }
      `,

      markets: `
        ${baseContext}
        
        Identify 3 new market segments or customer groups this business could target. For each market:
        1. Market segment name
        2. Why it's a good fit (specific reasons)
        3. Entry strategy (concrete steps)
        4. Potential challenges
        5. Market size estimate (Small/Medium/Large)
        
        Respond ONLY in valid JSON format:
        {
          "markets": [
            {
              "name": "...",
              "fit": "...",
              "strategy": "...",
              "challenges": "...",
              "size": "..."
            }
          ]
        }
      `,

      competitive: `
        ${baseContext}
        
        Analyze this business's competitive position and suggest improvements:
        1. Main competitive advantages (3 maximum)
        2. Areas needing improvement (3 maximum) 
        3. Differentiation opportunities (3 maximum)
        4. Competitive threats to watch
        
        Be specific to this business type and industry.
        
        Respond ONLY in valid JSON format:
        {
          "competitive": {
            "advantages": ["...", "...", "..."],
            "improvements": ["...", "...", "..."],
            "differentiation": ["...", "...", "..."],
            "threats": ["...", "...", "..."]
          }
        }
      `
    };
  }

  private async runProvidersForPrompt(prompt: string, providers: string[]) {
    const results = await Promise.allSettled(
      providers.map(provider => this.callProvider(provider, prompt))
    );

    return results.map((result, index) => {
      if (result.status === 'fulfilled') {
        return {
          success: true,
          response: result.value,
          provider: providers[index]
        };
      } else {
        return {
          success: false,
          error: result.reason,
          provider: providers[index]
        };
      }
    });
  }

  private async callProvider(provider: string, prompt: string) {
    // PRODUCTION-READY: Use relative URL for cloud deployment
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: prompt,
        provider: provider,
        timeout: 30000
      })
    });

    if (!response.ok) {
      throw new Error(`Provider ${provider} failed: ${response.status}`);
    }

    const result = await response.json();
    return result.response;
  }

  synthesizeBusinessCase(responses: any[], businessData: any) {
    const opportunities: any[] = [];
    const markets: any[] = [];
    const competitive: any = {};

    // Extract and parse responses
    responses.forEach(response => {
      try {
        const parsed = JSON.parse(response.response);
        
        if (parsed.opportunities) {
          opportunities.push(...parsed.opportunities);
        }
        if (parsed.markets) {
          markets.push(...parsed.markets);
        }
        if (parsed.competitive) {
          Object.assign(competitive, parsed.competitive);
        }
      } catch (error) {
        console.warn('Failed to parse response:', response.response.slice(0, 100));
      }
    });

    // Deduplicate and rank
    const uniqueOpportunities = this.deduplicateByTitle(opportunities).slice(0, 5);
    const uniqueMarkets = this.deduplicateByTitle(markets).slice(0, 3);

    return {
      businessOverview: {
        name: businessData.name,
        industry: businessData.industry,
        targetMarket: businessData.targetMarket,
        analysisDate: new Date().toISOString()
      },
      opportunities: uniqueOpportunities,
      marketSegments: uniqueMarkets,
      competitive: competitive,
      confidence: this.calculateConfidence(responses.length, uniqueOpportunities.length),
      providersUsed: responses.map(r => r.provider),
      recommendations: this.generateRecommendations(uniqueOpportunities, uniqueMarkets)
    };
  }

  private deduplicateByTitle(items: any[]) {
    const seen = new Set();
    return items.filter(item => {
      const key = item.title?.toLowerCase().replace(/[^\w]/g, '') || item.name?.toLowerCase().replace(/[^\w]/g, '');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  private calculateConfidence(responseCount: number, opportunityCount: number) {
    const responseScore = Math.min(responseCount / 6, 1); // Ideal: 6 responses (3 prompts × 2 providers minimum)
    const contentScore = Math.min(opportunityCount / 5, 1); // Ideal: 5 opportunities
    return Math.round((responseScore + contentScore) / 2 * 100);
  }

  private generateRecommendations(opportunities: any[], markets: any[]) {
    const recommendations = [];

    // Prioritize high-impact, low-difficulty opportunities
    const quickWins = opportunities.filter(opp => 
      opp.difficulty === 'Low' && opp.revenueImpact !== 'Low'
    );

    if (quickWins.length > 0) {
      recommendations.push(`Start with quick wins: ${quickWins[0]?.title}`);
    }

    // Market expansion recommendations
    const largeMarkets = markets.filter(market => market.size === 'Large');
    if (largeMarkets.length > 0) {
      recommendations.push(`Consider expanding to: ${largeMarkets[0]?.name}`);
    }

    // Investment recommendations
    const lowInvestment = opportunities.filter(opp => opp.investment === 'Low');
    if (lowInvestment.length > 1) {
      recommendations.push('Focus on low-investment opportunities for immediate impact');
    }

    return recommendations.slice(0, 5);
  }
} 