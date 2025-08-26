'use client';

import { useState, useEffect } from 'react';
import { usePrivy } from '@privy-io/react-auth';
import axios from 'axios';
import { config } from '../config';

export default function ProfilePage() {
  const { user, authenticated, ready } = usePrivy();
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState({
    email_notifications: true,
    whatsapp_notifications: false,
    slack_notifications: false,
    whatsapp_number: '',
    slack_channel: '',
    alert_frequency: 'weekly',
    notification_types: {
      competitor_alerts: true,
      funding_opportunities: true,
      market_trends: true,
      system_updates: true
    }
  });
  const [watchlist, setWatchlist] = useState({
    competitors: [],
    keywords: [],
    industries: [],
    newCompetitor: '',
    newKeyword: '',
    newIndustry: ''
  });

  useEffect(() => {
    if (authenticated && user?.email?.address) {
      fetchUserSubscription();
    }
  }, [authenticated, user]);

  const fetchUserSubscription = async () => {
    try {
      const response = await fetch(`${config.API_URL}/api/user/subscription/${user.email.address}`);
      const data = await response.json();
      setSubscription(data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching subscription:', error);
      setLoading(false);
    }
  };

  const handleUpgrade = async (tier) => {
    try {
      const response = await fetch(`${config.API_URL}/api/user/upgrade`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_email: user.email.address,
          subscription_tier: tier,
          whatsapp_number: settings.whatsapp_number
        })
      });
      
      if (response.ok) {
        alert(`Successfully upgraded to ${tier}!`);
        fetchUserSubscription();
      }
    } catch (error) {
      console.error('Upgrade error:', error);
    }
  };

  const saveSettings = async () => {
    setLoading(true);
    try {
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/user/settings`, {
        user_email: user.email.address,
        settings: settings
      });
      alert('Settings saved successfully!');
    } catch (err) {
      alert('Failed to save settings');
    }
    setLoading(false);
  };

  const setupWatchlist = async () => {
    setLoading(true);
    try {
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/monitoring/setup`, {
        customer_email: user.email.address,
        competitors: watchlist.competitors,
        keywords: watchlist.keywords,
        alert_frequency: settings.alert_frequency,
        alert_types: Object.keys(settings.notification_types).filter(key => settings.notification_types[key])
      });
      alert('Watchlist configured successfully!');
    } catch (err) {
      alert('Failed to setup watchlist');
    }
    setLoading(false);
  };

  const addToWatchlist = (type: 'competitors' | 'keywords' | 'industries') => {
    const newValue = watchlist[type === 'competitors' ? 'newCompetitor' : 
                              type === 'keywords' ? 'newKeyword' : 'newIndustry']
    if (newValue.trim()) {
      setWatchlist(prev => ({
        ...prev,
        [type]: [...prev[type], newValue.trim()],
        [type === 'competitors' ? 'newCompetitor' : 
         type === 'keywords' ? 'newKeyword' : 'newIndustry']: ''
      }))
    }
  };

  const removeFromWatchlist = (type: 'competitors' | 'keywords' | 'industries', index: number) => {
    setWatchlist(prev => ({
      ...prev,
      [type]: prev[type].filter((_, i) => i !== index)
    }))
  };

  if (!ready) {
    return <div className="min-h-screen bg-gray-900 flex items-center justify-center">
      <div className="text-lg text-white">Loading...</div>
    </div>;
  }

  if (!authenticated) {
    return <div className="min-h-screen bg-gray-900 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold mb-4 text-white">Please Sign In</h1>
        <p className="text-gray-400">You need to be signed in to access your profile.</p>
      </div>
    </div>;
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header - Consistent with Main Site */}
      <div className="border-b border-gray-700/40 px-4 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <button
            onClick={() => window.location.href = '/'}
            className="flex items-center space-x-2 text-white hover:text-blue-400 transition-colors"
          >
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="font-bold text-white">P</span>
            </div>
            <div>
              <h1 className="text-lg font-semibold">Prospera AI</h1>
              <p className="text-xs text-gray-400">User Profile</p>
            </div>
          </button>
          
          <button
            onClick={() => window.location.href = '/'}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Back to Dashboard
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            👤 Your Profile
          </h1>
          <p className="text-gray-400">Manage your subscription and preferences</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Current Subscription */}
          <div className="lg:col-span-2 bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-white mb-4">📊 Current Subscription</h2>
            
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-400">Loading subscription details...</p>
              </div>
            ) : subscription ? (
              <div className="space-y-4">
                <div className="bg-gray-700/30 border border-gray-600/30 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-lg text-white capitalize">
                        {subscription.subscription.subscription_tier} Plan
                      </h3>
                      <p className="text-gray-400">
                        ${subscription.tier_details.monthly_price}/month
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-gray-400">Valid until</div>
                      <div className="font-medium text-white">
                        {new Date(subscription.subscription.current_period_end).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-gray-700/30 border border-gray-600/30 rounded-lg p-4">
                    <h4 className="font-semibold text-white mb-2">✅ Plan Features</h4>
                    <ul className="text-sm text-gray-300 space-y-1">
                      {subscription.tier_details.features?.map((feature, index) => (
                        <li key={index}>• {feature}</li>
                      )) || (
                        <>
                          <li>• AI Chat Conversations</li>
                          <li>• Competitor Analysis</li>
                          <li>• Market Intelligence</li>
                        </>
                      )}
                    </ul>
                  </div>
                  
                  <div className="bg-gray-700/30 border border-gray-600/30 rounded-lg p-4">
                    <h4 className="font-semibold text-white mb-2">📈 Usage This Month</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-400">AI Conversations:</span>
                        <span className="text-white font-medium">
                          {subscription.usage_this_month?.ai_chats || 0}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Reports Generated:</span>
                        <span className="text-white font-medium">
                          {subscription.usage_this_month?.competitor_analyses || 0}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-4">
                  <button
                    onClick={() => window.location.href = '/subscription'}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                  >
                    Manage Subscription
                  </button>
                  <button
                    onClick={() => handleUpgrade('pro')}
                    className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                  >
                    Upgrade Plan
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <span className="text-4xl mb-2 block">🆓</span>
                <h3 className="text-lg font-semibold text-white mb-2">Free Plan</h3>
                <p className="text-gray-400 mb-4">
                  You're currently on the free plan. Upgrade for more features!
                </p>
                <button
                  onClick={() => window.location.href = '/subscription'}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                >
                  View Plans
                </button>
              </div>
            )}
          </div>

          {/* Quick Actions Sidebar */}
          <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-white mb-4">⚡ Quick Actions</h2>
            <div className="space-y-3">
              <button
                onClick={() => window.location.href = '/competitors'}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-lg transition-colors text-left flex items-center space-x-3"
              >
                <span className="text-lg">🔍</span>
                <div>
                  <div className="font-medium">Analyze Competitors</div>
                  <div className="text-xs opacity-80">Get market insights</div>
                </div>
              </button>
              
              <button
                onClick={() => window.location.href = '/monitoring'}
                className="w-full bg-green-600 hover:bg-green-700 text-white p-3 rounded-lg transition-colors text-left flex items-center space-x-3"
              >
                <span className="text-lg">📈</span>
                <div>
                  <div className="font-medium">Market Monitoring</div>
                  <div className="text-xs opacity-80">Track competitors</div>
                </div>
              </button>
              
              <button
                onClick={() => window.location.href = '/'}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white p-3 rounded-lg transition-colors text-left flex items-center space-x-3"
              >
                <span className="text-lg">💬</span>
                <div>
                  <div className="font-medium">AI Chat</div>
                  <div className="text-xs opacity-80">Ask business questions</div>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Notification Settings */}
        <div className="mt-8 bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-lg p-6">
          <h2 className="text-xl font-semibold text-white mb-6">🔔 Notification Settings</h2>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Contact Preferences */}
            <div>
              <h3 className="font-semibold text-white mb-4">Contact Preferences</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-white">Email Notifications</p>
                    <p className="text-sm text-gray-400">Receive alerts via email</p>
                  </div>
                  <button 
                    onClick={() => setSettings(prev => ({ ...prev, email_notifications: !prev.email_notifications }))}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      settings.email_notifications ? 'bg-blue-600' : 'bg-gray-600'
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings.email_notifications ? 'translate-x-6' : 'translate-x-1'
                    }`}></span>
                  </button>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-white">WhatsApp Updates</p>
                    <p className="text-sm text-gray-400">Get instant notifications</p>
                  </div>
                  <button 
                    onClick={() => setSettings(prev => ({ ...prev, whatsapp_notifications: !prev.whatsapp_notifications }))}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      settings.whatsapp_notifications ? 'bg-green-600' : 'bg-gray-600'
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings.whatsapp_notifications ? 'translate-x-6' : 'translate-x-1'
                    }`}></span>
                  </button>
                </div>

                {settings.whatsapp_notifications && (
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      WhatsApp Number
                    </label>
                    <input
                      type="tel"
                      value={settings.whatsapp_number}
                      onChange={(e) => setSettings(prev => ({ ...prev, whatsapp_number: e.target.value }))}
                      placeholder="+1234567890"
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Alert Types */}
            <div>
              <h3 className="font-semibold text-white mb-4">Alert Types</h3>
              <div className="space-y-4">
                {Object.entries(settings.notification_types).map(([key, value]) => (
                  <div key={key} className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-white capitalize">
                        {key.replace('_', ' ')}
                      </p>
                      <p className="text-sm text-gray-400">
                        {key === 'competitor_alerts' && 'New competitor activity'}
                        {key === 'funding_opportunities' && 'Investment and funding news'}
                        {key === 'market_trends' && 'Industry trend analysis'}
                        {key === 'system_updates' && 'Platform updates and features'}
                      </p>
                    </div>
                    <button 
                      onClick={() => setSettings(prev => ({
                        ...prev,
                        notification_types: {
                          ...prev.notification_types,
                          [key]: !value
                        }
                      }))}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        value ? 'bg-blue-600' : 'bg-gray-600'
                      }`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        value ? 'translate-x-6' : 'translate-x-1'
                      }`}></span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-700/50">
            <button
              onClick={saveSettings}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-6 py-3 rounded-lg font-medium transition-colors"
            >
              {loading ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </div>

        {/* Watchlist Management */}
        <div className="mt-8 bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-lg p-6">
          <h2 className="text-xl font-semibold text-white mb-6">👀 Monitoring Watchlist</h2>
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Competitors */}
            <div>
              <h3 className="font-semibold text-white mb-3">🏢 Competitors</h3>
              <div className="space-y-2 mb-3">
                {watchlist.competitors.map((competitor, index) => (
                  <div key={index} className="flex items-center justify-between bg-gray-700/30 px-3 py-2 rounded-lg">
                    <span className="text-gray-300 text-sm">{competitor}</span>
                    <button
                      onClick={() => removeFromWatchlist('competitors', index)}
                      className="text-red-400 hover:text-red-300 text-xs"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={watchlist.newCompetitor}
                  onChange={(e) => setWatchlist(prev => ({ ...prev, newCompetitor: e.target.value }))}
                  placeholder="Add competitor..."
                  className="flex-1 bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={() => addToWatchlist('competitors')}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-sm transition-colors"
                >
                  Add
                </button>
              </div>
            </div>

            {/* Keywords */}
            <div>
              <h3 className="font-semibold text-white mb-3">🔍 Keywords</h3>
              <div className="space-y-2 mb-3">
                {watchlist.keywords.map((keyword, index) => (
                  <div key={index} className="flex items-center justify-between bg-gray-700/30 px-3 py-2 rounded-lg">
                    <span className="text-gray-300 text-sm">{keyword}</span>
                    <button
                      onClick={() => removeFromWatchlist('keywords', index)}
                      className="text-red-400 hover:text-red-300 text-xs"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={watchlist.newKeyword}
                  onChange={(e) => setWatchlist(prev => ({ ...prev, newKeyword: e.target.value }))}
                  placeholder="Add keyword..."
                  className="flex-1 bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={() => addToWatchlist('keywords')}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-sm transition-colors"
                >
                  Add
                </button>
              </div>
            </div>

            {/* Industries */}
            <div>
              <h3 className="font-semibold text-white mb-3">🏭 Industries</h3>
              <div className="space-y-2 mb-3">
                {watchlist.industries.map((industry, index) => (
                  <div key={index} className="flex items-center justify-between bg-gray-700/30 px-3 py-2 rounded-lg">
                    <span className="text-gray-300 text-sm">{industry}</span>
                    <button
                      onClick={() => removeFromWatchlist('industries', index)}
                      className="text-red-400 hover:text-red-300 text-xs"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={watchlist.newIndustry}
                  onChange={(e) => setWatchlist(prev => ({ ...prev, newIndustry: e.target.value }))}
                  placeholder="Add industry..."
                  className="flex-1 bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={() => addToWatchlist('industries')}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-sm transition-colors"
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-700/50">
            <button
              onClick={setupWatchlist}
              disabled={loading}
              className="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white px-6 py-3 rounded-lg font-medium transition-colors"
            >
              {loading ? 'Setting up...' : 'Update Watchlist'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
} 