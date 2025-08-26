'use client';

import { useState } from 'react';

// Dynamic configuration for API endpoints
const getApiConfig = () => ({
  baseUrl: process.env.NEXT_PUBLIC_API_URL || 'https://web-production-98401.up.railway.app',
  getUserEmail: () => {
    // In production, this would get from auth context
    if (typeof window !== 'undefined') {
      const user = localStorage.getItem('prospera_user');
      return user ? JSON.parse(user).email : 'user@company.com';
    }
    return 'user@company.com';
  }
});

// Dynamic pricing based on actual subscription tiers
const getPricingInfo = () => ({
  basic: { price: '$29', features: 'Professional reports & analysis' },
  professional: { price: '$149', features: 'Advanced intelligence & automation' },
  enterprise: { price: '$499', features: 'Full market intelligence suite' }
});

interface CompetitorInfo {
  name: string;
  website?: string;
  description: string;
  similarity_score: number;
  key_differentiators: string[];
  market_position: string;
  funding_info?: string;
  employee_count?: string;
}

interface CompetitorAnalysis {
  direct_competitors: CompetitorInfo[];
  indirect_competitors: CompetitorInfo[];
  market_analysis: string;
  competitive_positioning: string;
  strategic_recommendations: string[];
}

export default function CompetitorAnalysisPage() {
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<CompetitorAnalysis | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedReport, setSavedReport] = useState<{id: string, title: string} | null>(null);
  const [formData, setFormData] = useState({
    company_name: '',
    industry: '',
    business_model: '',
    target_market: '',
    product_category: '',
    location: ''
  });

  const handleAnalyze = async () => {
    if (!formData.company_name || !formData.industry) {
      alert('Please fill in required fields: Company Name and Industry');
      return;
    }

    setLoading(true);
    setAnalysis(null);
    
    try {
      const apiConfig = getApiConfig();
      const response = await fetch(`${apiConfig.baseUrl}/api/competitors/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        const data = await response.json();
        setAnalysis(data);
      } else {
        throw new Error(`Analysis failed: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error analyzing competitors:', error);
      alert('Error analyzing competitors. Please check your internet connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSaveReport = async () => {
    if (!analysis) return;
    
    setSaving(true);
    try {
      const apiConfig = getApiConfig();
      const response = await fetch(`${apiConfig.baseUrl}/api/reports/save`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_email: apiConfig.getUserEmail(),
          report_data: analysis,
          report_type: 'competitor_analysis',
          company_name: formData.company_name
        }),
      });

      if (response.ok) {
        const reportData = await response.json();
        setSavedReport(reportData);
      } else {
        alert('Report saving requires a subscription. Upgrade in your profile to save reports.');
      }
    } catch (error) {
      console.error('Error saving report:', error);
      alert('Error saving report. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadReport = () => {
    if (!savedReport) return;
    const apiConfig = getApiConfig();
    window.open(`${apiConfig.baseUrl}/api/reports/download/${savedReport.id}`, '_blank');
  };

  const handlePrintReport = async (reportId: string) => {
    try {
      const apiConfig = getApiConfig();
      const response = await fetch(`${apiConfig.baseUrl}/api/reports/print`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_email: apiConfig.getUserEmail(),
          report_id: reportId
        }),
      });

      if (response.ok) {
        const data = await response.json();
        // Open print-ready HTML in new window
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(data.print_html);
          printWindow.document.close();
          printWindow.focus();
          setTimeout(() => printWindow.print(), 500);
        }
      } else {
        alert('Print feature requires a subscription. Upgrade in your profile.');
      }
    } catch (error) {
      console.error('Error preparing print:', error);
      alert('Error preparing report for printing');
    }
  };

  const handleEmailReport = async (reportId: string) => {
    try {
      const apiConfig = getApiConfig();
      const response = await fetch(`${apiConfig.baseUrl}/api/reports/email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_email: apiConfig.getUserEmail(),
          report_id: reportId
        }),
      });

      if (response.ok) {
        const data = await response.json();
        alert(`Report emailed successfully!\n\nSubject: ${data.email_subject}`);
      } else {
        alert('Email reports require a subscription. Upgrade in your profile.');
      }
    } catch (error) {
      console.error('Error emailing report:', error);
      alert('Error preparing email report');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-4">
            🎯 AI Competitor Discovery
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Get real competitor names and strategic insights powered by AI intelligence
          </p>
        </div>

        {/* Input Form */}
        <div className="max-w-2xl mx-auto mb-8 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="mb-4">
            <h2 className="text-xl font-semibold mb-2 flex items-center gap-2">
              🔍 Company Profile
            </h2>
            <p className="text-gray-600 text-sm">
              Enter your company details for competitor analysis
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Company Name *</label>
              <input
                type="text"
                value={formData.company_name}
                onChange={(e) => handleInputChange('company_name', e.target.value)}
                placeholder="Enter your company name"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Industry *</label>
              <input
                type="text"
                value={formData.industry}
                onChange={(e) => handleInputChange('industry', e.target.value)}
                placeholder="e.g., FinTech, SaaS, Healthcare"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Business Model</label>
              <input
                type="text"
                value={formData.business_model}
                onChange={(e) => handleInputChange('business_model', e.target.value)}
                placeholder="e.g., B2B SaaS, Marketplace, E-commerce"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Target Market</label>
              <input
                type="text"
                value={formData.target_market}
                onChange={(e) => handleInputChange('target_market', e.target.value)}
                placeholder="e.g., SMBs, Enterprise, Consumer"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Product Category</label>
              <input
                type="text"
                value={formData.product_category}
                onChange={(e) => handleInputChange('product_category', e.target.value)}
                placeholder="e.g., CRM Software, Payment Processing"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => handleInputChange('location', e.target.value)}
                placeholder="e.g., United States, Europe, Global"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          
          <button 
            onClick={handleAnalyze} 
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-6 rounded-md hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? '🔄 Analyzing Competitors...' : '🎯 Discover Competitors'}
          </button>
        </div>

        {/* Results */}
        {analysis && (
          <div className="space-y-6">
            {/* Report Actions */}
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-green-900 mb-2">📄 Professional Reports</h3>
                  <p className="text-green-700 text-sm">
                    Save, print, and email your competitive intelligence analysis
                  </p>
                </div>
                <div className="flex gap-2 flex-wrap">
                  {!savedReport ? (
                    <button 
                      onClick={handleSaveReport}
                      disabled={saving}
                      className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 disabled:opacity-50"
                    >
                      {saving ? '⏳ Saving...' : '💾 Save Report'}
                    </button>
                  ) : (
                    <>
                      <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm flex items-center">
                        ✅ Report Saved
                      </span>
                      <button 
                        onClick={handleDownloadReport}
                        className="border border-green-600 text-green-600 px-3 py-1 rounded-md hover:bg-green-50 text-sm"
                      >
                        📥 Download
                      </button>
                      <button 
                        onClick={() => handlePrintReport(savedReport.id)}
                        className="border border-blue-600 text-blue-600 px-3 py-1 rounded-md hover:bg-blue-50 text-sm"
                      >
                        🖨️ Print
                      </button>
                      <button 
                        onClick={() => handleEmailReport(savedReport.id)}
                        className="border border-purple-600 text-purple-600 px-3 py-1 rounded-md hover:bg-purple-50 text-sm"
                      >
                        📧 Email
                      </button>
                    </>
                  )}
                </div>
              </div>
              
              {savedReport && (
                <div className="mt-4 p-3 bg-green-100 rounded-lg">
                  <p className="text-sm text-green-800">
                    <strong>Report ID:</strong> {savedReport.id} • 
                    <strong> Title:</strong> {savedReport.title}
                  </p>
                  <div className="mt-2 text-xs text-green-600">
                    💡 <strong>Professional Plans:</strong> Save unlimited reports, print & email capabilities, advanced analytics. 
                    <a href="/subscription" className="underline hover:text-green-800">View plans</a>
                  </div>
                </div>
              )}
            </div>

            {/* Direct Competitors */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                🎯 Direct Competitors
              </h2>
              <p className="text-gray-600 mb-4">Companies offering similar products or services</p>
              
              <div className="space-y-4">
                {analysis.direct_competitors.map((competitor, index) => (
                  <div key={index} className="border rounded-lg p-4 bg-gradient-to-r from-red-50 to-pink-50">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold text-lg">{competitor.name}</h3>
                      <span className="bg-red-500 text-white px-2 py-1 rounded text-sm">
                        {competitor.similarity_score}% Match
                      </span>
                    </div>
                    <p className="text-gray-600 mb-3">{competitor.description}</p>
                    <div className="flex flex-wrap gap-2 mb-2">
                      <span className="border border-gray-200 px-2 py-1 rounded text-sm">
                        {competitor.market_position}
                      </span>
                      {competitor.employee_count && (
                        <span className="border border-gray-200 px-2 py-1 rounded text-sm">
                          👥 {competitor.employee_count}
                        </span>
                      )}
                      {competitor.funding_info && (
                        <span className="border border-gray-200 px-2 py-1 rounded text-sm">
                          💰 {competitor.funding_info}
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-gray-500">
                      <strong>Key Differentiators:</strong> {competitor.key_differentiators.join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Market Analysis */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-semibold mb-4">📊 Market Analysis</h2>
              <div className="prose max-w-none">
                <p className="text-gray-700 whitespace-pre-line">{analysis.market_analysis}</p>
              </div>
            </div>

            {/* Strategic Recommendations */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-semibold mb-4">💡 Strategic Recommendations</h2>
              <div className="space-y-3">
                {analysis.strategic_recommendations.map((recommendation, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200">
                    <div className="w-6 h-6 rounded-full bg-green-600 text-white flex items-center justify-center text-sm font-bold mt-0.5">
                      {index + 1}
                    </div>
                    <p className="text-gray-700">{recommendation}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Professional Intelligence Notice */}
        <div className="max-w-2xl mx-auto mt-8">
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-6">
            <div className="text-center">
              <h3 className="font-semibold text-blue-900 mb-2">🎯 AI-Powered Competitive Intelligence</h3>
              <p className="text-blue-700 text-sm">
                Our advanced AI analyzes thousands of data points to identify actual competitors, 
                assess their market positioning, and deliver strategic insights tailored to your business.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 