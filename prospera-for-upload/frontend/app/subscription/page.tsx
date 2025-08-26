'use client';

import React, { useState, useEffect } from 'react';
import { usePrivy } from '@privy-io/react-auth';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { config } from '../config';
import { 
  CreditCard, 
  Check, 
  Star, 
  Users, 
  Download, 
  Phone, 
  MessageSquare, 
  Zap,
  Crown,
  Building,
  ArrowRight
} from 'lucide-react';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  interval: string;
  features: string[];
  popular?: boolean;
  cta: string;
  description: string;
}

// Dynamic pricing configuration
const getPricingPlans = () => [
  {
    id: 'starter',
    name: 'Starter',
    price: 29,
    interval: 'month',
    description: 'Perfect for small businesses getting started with competitive intelligence',
    features: [
      'Basic competitive analysis',
      'Up to 5 competitor reports per month',
      'Email support',
      'Market trend insights'
    ],
    cta: 'Start Growing',
    popular: false
  },
  {
    id: 'professional', 
    name: 'Professional',
    price: 149,
    interval: 'month',
    description: 'Advanced tools for growing businesses and teams',
    features: [
      'Advanced AI competitor analysis',
      'Unlimited competitor reports',
      'Real-time market monitoring',
      'Export & email reports',
      'Priority support',
      'Custom market insights'
    ],
    cta: 'Go Professional',
    popular: true
  },
  {
    id: 'enterprise',
    name: 'Enterprise', 
    price: 499,
    interval: 'month',
    description: 'Complete market intelligence solution for large organizations',
    features: [
      'Full market intelligence suite',
      'Unlimited everything',
      'Advanced analytics & forecasting', 
      'API access',
      'Dedicated account manager',
      'Custom integrations',
      'White-label reports'
    ],
    cta: 'Scale Enterprise',
    popular: false
  }
];

