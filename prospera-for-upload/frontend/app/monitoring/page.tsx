'use client';

import { useState, useEffect } from 'react';
import { usePrivy } from '@privy-io/react-auth';
import { config } from '../config';

interface MonitoringAlert {
  id: string;
  customer_email: string;
  alert_type: string;
  title: string;
  description: string;
  impact_level: string;
  detected_at: string;
  read: boolean;
  action_items: string[];
}

interface MonitoringSummary {
  monitoring_active: boolean;
  competitors_tracked: number;
  keywords_tracked: number;
  total_alerts: number;
  unread_alerts: number;
  high_impact_alerts: number;
  recent_alerts: number;
  last_scan: string;
  alert_frequency: string;
  recent_competitor_activity: any[];
}

export default function MonitoringPage() {
  const { user, authenticated, ready } = usePrivy();
  const [summary, setSummary] = useState<MonitoringSummary | null>(null);
  const [alerts, setAlerts] = useState<MonitoringAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSetup, setShowSetup] = useState(false);
  const [setupData, setSetupData] = useState({
    competitors: '',
    keywords: '',
    alert_frequency: 'weekly'
  });

  useEffect(() => {
    if (authenticated && user?.email?.address) {
      fetchMonitoringData();
    }
  }, [authenticated, user]);

  const fetchMonitoringData = async () => {
    try {
      const summaryResponse = await fetch(`${config.API_URL}/api/monitoring/summary/${user.email.address}`);
      const summaryData = await summaryResponse.json();
      setSummary(summaryData);

      if (summaryData.monitoring_active) {
        const alertsResponse = await fetch(`${config.API_URL}/api/monitoring/alerts/${user.email.address}`);
        const alertsData = await alertsResponse.json();
        setAlerts(alertsData.alerts || []);
      }

      setLoading(false);
    } catch (error) {
      console.error('Error fetching monitoring data:', error);
      setLoading(false);
    }
  };

  const handleSetupMonitoring = async () => {
    try {
      const competitors = setupData.competitors.split(',').map(c => c.trim()).filter(c => c);
      const keywords = setupData.keywords.split(',').map(k => k.trim()).filter(k => k);

      const response = await fetch(`${config.API_URL}/api/monitoring/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_email: user.email.address,
          competitors,
          keywords,
          alert_frequency: setupData.alert_frequency
        })
      });

      if (response.ok) {
        alert('Monitoring set up successfully!');
        setShowSetup(false);
        fetchMonitoringData();
      } else {
        const error = await response.json();
        alert(error.detail || 'Setup failed. You may need to upgrade to Basic subscription.');
      }
    } catch (error) {
      console.error('Setup error:', error);
      alert('Error setting up monitoring');
    }
  };

  const handleManualScan = async () => {
    try {
      const response = await fetch(`${config.API_URL}/api/monitoring/scan/${user.email.address}`, {
        method: 'POST'
      });

      if (response.ok) {
        const data = await response.json();
        alert(`Scan complete! Found ${data.new_alerts} new alerts.`);
        fetchMonitoringData();
      } else {
        alert('Manual scan requires Basic subscription or higher.');
      }
    } catch (error) {
      console.error('Scan error:', error);
    }
  };

  const markAsRead = async (alertId: string) => {
    try {
      await fetch(`${config.API_URL}/api/monitoring/mark-read`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_email: user.email.address,
          alert_id: alertId
        })
      });

      setAlerts(alerts.map(alert => 
        alert.id === alertId ? { ...alert, read: true } : alert
      ));
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  const getImpactColor = (level: string) => {
    switch (level) {
      case 'critical': return 'bg-red-100 text-red-900 border-red-300';
      case 'high': return 'bg-orange-100 text-orange-900 border-orange-300';
      case 'medium': return 'bg-yellow-100 text-yellow-900 border-yellow-300';
      default: return 'bg-gray-100 text-gray-900 border-gray-300';
    }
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
        <p className="text-gray-400">You need to be signed in to access monitoring.</p>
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
              <p className="text-xs text-gray-400">Market Monitoring</p>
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
            🔔 Competitive Intelligence Monitoring
          </h1>
          <p className="text-gray-400">Stay ahead with automated competitor tracking and alerts</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-400">Loading monitoring dashboard...</p>
            </div>
          </div>
        ) : !summary?.monitoring_active ? (
          /* Setup Flow */
          <div className="max-w-2xl mx-auto">
            <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-lg p-8 text-center">
              <div className="text-4xl mb-4">🎯</div>
              <h2 className="text-2xl font-bold text-white mb-4">Set Up Competitive Monitoring</h2>
              <p className="text-gray-400 mb-6">
                Get automated alerts when your competitors make moves. Track funding, product launches, partnerships, and market changes.
              </p>

              {!showSetup ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="bg-gray-700/30 border border-gray-600/30 rounded-lg p-4">
                      <div className="text-2xl mb-2">📊</div>
                      <h3 className="font-semibold text-white">Daily Scans</h3>
                      <p className="text-sm text-gray-400">Automated monitoring of competitor activity</p>
                    </div>
                    <div className="bg-gray-700/30 border border-gray-600/30 rounded-lg p-4">
                      <div className="text-2xl mb-2">📱</div>
                      <h3 className="font-semibold text-white">Instant Alerts</h3>
                      <p className="text-sm text-gray-400">WhatsApp & email notifications</p>
                    </div>
                    <div className="bg-gray-700/30 border border-gray-600/30 rounded-lg p-4">
                      <div className="text-2xl mb-2">🎯</div>
                      <h3 className="font-semibold text-white">Actionable Intel</h3>
                      <p className="text-sm text-gray-400">Strategic insights for business growth</p>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => setShowSetup(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg font-medium transition-colors"
                  >
                    Set Up Monitoring
                  </button>
                </div>
              ) : (
                /* Setup Form */
                <div className="space-y-6 text-left">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Competitors to Track (comma-separated)
                    </label>
                    <textarea
                      value={setupData.competitors}
                      onChange={(e) => setSetupData(prev => ({ ...prev, competitors: e.target.value }))}
                      placeholder="e.g., Company A, Company B, Company C"
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      rows={3}
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Keywords to Monitor (comma-separated)
                    </label>
                    <textarea
                      value={setupData.keywords}
                      onChange={(e) => setSetupData(prev => ({ ...prev, keywords: e.target.value }))}
                      placeholder="e.g., AI software, manufacturing, automation"
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      rows={3}
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Alert Frequency
                    </label>
                    <select
                      value={setupData.alert_frequency}
                      onChange={(e) => setSetupData(prev => ({ ...prev, alert_frequency: e.target.value }))}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                  
                  <div className="flex space-x-4">
                    <button
                      onClick={handleSetupMonitoring}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-medium transition-colors"
                    >
                      Activate Monitoring
                    </button>
                    <button
                      onClick={() => setShowSetup(false)}
                      className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-3 rounded-lg font-medium transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Active Monitoring Dashboard */
          <div className="space-y-6">
            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-lg p-4">
                <h3 className="text-gray-400 text-sm font-medium">Competitors Tracked</h3>
                <p className="text-2xl font-bold text-white mt-1">{summary.competitors_tracked}</p>
              </div>
              <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-lg p-4">
                <h3 className="text-gray-400 text-sm font-medium">Keywords Monitored</h3>
                <p className="text-2xl font-bold text-white mt-1">{summary.keywords_tracked}</p>
              </div>
              <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-lg p-4">
                <h3 className="text-gray-400 text-sm font-medium">Total Alerts</h3>
                <p className="text-2xl font-bold text-white mt-1">{summary.total_alerts}</p>
              </div>
              <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-lg p-4">
                <h3 className="text-gray-400 text-sm font-medium">High Impact</h3>
                <p className="text-2xl font-bold text-red-400 mt-1">{summary.high_impact_alerts}</p>
              </div>
            </div>

            {/* Controls */}
            <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-white">Monitoring Controls</h3>
                  <p className="text-gray-400 text-sm">Last scan: {summary.last_scan ? new Date(summary.last_scan).toLocaleString() : 'Never'}</p>
                </div>
                <button
                  onClick={handleManualScan}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  Run Manual Scan
                </button>
              </div>
            </div>

            {/* Recent Alerts */}
            <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Recent Alerts</h3>
              {alerts.length > 0 ? (
                <div className="space-y-4">
                  {alerts.slice(0, 5).map((alert) => (
                    <div
                      key={alert.id}
                      className="bg-gray-700/30 border border-gray-600/30 rounded-lg p-4"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <span className={`px-2 py-1 rounded text-xs font-medium ${getImpactColor(alert.impact_level)}`}>
                              {alert.impact_level.toUpperCase()}
                            </span>
                            {!alert.read && (
                              <span className="w-2 h-2 bg-blue-400 rounded-full"></span>
                            )}
                          </div>
                          <h4 className="font-semibold text-white">{alert.title}</h4>
                          <p className="text-gray-400 text-sm mt-1">{alert.description}</p>
                          <p className="text-gray-500 text-xs mt-2">
                            {new Date(alert.detected_at).toLocaleString()}
                          </p>
                        </div>
                        {!alert.read && (
                          <button
                            onClick={() => markAsRead(alert.id)}
                            className="text-blue-400 hover:text-blue-300 text-sm px-3 py-1 rounded-lg hover:bg-blue-500/10 transition-colors"
                          >
                            Mark Read
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <span className="text-4xl mb-2 block">📭</span>
                  <p className="text-gray-400">No alerts yet. Monitoring is active.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
} 