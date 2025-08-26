'use client';

import React from 'react';

interface ReportData {
  id: string;
  companyUrl: string;
  reportType: string;
  executiveSummary: string;
  companyProfile: {
    name: string;
    industry: string;
    businessType: string;
    size: string;
    marketScope: string;
  };
  businessObjectives: {
    primaryGoal: string;
    goalCategory: string;
    urgency: string;
    specificity: string;
  };
  aiAnalysisSummary: {
    providersUsed: string[];
    keyInsights: string[];
    confidenceLevel: string;
  };
  recommendations: {
    topPriorities: string[];
    actionPlan: {
      immediate: string[];
      shortTerm: string[];
      longTerm: string[];
    };
    successMetrics: string[];
  };
  marketOpportunities: {
    segments: string[];
    strategies: string[];
    timeline: string;
  };
  createdAt: string;
  shareToken?: string;
}

interface ReportViewerProps {
  reportData: ReportData;
  onClose: () => void;
  onExportPDF: (reportId: string) => void;
  onShare: (reportId: string) => void;
}

export default function ReportViewer({ 
  reportData, 
  onClose, 
  onExportPDF, 
  onShare 
}: ReportViewerProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency.toLowerCase()) {
      case 'high': return 'text-red-400 bg-red-900';
      case 'medium': return 'text-yellow-400 bg-yellow-900';
      case 'low': return 'text-green-400 bg-green-900';
      default: return 'text-gray-400 bg-gray-800';
    }
  };

  const getConfidenceColor = (confidence: string) => {
    switch (confidence.toLowerCase()) {
      case 'high': return 'text-green-400 bg-green-900';
      case 'medium': return 'text-yellow-400 bg-yellow-900';
      case 'low': return 'text-red-400 bg-red-900';
      default: return 'text-gray-400 bg-gray-800';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-lg w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-800 to-purple-800 p-6 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-white mb-2">
              📊 Business Intelligence Report
            </h1>
            <p className="text-blue-200 text-sm">
              {reportData.companyProfile.name} • Generated {formatDate(reportData.createdAt)}
            </p>
          </div>
          
          <div className="flex items-center space-x-3">
            <button
              onClick={() => onExportPDF(reportData.id)}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center space-x-2"
            >
              <span>📱</span>
              <span>Export PDF</span>
            </button>
            <button
              onClick={() => onShare(reportData.id)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center space-x-2"
            >
              <span>🔗</span>
              <span>Share</span>
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 bg-gray-700 text-white rounded-full hover:bg-gray-600 flex items-center justify-center"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Report Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {/* Executive Summary */}
          <section className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center">
              <span className="mr-2">🎯</span>
              Executive Summary
            </h2>
            <p className="text-gray-300 leading-relaxed">
              {reportData.executiveSummary}
            </p>
          </section>

          {/* Company Profile & Objectives */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Company Profile */}
            <section className="bg-gray-800 rounded-lg p-6">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center">
                <span className="mr-2">🏢</span>
                Company Profile
              </h2>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-400">Company:</span>
                  <span className="text-white font-medium">{reportData.companyProfile.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Industry:</span>
                  <span className="text-white">{reportData.companyProfile.industry}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Business Type:</span>
                  <span className="text-white">{reportData.companyProfile.businessType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Company Size:</span>
                  <span className="text-white">{reportData.companyProfile.size}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Market Scope:</span>
                  <span className="text-white">{reportData.companyProfile.marketScope}</span>
                </div>
                {reportData.companyUrl && (
                  <div className="flex justify-between">
                    <span className="text-gray-400">Website:</span>
                    <a 
                      href={reportData.companyUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:text-blue-300 truncate max-w-48"
                    >
                      {reportData.companyUrl}
                    </a>
                  </div>
                )}
              </div>
            </section>

            {/* Business Objectives */}
            <section className="bg-gray-800 rounded-lg p-6">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center">
                <span className="mr-2">🎯</span>
                Business Objectives
              </h2>
              <div className="space-y-3">
                <div>
                  <span className="text-gray-400 block mb-1">Primary Goal:</span>
                  <span className="text-white font-medium">{reportData.businessObjectives.primaryGoal}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Category:</span>
                  <span className="text-white">{reportData.businessObjectives.goalCategory}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Urgency:</span>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getUrgencyColor(reportData.businessObjectives.urgency)}`}>
                    {reportData.businessObjectives.urgency}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Specificity:</span>
                  <span className="text-white">{reportData.businessObjectives.specificity}</span>
                </div>
              </div>
            </section>
          </div>

          {/* AI Analysis Summary */}
          <section className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center">
              <span className="mr-2">🧠</span>
              AI Analysis Summary
            </h2>
            
            {/* Analysis Metadata */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="bg-gray-700 rounded-lg p-4">
                <h3 className="text-sm font-medium text-gray-400 mb-2">AI Providers Used</h3>
                <div className="flex flex-wrap gap-2">
                  {reportData.aiAnalysisSummary.providersUsed.map((provider, index) => (
                    <span key={index} className="px-2 py-1 bg-blue-600 text-white text-xs rounded">
                      {provider}
                    </span>
                  ))}
                </div>
              </div>
              
              <div className="bg-gray-700 rounded-lg p-4">
                <h3 className="text-sm font-medium text-gray-400 mb-2">Confidence Level</h3>
                <span className={`px-3 py-1 rounded-lg text-sm font-medium ${getConfidenceColor(reportData.aiAnalysisSummary.confidenceLevel)}`}>
                  {reportData.aiAnalysisSummary.confidenceLevel}
                </span>
              </div>
              
              <div className="bg-gray-700 rounded-lg p-4">
                <h3 className="text-sm font-medium text-gray-400 mb-2">Key Insights</h3>
                <span className="text-white text-lg font-bold">
                  {reportData.aiAnalysisSummary.keyInsights.length}
                </span>
                <span className="text-gray-400 text-sm ml-1">insights identified</span>
              </div>
            </div>

            {/* Key Insights */}
            <div>
              <h3 className="text-lg font-medium text-white mb-3">🔍 Key Insights</h3>
              <div className="space-y-3">
                {reportData.aiAnalysisSummary.keyInsights.map((insight, index) => (
                  <div key={index} className="bg-gray-700 rounded-lg p-4">
                    <div className="flex items-start space-x-3">
                      <span className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                        {index + 1}
                      </span>
                      <p className="text-gray-300">{insight}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Recommendations */}
          <section className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center">
              <span className="mr-2">💡</span>
              Strategic Recommendations
            </h2>

            {/* Top Priorities */}
            <div className="mb-6">
              <h3 className="text-lg font-medium text-white mb-3">🎯 Top Priorities</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {reportData.recommendations.topPriorities.map((priority, index) => (
                  <div key={index} className="bg-gradient-to-br from-green-800 to-blue-800 rounded-lg p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="w-6 h-6 bg-white text-green-800 rounded-full flex items-center justify-center text-xs font-bold">
                        {index + 1}
                      </span>
                      <span className="text-green-200 text-xs font-medium">HIGH PRIORITY</span>
                    </div>
                    <p className="text-white text-sm">{priority}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Plan */}
            <div className="mb-6">
              <h3 className="text-lg font-medium text-white mb-3">📋 Action Plan</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Immediate */}
                <div className="bg-gray-700 rounded-lg p-4">
                  <h4 className="font-medium text-red-400 mb-3 flex items-center">
                    <span className="mr-2">⚡</span>
                    Immediate (0-30 days)
                  </h4>
                  <ul className="space-y-2">
                    {reportData.recommendations.actionPlan.immediate.map((action, index) => (
                      <li key={index} className="text-gray-300 text-sm flex items-start">
                        <span className="mr-2 text-red-400">•</span>
                        {action}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Short Term */}
                <div className="bg-gray-700 rounded-lg p-4">
                  <h4 className="font-medium text-yellow-400 mb-3 flex items-center">
                    <span className="mr-2">📅</span>
                    Short Term (1-3 months)
                  </h4>
                  <ul className="space-y-2">
                    {reportData.recommendations.actionPlan.shortTerm.map((action, index) => (
                      <li key={index} className="text-gray-300 text-sm flex items-start">
                        <span className="mr-2 text-yellow-400">•</span>
                        {action}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Long Term */}
                <div className="bg-gray-700 rounded-lg p-4">
                  <h4 className="font-medium text-green-400 mb-3 flex items-center">
                    <span className="mr-2">🚀</span>
                    Long Term (3+ months)
                  </h4>
                  <ul className="space-y-2">
                    {reportData.recommendations.actionPlan.longTerm.map((action, index) => (
                      <li key={index} className="text-gray-300 text-sm flex items-start">
                        <span className="mr-2 text-green-400">•</span>
                        {action}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Success Metrics */}
            <div>
              <h3 className="text-lg font-medium text-white mb-3">📊 Success Metrics</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {reportData.recommendations.successMetrics.map((metric, index) => (
                  <div key={index} className="bg-blue-900 bg-opacity-50 rounded-lg p-4 border border-blue-700">
                    <div className="flex items-center space-x-2">
                      <span className="w-4 h-4 bg-blue-500 rounded-full"></span>
                      <span className="text-blue-200 text-sm">{metric}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Market Opportunities */}
          <section className="bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center">
              <span className="mr-2">🌍</span>
              Market Opportunities
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-medium text-white mb-3">Target Segments</h3>
                <div className="space-y-2">
                  {reportData.marketOpportunities.segments.map((segment, index) => (
                    <div key={index} className="bg-gray-700 rounded p-3">
                      <span className="text-gray-300">{segment}</span>
                    </div>
                  ))}
                </div>
              </div>
              
              <div>
                <h3 className="font-medium text-white mb-3">Recommended Strategies</h3>
                <div className="space-y-2">
                  {reportData.marketOpportunities.strategies.map((strategy, index) => (
                    <div key={index} className="bg-gray-700 rounded p-3">
                      <span className="text-gray-300">{strategy}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="mt-4 p-3 bg-blue-900 bg-opacity-30 rounded border border-blue-700">
              <span className="text-blue-300 text-sm">
                <strong>Timeline:</strong> {reportData.marketOpportunities.timeline}
              </span>
            </div>
          </section>

          {/* Footer */}
          <footer className="text-center text-gray-500 text-sm border-t border-gray-700 pt-6">
            <p>
              Report generated by Prospera AI • {formatDate(reportData.createdAt)} • 
              Report ID: {reportData.id}
            </p>
            <p className="mt-2">
              This report is based on AI analysis and should be used in conjunction with human expertise and market research.
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
} 