function CheckoutForm({ plan, onSuccess }: { plan: SubscriptionPlan; onSuccess: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const { user } = usePrivy();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    
    if (!stripe || !elements || !user?.email?.address) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Create Stripe customer if not exists
      const customerResponse = await fetch(`${config.API_URL}/api/stripe/create-customer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user.email.address,
          name: user.email.address
        })
      });

      if (!customerResponse.ok) {
        throw new Error('Failed to create customer');
      }

      // Create subscription
      const subscriptionResponse = await fetch(`${config.API_URL}/api/stripe/create-subscription`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user.email.address,
          plan: plan.id,
          trial_days: 7
        })
      });

      if (!subscriptionResponse.ok) {
        throw new Error('Failed to create subscription');
      }

      const { client_secret } = await subscriptionResponse.json();

      // Confirm payment
      const { error: confirmError } = await stripe.confirmCardPayment(client_secret, {
        payment_method: {
          card: elements.getElement(CardElement)!,
          billing_details: {
            email: user.email.address,
            name: user.email.address
          }
        }
      });

      if (confirmError) {
        setError(confirmError.message || 'Payment failed');
      } else {
        onSuccess();
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-lg p-6">
      <h3 className="text-xl font-bold text-white mb-4">
        Complete Your {plan.name} Subscription
      </h3>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-gray-700/30 border border-gray-600/30 rounded-lg p-4">
          <CardElement
            options={{
              style: {
                base: {
                  fontSize: '16px',
                  color: '#ffffff',
                  backgroundColor: 'transparent',
                  iconColor: '#60a5fa',
                  '::placeholder': {
                    color: '#9ca3af',
                  },
                },
              },
            }}
          />
        </div>
        
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        )}
        
        <button
          type="submit"
          disabled={!stripe || isLoading}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white py-3 rounded-lg font-medium transition-colors"
        >
          {isLoading ? 'Processing...' : `Subscribe to ${plan.name} - $${plan.price}/month`}
        </button>
        
        <p className="text-xs text-gray-400 text-center">
          7-day free trial • Cancel anytime • Secure payment by Stripe
        </p>
      </form>
    </div>
  );
}

function PlanCard({ plan, isCurrentPlan, onSelect }: {
  plan: SubscriptionPlan;
  isCurrentPlan: boolean;
  onSelect: (plan: SubscriptionPlan) => void;
}) {
  const getPlanIcon = (planId: string) => {
    switch(planId) {
      case 'free': return '🆓';
      case 'basic': return '⭐';
      case 'pro': return '🚀';
      case 'business': return '👑';
      default: return '📦';
    }
  };

  const getPlanGradient = (planId: string) => {
    switch(planId) {
      case 'free': return 'from-gray-600 to-gray-700';
      case 'basic': return 'from-blue-600 to-blue-700';
      case 'pro': return 'from-purple-600 to-purple-700';
      case 'business': return 'from-yellow-500 to-orange-600';
      default: return 'from-gray-600 to-gray-700';
    }
  };

  return (
    <div className={`
      relative bg-gray-800/50 backdrop-blur border rounded-lg p-6 h-full transition-all duration-200
      ${plan.popular 
        ? 'border-blue-500/50 ring-2 ring-blue-500/20 transform scale-105' 
        : 'border-gray-700/50 hover:border-gray-600/50'
      }
      ${isCurrentPlan ? 'ring-2 ring-green-500/30 border-green-500/50' : ''}
    `}>
      {plan.popular && (
        <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
          <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-bold">
            MOST POPULAR
          </span>
        </div>
      )}
      
      {isCurrentPlan && (
        <div className="absolute -top-3 right-4">
          <span className="bg-green-600 text-white px-3 py-1 rounded-full text-xs font-bold">
            CURRENT
          </span>
        </div>
      )}

      <div className="text-center mb-6">
        <div className="text-4xl mb-2">{getPlanIcon(plan.id)}</div>
        <h3 className="text-xl font-bold text-white">{plan.name}</h3>
        <div className="mt-4">
          <span className="text-3xl font-bold text-white">${plan.price}</span>
          <span className="text-gray-400">/{plan.interval}</span>
        </div>
        <p className="text-sm text-gray-400 mt-2">{plan.description}</p>
      </div>

      <ul className="space-y-3 mb-8 text-sm">
        {plan.features.map((feature, index) => (
          <li key={index} className="flex items-start space-x-3">
            <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
            <span className="text-gray-300">{feature}</span>
          </li>
        ))}
      </ul>

      <button
        onClick={() => onSelect(plan)}
        disabled={isCurrentPlan}
        className={`
          w-full py-3 rounded-lg font-medium transition-all duration-200
          ${isCurrentPlan
            ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
            : plan.id === 'free'
            ? 'bg-gray-600 hover:bg-gray-700 text-white'
            : `bg-gradient-to-r ${getPlanGradient(plan.id)} hover:scale-105 text-white shadow-lg`
          }
        `}
      >
        {isCurrentPlan ? 'Current Plan' : plan.cta}
      </button>
    </div>
  );
}

export default function SubscriptionPage() {
  const { user, authenticated, ready } = usePrivy();
  const [currentPlan, setCurrentPlan] = useState<string>('free');
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authenticated && user?.email?.address) {
      fetchSubscriptionStatus();
    }
  }, [authenticated, user]);

  const fetchSubscriptionStatus = async () => {
    try {
      const response = await fetch(`${config.API_URL}/api/user/subscription/${user?.email?.address}`);
      if (response.ok) {
        const data = await response.json();
        setCurrentPlan(data.subscription?.subscription_tier || 'free');
      }
    } catch (error) {
      console.error('Error fetching subscription:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePlanSelect = (plan: SubscriptionPlan) => {
    if (plan.id === 'free') {
      // Handle free plan signup
      window.location.href = '/';
      return;
    }
    
    if (plan.id === 'business') {
      // Handle business plan contact
      window.open('mailto:support@prospera.ai?subject=Business Plan Inquiry', '_blank');
      return;
    }
    
    setSelectedPlan(plan);
    setShowCheckout(true);
  };

  const handleCheckoutSuccess = () => {
    setShowCheckout(false);
    setSelectedPlan(null);
    fetchSubscriptionStatus();
    alert('Subscription activated successfully!');
  };

  if (!ready) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-lg text-white">Loading...</div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4 text-white">Please Sign In</h1>
          <p className="text-gray-400">You need to be signed in to manage subscriptions.</p>
        </div>
      </div>
    );
  }

  const plans = getPricingPlans();

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header - Consistent with Main Site */}
      <div className="border-b border-gray-700/40 px-4 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <button
            onClick={() => window.location.href = '/'}
            className="flex items-center space-x-2 text-white hover:text-blue-400 transition-colors"
          >
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="font-bold text-white">P</span>
            </div>
            <div>
              <h1 className="text-lg font-semibold">Prospera AI</h1>
              <p className="text-xs text-gray-400">Subscription Plans</p>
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

      <div className="max-w-7xl mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-white mb-4">
            Choose Your Plan
          </h1>
          <p className="text-xl text-gray-400 max-w-3xl mx-auto">
            Unlock the full power of AI-driven business intelligence. 
            Get deeper insights, professional reports, and expert human analysis.
          </p>
        </div>

        {showCheckout && selectedPlan ? (
          <div className="max-w-md mx-auto">
            <button
              onClick={() => setShowCheckout(false)}
              className="mb-6 text-blue-400 hover:text-blue-300 transition-colors"
            >
              ← Back to Plans
            </button>
            <Elements stripe={stripePromise}>
              <CheckoutForm plan={selectedPlan} onSuccess={handleCheckoutSuccess} />
            </Elements>
          </div>
        ) : (
          <>
            {/* Pricing Plans Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
              {plans.map((plan) => (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  isCurrentPlan={currentPlan === plan.id}
                  onSelect={handlePlanSelect}
                />
              ))}
            </div>

            {/* Features Comparison */}
            <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-lg p-8 mb-16">
              <h2 className="text-2xl font-bold text-white mb-8 text-center">
                Why Choose Prospera AI?
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="text-center">
                  <div className="bg-blue-600/20 w-16 h-16 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <Zap className="w-8 h-8 text-blue-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">AI-Powered Analysis</h3>
                  <p className="text-gray-400">
                    Advanced AI models analyze millions of data points to give you actionable business insights
                  </p>
                </div>
                
                <div className="text-center">
                  <div className="bg-green-600/20 w-16 h-16 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <Download className="w-8 h-8 text-green-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">Professional Reports</h3>
                  <p className="text-gray-400">
                    Generate executive-ready PDF and Excel reports with your branding and insights
                  </p>
                </div>
                
                <div className="text-center">
                  <div className="bg-purple-600/20 w-16 h-16 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <Users className="w-8 h-8 text-purple-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">Expert Human Support</h3>
                  <p className="text-gray-400">
                    Get access to business analysts for strategic guidance and custom research
                  </p>
                </div>
              </div>
            </div>

            {/* FAQ Section */}
            <div className="bg-gray-800/50 backdrop-blur border border-gray-700/50 rounded-lg p-8">
              <h2 className="text-2xl font-bold text-white mb-8 text-center">
                Frequently Asked Questions
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <h3 className="font-semibold text-white mb-2">Can I cancel anytime?</h3>
                  <p className="text-gray-400 text-sm">
                    Yes, you can cancel your subscription at any time. You'll continue to have access until the end of your billing period.
                  </p>
                </div>
                
                <div>
                  <h3 className="font-semibold text-white mb-2">What's included in the free trial?</h3>
                  <p className="text-gray-400 text-sm">
                    You get full access to all features of your chosen plan for 7 days, completely free.
                  </p>
                </div>
                
                <div>
                  <h3 className="font-semibold text-white mb-2">Do you offer refunds?</h3>
                  <p className="text-gray-400 text-sm">
                    We offer a 30-day money-back guarantee if you're not satisfied with our service.
                  </p>
                </div>
                
                <div>
                  <h3 className="font-semibold text-white mb-2">How do I contact support?</h3>
                  <p className="text-gray-400 text-sm">
                    Email us at support@prospera.ai or use our WhatsApp support for faster assistance.
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
} 