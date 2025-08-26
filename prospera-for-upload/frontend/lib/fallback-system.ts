export class FallbackSystem {
  async execute(businessData: any, originalProviders: string[]) {
    console.log('🔄 Executing fallback system...');
    
    try {
      // Level 1: Try with simplified prompts
      const simplifiedResult = await this.trySimplifiedAnalysis(businessData, originalProviders);
      if (simplifiedResult.success) {
        return {
          ...simplifiedResult,
          method: 'simplified',
          confidence: 'medium'
        };
      }

      // Level 2: Template-based analysis
      const templateResult = await this.generateTemplateAnalysis(businessData);
      return {
        case: templateResult,
        method: 'template',
        confidence: 'low',
        note: 'AI analysis unavailable. Results based on industry templates.',
        success: true
      };

    } catch (error) {
      // Level 3: Manual framework
      return {
        case: this.generateManualFramework(businessData),
        method: 'manual',
        confidence: 'framework',
        note: 'Complete the analysis manually using the framework provided.',
        userAction: 'manual_completion_required',
        success: true
      };
    }
  }

  private async trySimplifiedAnalysis(businessData: any, providers: string[]) {
    const simplePrompt = `
      Business: ${businessData.name}
      Industry: ${businessData.industry}
      What they do: ${businessData.description}
      
      List 3 simple growth opportunities for this business. 
      Format each as: "Title: Description (1-2 sentences)"
      
      Example:
      Online Expansion: Launch e-commerce to reach more customers online.
      New Service: Add consultation services to existing offerings.
      Partnership: Partner with complementary businesses for referrals.
    `;

    for (const provider of providers) {
      try {
        // PRODUCTION-READY: Use relative URL for cloud deployment
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: simplePrompt,
            provider: provider,
            timeout: 15000
          })
        });

        if (response.ok) {
          const result = await response.json();
          const opportunities = this.parseSimpleResponse(result.response);
          
          if (opportunities.length > 0) {
            return {
              success: true,
              case: {
                businessOverview: {
                  name: businessData.name,
                  industry: businessData.industry,
                  analysisDate: new Date().toISOString()
                },
                opportunities: opportunities,
                marketSegments: [],
                competitive: {},
                confidence: 60,
                providersUsed: [provider],
                recommendations: ['Focus on the first opportunity for immediate impact']
              }
            };
          }
        }
      } catch (error) {
        console.log(`Simplified analysis failed for ${provider}:`, error);
        continue;
      }
    }

    return { success: false };
  }

  private parseSimpleResponse(response: string): any[] {
    const lines = response.split('\n').filter(line => line.trim().length > 10);
    const opportunities = [];

    for (const line of lines.slice(0, 5)) {
      const colonIndex = line.indexOf(':');
      if (colonIndex > 0) {
        const title = line.substring(0, colonIndex).trim().replace(/^\d+\.\s*/, '');
        const description = line.substring(colonIndex + 1).trim();
        
        if (title && description) {
          opportunities.push({
            title: title,
            description: description,
            difficulty: 'Medium',
            revenueImpact: 'Medium',
            timeframe: '3-6 months',
            investment: 'Medium'
          });
        }
      }
    }

    return opportunities;
  }

  private async generateTemplateAnalysis(businessData: any) {
    const industry = businessData.industry?.toLowerCase() || 'general';
    
    const templates = {
      manufacturing: {
        opportunities: [
          {
            title: 'E-commerce Integration',
            description: 'Launch online sales platform to reach direct consumers and expand market reach beyond traditional B2B channels.',
            difficulty: 'Medium',
            revenueImpact: 'High',
            timeframe: '3-6 months',
            investment: 'Medium'
          },
          {
            title: 'Private Label Development',
            description: 'Create branded products for retailers, leveraging existing manufacturing capabilities for higher-margin sales.',
            difficulty: 'Medium',
            revenueImpact: 'High',
            timeframe: '6-12 months',
            investment: 'Medium'
          },
          {
            title: 'Lean Process Implementation',
            description: 'Optimize manufacturing processes to reduce waste, improve efficiency, and lower production costs.',
            difficulty: 'Low',
            revenueImpact: 'Medium',
            timeframe: '1-3 months',
            investment: 'Low'
          }
        ],
        markets: [
          { name: 'Direct-to-Consumer', fit: 'Good fit for brand building', strategy: 'Launch e-commerce platform', size: 'Large' },
          { name: 'International Export', fit: 'Leverage manufacturing scale', strategy: 'Partner with distributors', size: 'Large' }
        ]
      },
      
      retail: {
        opportunities: [
          {
            title: 'Omnichannel Experience',
            description: 'Integrate online and offline shopping experiences with buy-online-pickup-instore and unified inventory.',
            difficulty: 'High',
            revenueImpact: 'High',
            timeframe: '6-12 months',
            investment: 'High'
          },
          {
            title: 'Loyalty Program Launch',
            description: 'Implement customer loyalty program to increase repeat purchases and customer lifetime value.',
            difficulty: 'Low',
            revenueImpact: 'Medium',
            timeframe: '1-3 months',
            investment: 'Low'
          },
          {
            title: 'Subscription Box Service',
            description: 'Create recurring revenue through curated product subscriptions based on customer preferences.',
            difficulty: 'Medium',
            revenueImpact: 'High',
            timeframe: '3-6 months',
            investment: 'Medium'
          }
        ],
        markets: [
          { name: 'Online Marketplace', fit: 'Expand reach without physical stores', strategy: 'List on Amazon/eBay', size: 'Large' },
          { name: 'Corporate Clients', fit: 'B2B sales for bulk orders', strategy: 'Develop corporate program', size: 'Medium' }
        ]
      },

      service: {
        opportunities: [
          {
            title: 'Service Productization',
            description: 'Package consulting expertise into standardized products, courses, or software tools for scalable revenue.',
            difficulty: 'Medium',
            revenueImpact: 'High',
            timeframe: '3-6 months',
            investment: 'Medium'
          },
          {
            title: 'Recurring Revenue Model',
            description: 'Transition from project-based to subscription or retainer model for predictable monthly income.',
            difficulty: 'Low',
            revenueImpact: 'High',
            timeframe: '1-3 months',
            investment: 'Low'
          },
          {
            title: 'Digital Service Delivery',
            description: 'Move services online through video consultations, digital tools, and automated workflows.',
            difficulty: 'Medium',
            revenueImpact: 'Medium',
            timeframe: '3-6 months',
            investment: 'Medium'
          }
        ],
        markets: [
          { name: 'Enterprise Clients', fit: 'Higher budgets for professional services', strategy: 'Develop enterprise packages', size: 'Large' },
          { name: 'International Services', fit: 'Digital delivery enables global reach', strategy: 'Online marketing focus', size: 'Large' }
        ]
      }
    };

    const template = templates[industry as keyof typeof templates] || templates.service;

    return {
      businessOverview: {
        name: businessData.name,
        industry: businessData.industry,
        analysisDate: new Date().toISOString(),
        analysisType: 'template-based'
      },
      opportunities: template.opportunities,
      marketSegments: template.markets,
      competitive: {
        advantages: ['Industry experience', 'Established operations', 'Customer relationships'],
        improvements: ['Digital presence', 'Process optimization', 'Market expansion'],
        differentiation: ['Specialized expertise', 'Customer service focus', 'Innovation adoption']
      },
      confidence: 40,
      providersUsed: ['template-system'],
      recommendations: [
        'Start with the lowest difficulty opportunity first',
        'Focus on opportunities that leverage existing strengths',
        'Consider market expansion after optimizing current operations'
      ]
    };
  }

  private generateManualFramework(businessData: any) {
    return {
      businessOverview: {
        name: businessData.name,
        industry: businessData.industry,
        analysisDate: new Date().toISOString(),
        analysisType: 'manual-framework'
      },
      manualFramework: {
        title: 'Complete Your Business Growth Analysis',
        description: 'Use this framework to identify opportunities manually',
        sections: [
          {
            name: 'Market Expansion Analysis',
            questions: [
              'What geographic markets haven\'t you explored?',
              'Which customer segments are underserved in your industry?',
              'What adjacent markets could benefit from your expertise?'
            ],
            template: 'Market: _____ | Size: _____ | Entry Strategy: _____ | Timeline: _____'
          },
          {
            name: 'Product/Service Innovation',
            questions: [
              'What do customers frequently ask for that you don\'t offer?',
              'How could you add recurring revenue to your business model?',
              'What digital enhancements could improve your offerings?'
            ],
            template: 'Innovation: _____ | Customer Benefit: _____ | Investment Needed: _____ | Revenue Potential: _____'
          },
          {
            name: 'Operational Efficiency',
            questions: [
              'Which business processes could be automated or streamlined?',
              'How could you reduce costs while maintaining quality?',
              'What partnerships could accelerate your growth?'
            ],
            template: 'Improvement: _____ | Cost Saving: _____ | Implementation Time: _____ | Priority: _____'
          },
          {
            name: 'Competitive Positioning',
            questions: [
              'What unique advantages do you have over competitors?',
              'Where are competitors vulnerable in your market?',
              'How could you differentiate your brand further?'
            ],
            template: 'Advantage: _____ | Competitor Weakness: _____ | Differentiation Strategy: _____'
          }
        ],
        nextSteps: [
          'Complete each section above with specific answers',
          'Research industry trends and competitor strategies',
          'Survey your existing customers for expansion ideas',
          'Prioritize opportunities by impact vs. effort required',
          'Create implementation timeline for top 3 opportunities'
        ]
      },
      opportunities: [],
      marketSegments: [],
      competitive: {},
      confidence: 0,
      providersUsed: ['manual-framework'],
      recommendations: [
        'Complete the manual framework above for personalized insights',
        'Focus on opportunities that build on your existing strengths',
        'Consider seeking business consulting for complex analysis'
      ],
      userAction: 'complete_manual_analysis'
    };
  }
} 