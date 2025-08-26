from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import os
import httpx
from datetime import datetime, timedelta
import re

app = FastAPI(
    title="Prospera AI API",
    description="AI-powered Business Opportunity Intelligence Platform",
    version="1.0.0"
)

# CORS setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for now
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Claude API configuration
CLAUDE_API_KEY = os.getenv("CLAUDE_API_KEY")
CLAUDE_API_URL = "https://api.anthropic.com/v1/messages"

# OpenAI API configuration
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
OPENAI_API_URL = "https://api.openai.com/v1/chat/completions"

# Google Gemini API configuration
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent"

# Perplexity API configuration
PERPLEXITY_API_KEY = os.getenv("PERPLEXITY_API_KEY")
PERPLEXITY_API_URL = "https://api.perplexity.ai/chat/completions"

# Competitor Discovery Configuration
SERPAPI_KEY = os.getenv("SERPAPI_KEY")  # For Google search API
CRUNCHBASE_API_KEY = os.getenv("CRUNCHBASE_API_KEY")  # For company data

# WhatsApp Business API Configuration
WHATSAPP_ACCESS_TOKEN = os.getenv("WHATSAPP_ACCESS_TOKEN")
WHATSAPP_PHONE_NUMBER_ID = os.getenv("WHATSAPP_PHONE_NUMBER_ID")
WHATSAPP_VERIFY_TOKEN = os.getenv("WHATSAPP_VERIFY_TOKEN")

# Slack Configuration
SLACK_WEBHOOK_URL = os.getenv("SLACK_WEBHOOK_URL")
SLACK_BOT_TOKEN = os.getenv("SLACK_BOT_TOKEN")

# Subscription Management
class SubscriptionTier(BaseModel):
    name: str  # "free", "pro", "enterprise"
    monthly_price: float
    features: List[str]
    limits: dict  # {"competitor_analyses": 3, "reports": 1, etc.}

class UserSubscription(BaseModel):
    user_email: str
    subscription_tier: str = "free"
    subscription_status: str = "active"  # "active", "cancelled", "expired"
    current_period_start: str
    current_period_end: str
    usage_this_month: dict = {}
    whatsapp_number: Optional[str] = None
    slack_channel: Optional[str] = None

class WhatsAppMessage(BaseModel):
    to: str
    message: str
    message_type: str = "text"  # "text", "template", "interactive"

class SlackMessage(BaseModel):
    channel: str
    text: str
    user_email: Optional[str] = None

# Subscription Tiers Configuration
SUBSCRIPTION_TIERS = {
    "free": SubscriptionTier(
        name="free",
        monthly_price=0.0,
        features=[
            "Unlimited competitor analysis",
            "Unlimited AI chat conversations",
            "Real-time market intelligence",
            "Basic competitive insights",
            "WhatsApp community support",
            "Industry news feeds"
        ],
        limits={
            "competitor_analyses": -1,  # Unlimited
            "reports": 0,  # No downloadable reports
            "ai_chats": -1,  # Unlimited
            "human_support": 0,  # No human calls
            "report_storage": 0  # No report history
        }
    ),
    "basic": SubscriptionTier(
        name="basic",
        monthly_price=24.95,
        features=[
            "Everything in Free +",
            "Professional downloadable reports",
            "Report storage & history",
            "Email alerts & notifications",
            "Priority WhatsApp support",
            "Advanced analytics dashboard",
            "Export to PDF/Excel"
        ],
        limits={
            "competitor_analyses": -1,  # Unlimited
            "reports": -1,  # Unlimited downloadable reports
            "ai_chats": -1,  # Unlimited
            "human_support": 0,  # No human calls yet
            "report_storage": -1  # Unlimited storage
        }
    ),
    "pro": SubscriptionTier(
        name="pro",
        monthly_price=249.95,
        features=[
            "Everything in Basic +",
            "Real-time competitor monitoring",
            "Advanced market intelligence alerts",
            "Slack workspace integration",
            "Team collaboration (5 users)",
            "Custom research automation",
            "Priority AI processing",
            "Advanced analytics dashboard",
            "API access for integrations"
        ],
        limits={
            "competitor_analyses": -1,  # Unlimited
            "reports": -1,
            "ai_chats": -1,
            "team_members": 5,
            "human_support": 0  # No human calls - AI only
        }
    ),
    "business": SubscriptionTier(
        name="business",
        monthly_price=895.95,
        features=[
            "Everything in Pro +",
            "🧑‍💼 HUMAN ANALYST ACCESS",
            "📞 Weekly strategy calls with expert",
            "💬 Dedicated WhatsApp business line",
            "👥 Private Slack channel with analyst",
            "🔍 Custom research projects",
            "⚡ Priority human support (24/7)",
            "📊 Executive-ready presentations",
            "🏢 Team collaboration (unlimited users)",
            "🎯 Personalized competitive strategies",
            "📈 Quarterly business reviews"
        ],
        limits={
            "competitor_analyses": -1,
            "reports": -1,
            "ai_chats": -1,
            "team_members": -1,
            "human_calls": 4,  # Weekly calls
            "human_support": -1,  # Unlimited human support
            "custom_research": -1  # Unlimited custom projects
        }
    )
}

# In-memory storage for demo (use proper database in production)
user_subscriptions = {}
whatsapp_sessions = {}

# News functionality simplified - no RSS feeds needed

# Pydantic models
class ChatMessage(BaseModel):
    message: str
    conversation_id: Optional[str] = None
    model: Optional[str] = "claude"  # "claude", "openai", "gemini", or "perplexity"

class ChatResponse(BaseModel):
    response: str
    conversation_id: str
    suggestions: List[str] = []

class BusinessProfile(BaseModel):
    company_name: str
    industry: str
    company_size: str
    location: str
    description: str

class OpportunityQuery(BaseModel):
    profile: BusinessProfile
    query: str

class CompetitorRequest(BaseModel):
    company_name: str
    industry: str
    business_model: Optional[str] = None
    target_market: Optional[str] = None
    product_category: Optional[str] = None
    location: Optional[str] = None

class CompetitorInfo(BaseModel):
    name: str
    website: Optional[str] = None
    description: str
    similarity_score: int  # 1-100
    key_differentiators: List[str]
    market_position: str
    funding_info: Optional[str] = None
    employee_count: Optional[str] = None

class CompetitorAnalysisResponse(BaseModel):
    direct_competitors: List[CompetitorInfo]
    indirect_competitors: List[CompetitorInfo]
    market_analysis: str
    competitive_positioning: str
    strategic_recommendations: List[str]
    report_id: Optional[str] = None  # For storing/retrieving reports

class SaveReportRequest(BaseModel):
    report_data: dict
    report_type: str  # "competitor_analysis", "market_intelligence", etc.
    company_name: str
    title: Optional[str] = None
    user_email: Optional[str] = None

class SavedReport(BaseModel):
    id: str
    title: str
    report_type: str
    company_name: str
    report_data: dict
    created_at: str
    user_email: Optional[str] = None
    download_count: int = 0

# Customer Monitoring System
import asyncio
import json
from datetime import datetime, timedelta
from typing import Dict, List, Any

# Customer Watchlist Management
class CustomerWatchlist(BaseModel):
    customer_email: str
    competitors: List[str] = []
    keywords: List[str] = []
    industries: List[str] = []
    alert_frequency: str = "weekly"  # daily, weekly, monthly
    last_scan: Optional[str] = None
    alert_types: List[str] = ["funding", "product_launch", "partnership", "news"]

class MonitoringAlert(BaseModel):
    id: str
    customer_email: str
    alert_type: str  # "competitor", "keyword", "industry", "opportunity"
    title: str
    description: str
    source_url: Optional[str] = None
    impact_level: str = "medium"  # low, medium, high, critical
    detected_at: str
    read: bool = False
    action_items: List[str] = []

# In-memory storage for demo (use database in production)
customer_watchlists: Dict[str, CustomerWatchlist] = {}
monitoring_alerts: Dict[str, List[MonitoringAlert]] = {}

async def create_customer_watchlist(customer_email: str, competitors: List[str], keywords: List[str] = None) -> CustomerWatchlist:
    """Create or update customer watchlist based on their analysis history"""
    if keywords is None:
        keywords = []
    
    watchlist = CustomerWatchlist(
        customer_email=customer_email,
        competitors=competitors,
        keywords=keywords,
        last_scan=datetime.now().isoformat()
    )
    
    customer_watchlists[customer_email] = watchlist
    
    # Initialize alerts list for customer
    if customer_email not in monitoring_alerts:
        monitoring_alerts[customer_email] = []
    
    return watchlist

async def scan_for_competitor_news(competitor_name: str, keywords: List[str] = None) -> List[dict]:
    """Scan news sources for competitor mentions"""
    if keywords is None:
        keywords = ["funding", "partnership", "launch", "acquisition"]
    
    search_queries = [
        f"{competitor_name} funding raised",
        f"{competitor_name} product launch",
        f"{competitor_name} partnership",
        f"{competitor_name} acquisition"
    ]
    
    news_items = []
    
    # Use Perplexity for real-time web search
    for query in search_queries:
        try:
            prompt = f"Search for recent news about {query}. Focus on the last 30 days. Return title, brief summary, impact on competitive landscape, and any strategic implications."
            
            result = await call_perplexity_api(prompt, "You are a business intelligence analyst monitoring competitive landscapes.")
            
            if result and len(result) > 50:  # Filter out empty results
                news_items.append({
                    "query": query,
                    "content": result,
                    "competitor": competitor_name,
                    "detected_at": datetime.now().isoformat(),
                    "source": "perplexity_search"
                })
        except Exception as e:
            print(f"Error scanning for {query}: {e}")
    
    return news_items

async def generate_personalized_alert(customer_email: str, news_item: dict, impact_analysis: str) -> MonitoringAlert:
    """Generate a personalized alert for a customer"""
    alert_id = f"alert_{customer_email}_{len(monitoring_alerts.get(customer_email, []))}"
    
    # Determine impact level based on content
    impact_level = "medium"
    if any(word in news_item["content"].lower() for word in ["raised", "funding", "billion", "acquisition"]):
        impact_level = "high"
    if any(word in news_item["content"].lower() for word in ["series d", "series e", "ipo", "merger"]):
        impact_level = "critical"
    
    # Generate action items based on the news
    action_items = []
    if "funding" in news_item["content"].lower():
        action_items.append("Review competitor's expansion plans")
        action_items.append("Analyze their new capabilities")
        action_items.append("Consider defensive strategies")
    
    if "partnership" in news_item["content"].lower():
        action_items.append("Investigate partnership implications")
        action_items.append("Identify potential counter-partnerships")
    
    if "product" in news_item["content"].lower():
        action_items.append("Analyze new product features")
        action_items.append("Compare with your offerings")
        action_items.append("Plan competitive response")
    
    alert = MonitoringAlert(
        id=alert_id,
        customer_email=customer_email,
        alert_type="competitor",
        title=f"Competitor Update: {news_item['competitor']}",
        description=f"{news_item['content'][:200]}...",
        impact_level=impact_level,
        detected_at=datetime.now().isoformat(),
        action_items=action_items
    )
    
    return alert

async def run_monitoring_scan_for_customer(customer_email: str) -> List[MonitoringAlert]:
    """Run complete monitoring scan for a specific customer"""
    if customer_email not in customer_watchlists:
        return []
    
    watchlist = customer_watchlists[customer_email]
    new_alerts = []
    
    # Scan each competitor
    for competitor in watchlist.competitors:
        news_items = await scan_for_competitor_news(competitor, watchlist.keywords)
        
        for news_item in news_items:
            # Generate personalized alert
            alert = await generate_personalized_alert(customer_email, news_item, "")
            new_alerts.append(alert)
    
    # Add alerts to customer's alert list
    if customer_email not in monitoring_alerts:
        monitoring_alerts[customer_email] = []
    
    monitoring_alerts[customer_email].extend(new_alerts)
    
    # Update last scan time
    customer_watchlists[customer_email].last_scan = datetime.now().isoformat()
    
    return new_alerts

# API Endpoints for Monitoring System

@app.post("/api/monitoring/setup")
async def setup_customer_monitoring(request: dict):
    """Set up monitoring for a customer based on their competitor analysis"""
    customer_email = request.get("customer_email")
    competitors = request.get("competitors", [])
    keywords = request.get("keywords", [])
    alert_frequency = request.get("alert_frequency", "weekly")
    
    if not customer_email:
        raise HTTPException(status_code=400, detail="Customer email required")
    
    # Check subscription level
    if customer_email not in user_subscriptions:
        raise HTTPException(status_code=404, detail="User subscription not found")
    
    user_sub = user_subscriptions[customer_email]
    if user_sub.subscription_tier == "free":
        raise HTTPException(status_code=403, detail="Monitoring requires Basic subscription or higher")
    
    # Create watchlist
    watchlist = await create_customer_watchlist(customer_email, competitors, keywords)
    watchlist.alert_frequency = alert_frequency
    
    # Run initial scan
    initial_alerts = await run_monitoring_scan_for_customer(customer_email)
    
    return {
        "success": True,
        "message": f"Monitoring set up for {len(competitors)} competitors",
        "watchlist": watchlist,
        "initial_alerts": len(initial_alerts),
        "next_scan": f"Next scan in {alert_frequency}"
    }

@app.get("/api/monitoring/alerts/{customer_email}")
async def get_customer_alerts(customer_email: str, unread_only: bool = False):
    """Get alerts for a customer"""
    if customer_email not in monitoring_alerts:
        return {"alerts": [], "total": 0, "unread": 0}
    
    alerts = monitoring_alerts[customer_email]
    
    if unread_only:
        alerts = [alert for alert in alerts if not alert.read]
    
    # Sort by detected_at (newest first)
    alerts.sort(key=lambda x: x.detected_at, reverse=True)
    
    unread_count = len([alert for alert in monitoring_alerts[customer_email] if not alert.read])
    
    return {
        "alerts": alerts,
        "total": len(monitoring_alerts[customer_email]),
        "unread": unread_count
    }

@app.post("/api/monitoring/scan/{customer_email}")
async def trigger_manual_scan(customer_email: str):
    """Manually trigger a monitoring scan for a customer"""
    if customer_email not in user_subscriptions:
        raise HTTPException(status_code=404, detail="User not found")
    
    user_sub = user_subscriptions[customer_email]
    if user_sub.subscription_tier == "free":
        raise HTTPException(status_code=403, detail="Manual scans require Basic subscription")
    
    # Run scan
    new_alerts = await run_monitoring_scan_for_customer(customer_email)
    
    # Send notifications if enabled
    if user_sub.whatsapp_number and len(new_alerts) > 0:
        summary_msg = f"🔔 Prospera AI Alert: {len(new_alerts)} new updates detected for your watchlist. Check your dashboard for details."
        await send_whatsapp_message(user_sub.whatsapp_number, summary_msg)
    
    return {
        "success": True,
        "new_alerts": len(new_alerts),
        "message": f"Scan complete. Found {len(new_alerts)} new alerts.",
        "alerts": new_alerts[:3]  # Return first 3 alerts
    }

@app.post("/api/monitoring/mark-read")
async def mark_alert_read(request: dict):
    """Mark alert as read"""
    customer_email = request.get("customer_email")
    alert_id = request.get("alert_id")
    
    if customer_email in monitoring_alerts:
        for alert in monitoring_alerts[customer_email]:
            if alert.id == alert_id:
                alert.read = True
                break
    
    return {"success": True}

@app.get("/api/monitoring/summary/{customer_email}")
async def get_monitoring_summary(customer_email: str):
    """Get monitoring summary for customer dashboard"""
    if customer_email not in customer_watchlists:
        return {"monitoring_active": False}
    
    watchlist = customer_watchlists[customer_email]
    alerts = monitoring_alerts.get(customer_email, [])
    
    # Calculate summary stats
    total_alerts = len(alerts)
    unread_alerts = len([a for a in alerts if not a.read])
    high_impact_alerts = len([a for a in alerts if a.impact_level in ["high", "critical"]])
    
    recent_alerts = [a for a in alerts if 
                    datetime.fromisoformat(a.detected_at) > datetime.now() - timedelta(days=7)]
    
    return {
        "monitoring_active": True,
        "competitors_tracked": len(watchlist.competitors),
        "keywords_tracked": len(watchlist.keywords),
        "total_alerts": total_alerts,
        "unread_alerts": unread_alerts,
        "high_impact_alerts": high_impact_alerts,
        "recent_alerts": len(recent_alerts),
        "last_scan": watchlist.last_scan,
        "alert_frequency": watchlist.alert_frequency,
        "recent_competitor_activity": [
            {
                "competitor": alert.title.replace("Competitor Update: ", ""),
                "impact": alert.impact_level,
                "detected": alert.detected_at
            }
            for alert in recent_alerts[:5]
        ]
    }

# Automated Daily Monitoring Job (would run as background task)
async def daily_monitoring_job():
    """Background job to scan all customer watchlists"""
    print(f"Running daily monitoring job at {datetime.now()}")
    
    for customer_email, watchlist in customer_watchlists.items():
        try:
            # Check if customer should receive scan based on frequency
            if watchlist.last_scan:
                last_scan = datetime.fromisoformat(watchlist.last_scan)
                
                if watchlist.alert_frequency == "daily":
                    should_scan = datetime.now() - last_scan > timedelta(days=1)
                elif watchlist.alert_frequency == "weekly":
                    should_scan = datetime.now() - last_scan > timedelta(days=7)
                else:  # monthly
                    should_scan = datetime.now() - last_scan > timedelta(days=30)
                
                if not should_scan:
                    continue
            
            # Run scan for customer
            new_alerts = await run_monitoring_scan_for_customer(customer_email)
            
            if len(new_alerts) > 0:
                # Send notification summary
                user_sub = user_subscriptions.get(customer_email)
                if user_sub and user_sub.whatsapp_number:
                    summary = f"📊 Daily Intelligence Brief: {len(new_alerts)} new competitive updates detected. "
                    summary += f"High priority: {len([a for a in new_alerts if a.impact_level == 'high'])} alerts. "
                    summary += "View details: https://app.prospera.ai/monitoring"
                    
                    await send_whatsapp_message(user_sub.whatsapp_number, summary)
            
            print(f"Scanned {customer_email}: {len(new_alerts)} new alerts")
            
        except Exception as e:
            print(f"Error scanning {customer_email}: {e}")
    
    print("Daily monitoring job completed")

# Demo endpoint to simulate daily job
@app.post("/api/monitoring/run-daily-job")
async def run_daily_job_demo():
    """Demo endpoint to trigger daily monitoring job"""
    await daily_monitoring_job()
    return {"success": True, "message": "Daily monitoring job completed"}

async def call_claude_api(prompt: str, system_prompt: str = None) -> str:
    headers = {
        "Content-Type": "application/json",
        "x-api-key": CLAUDE_API_KEY,
        "anthropic-version": "2023-06-01"
    }
    messages = []
    if system_prompt:
        messages.append({"role": "user", "content": f"[System: {system_prompt}]\n\n{prompt}"})
    else:
        messages.append({"role": "user", "content": prompt})
    data = {
        "model": "claude-3-5-sonnet-20241022",
        "max_tokens": 1000,
        "messages": messages
    }
    async with httpx.AsyncClient() as client:
        response = await client.post(CLAUDE_API_URL, headers=headers, json=data)
        if response.status_code == 200:
            result = response.json()
            return result["content"][0]["text"]
        else:
            raise Exception(f"Claude API error: {response.status_code} - {response.text}")

async def call_openai_api(prompt: str, system_prompt: str = None) -> str:
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {OPENAI_API_KEY}"
    }
    messages = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})
    messages.append({"role": "user", "content": prompt})
    data = {
        "model": "gpt-4",
        "max_tokens": 1000,
        "messages": messages
    }
    async with httpx.AsyncClient() as client:
        response = await client.post(OPENAI_API_URL, headers=headers, json=data)
        if response.status_code == 200:
            result = response.json()
            return result["choices"][0]["message"]["content"]
        else:
            raise Exception(f"OpenAI API error: {response.status_code} - {response.text}")

async def call_gemini_api(prompt: str, system_prompt: str = None) -> str:
    headers = {
        "Content-Type": "application/json"
    }
    
    # Combine system prompt with user prompt for Gemini
    full_prompt = prompt
    if system_prompt:
        full_prompt = f"{system_prompt}\n\n{prompt}"
    
    data = {
        "contents": [{
            "parts": [{
                "text": full_prompt
            }]
        }],
        "generationConfig": {
            "maxOutputTokens": 1000,
            "temperature": 0.7
        }
    }
    
    url = f"{GEMINI_API_URL}?key={GEMINI_API_KEY}"
    async with httpx.AsyncClient() as client:
        response = await client.post(url, headers=headers, json=data)
        if response.status_code == 200:
            result = response.json()
            return result["candidates"][0]["content"]["parts"][0]["text"]
        else:
            raise Exception(f"Gemini API error: {response.status_code} - {response.text}")

async def call_perplexity_api(prompt: str, system_prompt: str = None) -> str:
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {PERPLEXITY_API_KEY}"
    }
    messages = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})
    messages.append({"role": "user", "content": prompt})
    data = {
        "model": "sonar",
        "max_tokens": 1000,
        "messages": messages
    }
    async with httpx.AsyncClient() as client:
        response = await client.post(PERPLEXITY_API_URL, headers=headers, json=data)
        if response.status_code == 200:
            result = response.json()
            return result["choices"][0]["message"]["content"]
        else:
            raise Exception(f"Perplexity API error: {response.status_code} - {response.text}")

async def fetch_rss_news(industry: str = "business", limit: int = 5) -> List[dict]:
    """Fetch latest news - simplified version without RSS dependency"""
    try:
        # Return industry news data (integrate with real news API in production)
        industry_news = {
            "business": [],
            "technology": [], 
            "finance": []
        }
        
        # Get industry-specific news or default to business
        articles = industry_news.get(industry.lower(), industry_news["business"])
        return articles[:limit]
        
    except Exception as e:
        print(f"Error in fetch_rss_news: {e}")
        return []

def format_news_for_ai(articles: List[dict], query: str) -> str:
    """Format news articles for AI context"""
    if not articles:
        return "No recent news available."
    
    news_context = "**Recent Industry News & Market Intelligence:**\n\n"
    for i, article in enumerate(articles, 1):
        news_context += f"{i}. **{article['title']}** ({article['source']}, {article['published']})\n"
        news_context += f"   {article['summary']}\n"
        news_context += f"   Source: {article['link']}\n\n"
    
    news_context += f"\n**Context for Analysis:** {query}\n"
    news_context += "Please analyze these recent developments and provide insights relevant to the user's business query."
    
    return news_context

@app.get("/")
async def root():
    """Root endpoint for basic connectivity"""
    return {
        "message": "Welcome to Prospera AI",
        "version": "1.0.0",
        "status": "active",
        "endpoints": {
            "health": "/health",
            "ping": "/ping",
            "chat": "/api/chat",
            "opportunities": "/api/opportunities",
            "industries": "/api/industries"
        }
    }

@app.get("/ping")
async def ping():
    """Simple ping endpoint for health checks"""
    return {"pong": "ok", "status": "healthy"}

@app.get("/health")
async def health_check():
    """Health check endpoint for Railway deployment"""
    try:
        # Check AI providers availability
        ai_providers = {
            "claude": bool(CLAUDE_API_KEY),
            "openai": bool(OPENAI_API_KEY),
            "gemini": bool(GEMINI_API_KEY),
            "perplexity": bool(PERPLEXITY_API_KEY)
        }
        
        # Check environment
        env_check = {
            "PORT": bool(os.getenv("PORT")),
            "any_ai_key": any(ai_providers.values())
        }
        
        return {
            "status": "healthy",
            "service": "prospera-ai-backend",
            "version": "1.2.1",
            "ai_enabled": any(ai_providers.values()),
            "ai_providers": ai_providers,
            "environment": env_check,
            "timestamp": "2024-12-30-railway-fix"
        }
    except Exception as e:
        # Return a minimal health response if there are issues
        return {
            "status": "healthy",
            "service": "prospera-ai-backend",
            "version": "1.2.1",
            "timestamp": "2024-12-30-railway-fix",
            "error": str(e)
        }

@app.post("/api/chat", response_model=ChatResponse)
async def chat_with_ai(message: ChatMessage):
    """AI chat for business intelligence"""
    try:
        model = (message.model or "claude").lower()
        system_prompt = """You are Prospera, an expert AI business intelligence assistant specializing in SME growth and partnerships.

Your expertise includes:
- Business opportunity discovery and analysis
- Partnership matching and strategy
- Market intelligence and trends
- Competitive analysis
- Growth strategy recommendations

Always provide:
1. Actionable insights tailored to SMEs
2. Specific, practical recommendations
3. Clear next steps
4. Relevant industry context

Keep responses conversational but professional, concise but comprehensive."""

        if model == "openai":
            if not OPENAI_API_KEY:
                raise HTTPException(status_code=500, detail="OpenAI API key not configured")
            ai_response = await call_openai_api(message.message, system_prompt)
        elif model == "gemini":
            if not GEMINI_API_KEY:
                raise HTTPException(status_code=500, detail="Gemini API key not configured")
            ai_response = await call_gemini_api(message.message, system_prompt)
        elif model == "perplexity":
            if not PERPLEXITY_API_KEY:
                raise HTTPException(status_code=500, detail="Perplexity API key not configured")
            ai_response = await call_perplexity_api(message.message, system_prompt)
        else:
            if not CLAUDE_API_KEY:
                raise HTTPException(status_code=500, detail="Claude API key not configured")
            ai_response = await call_claude_api(message.message, system_prompt)

        # Generate smart follow-up suggestions based on conversation
        suggestions = []
        message_lower = message.message.lower()
        
        if any(word in message_lower for word in ["competitor", "competition", "analysis"]):
            suggestions = [
                "💾 Save this competitive analysis as a report",
                "📊 Get market intelligence for this industry", 
                "🎯 Find partnership opportunities"
            ]
        elif any(word in message_lower for word in ["market", "trends", "intelligence"]):
            suggestions = [
                "📄 Document this market research",
                "🔍 Analyze specific competitors",
                "💡 Get strategic recommendations"
            ]
        elif any(word in message_lower for word in ["opportunity", "partnership", "growth"]):
            suggestions = [
                "📋 Create a business development report",
                "🎯 Find more opportunities",
                "📈 Get funding options"
            ]
        else:
            suggestions = [
                "🔍 Analyze competitors",
                "📊 Get market intelligence", 
                "🎯 Find growth opportunities"
            ]

        return ChatResponse(
            response=ai_response,
            conversation_id=message.conversation_id or "default",
            suggestions=suggestions
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI chat error: {str(e)}")

@app.post("/api/opportunities")
async def find_opportunities(query: OpportunityQuery):
    """Find business opportunities based on company profile"""
    try:
        # For now, return a simple response to test the endpoint
        return {
            "opportunities": [{
                "title": "Test Opportunity",
                "description": "This is a test opportunity to verify the API is working",
                "match_score": 85,
                "value_range": "$50K-$200K",
                "risk_level": "low",
                "next_steps": "Contact us for more details"
            }]
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Opportunity search error: {str(e)}")

@app.get("/test-backend-deploy")
async def test_backend_deploy():
    """Test endpoint to verify backend directory deployment"""
    return {
        "message": "BACKEND DIRECTORY DEPLOYMENT WORKING",
        "file": "backend/main.py",
        "timestamp": "2024-06-29-18:00",
        "all_endpoints_available": True
    }

@app.get("/api/industries")
async def get_industries():
    """Get available industries"""
    return {
        "industries": [
            {"key": "technology", "name": "Technology", "description": "Software, hardware, and digital services"},
            {"key": "healthcare", "name": "Healthcare", "description": "Medical devices, pharmaceuticals, and health services"},
            {"key": "manufacturing", "name": "Manufacturing", "description": "Industrial production and manufacturing"},
            {"key": "finance", "name": "Finance", "description": "Banking, insurance, and financial services"},
            {"key": "retail", "name": "Retail", "description": "Consumer goods and retail services"},
            {"key": "agriculture", "name": "Agriculture", "description": "Farming, food production, and agtech"},
            {"key": "energy", "name": "Energy", "description": "Renewable energy, utilities, and energy services"},
            {"key": "education", "name": "Education", "description": "Edtech, training, and educational services"}
        ]
    }

@app.get("/api/news/{industry}")
async def get_industry_news(industry: str, limit: int = 5):
    """Get latest news for a specific industry"""
    try:
        articles = await fetch_rss_news(industry, limit)
        return {
            "industry": industry,
            "articles": articles,
            "count": len(articles),
            "last_updated": datetime.now().isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"News fetch error: {str(e)}")

@app.get("/api/market-intelligence")
async def get_market_intelligence(industry: str = "business", query: str = "market trends"):
    """Get AI-powered market intelligence with real-time news context"""
    try:
        # Fetch recent news
        articles = await fetch_rss_news(industry, 5)
        
        # Format news for AI context
        news_context = format_news_for_ai(articles, query)
        
        # Enhanced system prompt for market intelligence
        system_prompt = f"""You are Prospera, an expert AI business intelligence analyst. You have access to real-time market data and news.

Your expertise includes:
- Real-time market analysis and trends
- Business opportunity identification with current market context
- Competitive intelligence using latest industry developments
- Strategic recommendations based on current events
- Risk assessment considering recent market changes

Always provide:
1. Analysis based on the latest news and market developments
2. Specific, actionable insights
3. Current market context and timing considerations
4. Risk factors based on recent events
5. Opportunities arising from current market conditions

Current market context: {industry} industry
Query focus: {query}"""

        user_prompt = f"{news_context}\n\nBased on this real-time market intelligence, please provide comprehensive business insights for: {query}"

        # Use the best available AI model
        if CLAUDE_API_KEY:
            ai_response = await call_claude_api(user_prompt, system_prompt)
        elif GEMINI_API_KEY:
            ai_response = await call_gemini_api(user_prompt, system_prompt)
        elif PERPLEXITY_API_KEY:
            ai_response = await call_perplexity_api(user_prompt, system_prompt)
        elif OPENAI_API_KEY:
            ai_response = await call_openai_api(user_prompt, system_prompt)
        else:
            raise HTTPException(status_code=500, detail="No AI provider available")

        return {
            "analysis": ai_response,
            "industry": industry,
            "query": query,
            "news_sources": len(articles),
            "market_context": [{"title": a["title"], "date": a["published"]} for a in articles[:3]],
            "generated_at": datetime.now().isoformat()
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Market intelligence error: {str(e)}")

async def search_competitors_web(company_name: str, industry: str, business_model: str = None) -> List[dict]:
    """Search for competitors using Perplexity's web search capability"""
    search_queries = [
        f"{company_name} competitors",
        f"{industry} companies similar to {company_name}",
        f"{industry} market leaders",
        f"{business_model} companies" if business_model else f"{industry} startups"
    ]
    
    competitors_data = []
    
    for query in search_queries[:2]:  # Limit to 2 searches to avoid rate limits
        try:
            search_prompt = f"""Find competitors and similar companies for this search: "{query}"

Please provide a structured response with:
1. Company names found
2. Brief description of each company  
3. How they compete or are similar
4. Any funding or size information available

Focus on direct competitors that offer similar products/services."""

            result = await call_perplexity_api(search_prompt)
            if result and "I don't have" not in result:
                competitors_data.append({
                    "query": query,
                    "results": result
                })
        except Exception as e:
            print(f"Error in web search for {query}: {e}")
            continue
    
    return competitors_data

async def analyze_competitors_with_ai(company_data: dict, competitors_raw: List[dict]) -> CompetitorAnalysisResponse:
    """Use AI to analyze and structure competitor data"""
    
    company_name = company_data.get("company_name", "")
    industry = company_data.get("industry", "")
    
    analysis_prompt = f"""As a business intelligence expert, analyze the competitive landscape for {company_name} in the {industry} industry.

COMPETITOR DATA FOUND:
{str(competitors_raw)}

COMPANY PROFILE:
- Name: {company_name}
- Industry: {industry}
- Business Model: {company_data.get('business_model', 'Not specified')}
- Target Market: {company_data.get('target_market', 'Not specified')}

Please provide a structured competitive analysis with:

1. DIRECT COMPETITORS (3-5 companies offering very similar products/services)
2. INDIRECT COMPETITORS (2-3 companies serving same customer needs differently)
3. MARKET ANALYSIS (overall competitive dynamics)
4. COMPETITIVE POSITIONING (where the company stands)
5. STRATEGIC RECOMMENDATIONS (actionable competitive strategies)

For each competitor, include:
- Company name
- Brief description (1-2 sentences)
- Similarity score (1-100, where 100 = direct competitor)
- Key differentiators
- Market position (leader/challenger/niche/startup)
- Any funding/size info if available

Be specific and actionable. Focus on real competitive intelligence."""

    try:
        ai_analysis = await call_claude_api(analysis_prompt)
        
        # For now, return a simplified structure with the AI analysis
        # In production, would parse this more intelligently
        return CompetitorAnalysisResponse(
            direct_competitors=[
                CompetitorInfo(
                    name="Competitive Analysis Complete",
                    description=ai_analysis[:200] + "...",
                    similarity_score=85,
                    key_differentiators=["AI-powered analysis"],
                    market_position="See full analysis below",
                    funding_info="Data included in analysis",
                    employee_count="Various"
                )
            ],
            indirect_competitors=[],
            market_analysis=ai_analysis,
            competitive_positioning="Based on the analysis, competitive positioning insights are included in the market analysis section.",
            strategic_recommendations=[
                "Review the comprehensive analysis below",
                "Implement strategic differentiation based on findings",
                "Monitor competitive landscape changes"
            ]
        )
        
    except Exception as e:
        print(f"Error in AI analysis: {e}")
        return CompetitorAnalysisResponse(
            direct_competitors=[],
            indirect_competitors=[],
            market_analysis="Competitive analysis temporarily unavailable. Please try again.",
            competitive_positioning="Analysis in progress...",
            strategic_recommendations=["Please retry the analysis"]
        )

@app.post("/api/competitors/analyze", response_model=CompetitorAnalysisResponse)
async def analyze_competitors(request: CompetitorRequest):
    """
    Discover and analyze competitors based on company profile
    
    This endpoint:
    1. Takes company profile data
    2. Searches for similar companies using web search
    3. Analyzes competitive landscape with AI
    4. Returns structured competitor intelligence
    """
    
    try:
        # Search for competitors using web search
        competitors_raw = await search_competitors_web(
            request.company_name,
            request.industry, 
            request.business_model
        )
        
        # Convert request to dict for analysis
        company_data = {
            "company_name": request.company_name,
            "industry": request.industry,
            "business_model": request.business_model,
            "target_market": request.target_market,
            "product_category": request.product_category,
            "location": request.location
        }
        
        # Analyze with AI
        analysis = await analyze_competitors_with_ai(company_data, competitors_raw)
        
        return analysis
        
    except Exception as e:
        print(f"Error in competitor analysis: {e}")
        raise HTTPException(status_code=500, detail=f"Error analyzing competitors: {str(e)}")

# Simple in-memory storage for reports (in production, use a database)
saved_reports: dict = {}

def generate_report_id() -> str:
    """Generate a unique report ID"""
    import uuid
    return str(uuid.uuid4())[:8]

def format_report_as_markdown(report_data: dict, report_type: str, company_name: str) -> str:
    """Format report data as a professional markdown document"""
    
    if report_type == "competitor_analysis":
        markdown = f"""# Competitive Intelligence Report: {company_name}

*Generated by Prospera AI • {datetime.now().strftime('%B %d, %Y')}*

---

## Executive Summary

This report provides comprehensive competitive intelligence for **{company_name}**, including direct and indirect competitor analysis, market positioning, and strategic recommendations.

---

## 🎯 Direct Competitors

"""
        
        for comp in report_data.get('direct_competitors', []):
            markdown += f"""### {comp['name']} 
**Similarity Score:** {comp['similarity_score']}%  
**Market Position:** {comp['market_position']}  
**Description:** {comp['description']}  
**Key Differentiators:** {', '.join(comp['key_differentiators'])}  
"""
            if comp.get('funding_info'):
                markdown += f"**Funding Info:** {comp['funding_info']}  \n"
            if comp.get('employee_count'):
                markdown += f"**Team Size:** {comp['employee_count']}  \n"
            markdown += "\n---\n\n"
        
        if report_data.get('indirect_competitors'):
            markdown += "## 🔄 Indirect Competitors\n\n"
            for comp in report_data['indirect_competitors']:
                markdown += f"""### {comp['name']}
**Description:** {comp['description']}  
**Similarity Score:** {comp['similarity_score']}%

---

"""
        
        markdown += f"""## 📊 Market Analysis

{report_data.get('market_analysis', 'Analysis not available')}

---

## 🎯 Competitive Positioning

{report_data.get('competitive_positioning', 'Positioning analysis not available')}

---

## 💡 Strategic Recommendations

"""
        
        for i, rec in enumerate(report_data.get('strategic_recommendations', []), 1):
            markdown += f"{i}. {rec}\n"
        
        markdown += f"""

---

## Report Details

- **Company:** {company_name}
- **Report Type:** Competitive Intelligence
- **Generated:** {datetime.now().strftime('%B %d, %Y at %I:%M %p')}
- **Powered by:** Prospera AI Business Intelligence Platform

---

*This report contains proprietary business intelligence. Please handle confidentially.*
"""
        
        return markdown
    
    return f"# Report: {company_name}\n\nReport data: {str(report_data)}"

@app.post("/api/reports/save")
async def save_report(request: SaveReportRequest):
    """Save a report for future access and download"""
    try:
        report_id = generate_report_id()
        
        # Generate a professional title if none provided
        title = request.title
        if not title:
            if request.report_type == "competitor_analysis":
                title = f"Competitive Intelligence Report - {request.company_name}"
            else:
                title = f"Business Report - {request.company_name}"
        
        # Create saved report
        saved_report = SavedReport(
            id=report_id,
            title=title,
            report_type=request.report_type,
            company_name=request.company_name,
            report_data=request.report_data,
            created_at=datetime.now().isoformat(),
            user_email=request.user_email,
            download_count=0
        )
        
        # Store in memory (in production, save to database)
        saved_reports[report_id] = saved_report.dict()
        
        return {
            "success": True,
            "report_id": report_id,
            "title": title,
            "download_url": f"/api/reports/download/{report_id}",
            "view_url": f"/api/reports/view/{report_id}",
            "message": "Report saved successfully! You can now download or share this report."
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error saving report: {str(e)}")

@app.get("/api/reports/view/{report_id}")
async def view_report(report_id: str):
    """View a saved report"""
    try:
        if report_id not in saved_reports:
            raise HTTPException(status_code=404, detail="Report not found")
        
        report = saved_reports[report_id]
        return {
            "report": report,
            "markdown": format_report_as_markdown(
                report['report_data'], 
                report['report_type'], 
                report['company_name']
            )
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error viewing report: {str(e)}")

@app.get("/api/reports/download/{report_id}")
async def download_report(report_id: str):
    """Download a report as markdown file"""
    try:
        if report_id not in saved_reports:
            raise HTTPException(status_code=404, detail="Report not found")
        
        report = saved_reports[report_id]
        
        # Increment download count
        saved_reports[report_id]['download_count'] += 1
        
        # Generate markdown content
        markdown_content = format_report_as_markdown(
            report['report_data'], 
            report['report_type'], 
            report['company_name']
        )
        
        # Return as downloadable file
        from fastapi.responses import Response
        
        filename = f"{report['company_name']}_competitive_report_{report_id}.md"
        
        return Response(
            content=markdown_content,
            media_type="text/markdown",
            headers={
                "Content-Disposition": f"attachment; filename={filename}"
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error downloading report: {str(e)}")

@app.get("/api/reports/list")
async def list_reports(user_email: Optional[str] = None):
    """List all saved reports (optionally filtered by user)"""
    try:
        reports = []
        for report_id, report_data in saved_reports.items():
            if user_email and report_data.get('user_email') != user_email:
                continue
            
            reports.append({
                "id": report_id,
                "title": report_data['title'],
                "company_name": report_data['company_name'],
                "report_type": report_data['report_type'],
                "created_at": report_data['created_at'],
                "download_count": report_data['download_count'],
                "download_url": f"/api/reports/download/{report_id}",
                "view_url": f"/api/reports/view/{report_id}"
            })
        
        # Sort by creation date (newest first)
        reports.sort(key=lambda x: x['created_at'], reverse=True)
        
        return {
            "reports": reports,
            "total": len(reports)
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error listing reports: {str(e)}")

async def send_whatsapp_message(phone_number: str, message: str) -> dict:
    """Send WhatsApp message via Business API"""
    if not WHATSAPP_ACCESS_TOKEN or not WHATSAPP_PHONE_NUMBER_ID:
        return {"status": "error", "message": "WhatsApp API not configured"}
    
    headers = {
        "Authorization": f"Bearer {WHATSAPP_ACCESS_TOKEN}",
        "Content-Type": "application/json"
    }
    
    data = {
        "messaging_product": "whatsapp",
        "to": phone_number,
        "type": "text",
        "text": {"body": message}
    }
    
    whatsapp_url = f"https://graph.facebook.com/v18.0/{WHATSAPP_PHONE_NUMBER_ID}/messages"
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(whatsapp_url, headers=headers, json=data)
            if response.status_code == 200:
                return {"status": "sent", "response": response.json()}
            else:
                return {"status": "error", "message": f"WhatsApp API error: {response.status_code}"}
    except Exception as e:
        return {"status": "error", "message": f"WhatsApp sending failed: {str(e)}"}

async def send_slack_message(channel: str, message: str, user_email: str = None) -> dict:
    """Send message to Slack channel"""
    if not SLACK_WEBHOOK_URL:
        return {"status": "error", "message": "Slack webhook not configured"}
    
    slack_data = {
        "text": message,
        "channel": channel,
        "username": "Prospera AI",
        "icon_emoji": ":robot_face:"
    }
    
    if user_email:
        slack_data["text"] = f"🔔 Alert for {user_email}:\n{message}"
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(SLACK_WEBHOOK_URL, json=slack_data)
            if response.status_code == 200:
                return {"status": "sent"}
            else:
                return {"status": "error", "message": f"Slack API error: {response.status_code}"}
    except Exception as e:
        return {"status": "error", "message": f"Slack sending failed: {str(e)}"}

def check_user_limits(user_email: str, action: str) -> dict:
    """Check if user has reached their subscription limits"""
    if user_email not in user_subscriptions:
        # Create free subscription for new user
        user_subscriptions[user_email] = UserSubscription(
            user_email=user_email,
            subscription_tier="free",
            current_period_start=datetime.now().isoformat(),
            current_period_end=(datetime.now() + timedelta(days=30)).isoformat(),
            usage_this_month={}
        )
    
    user_sub = user_subscriptions[user_email]
    tier = SUBSCRIPTION_TIERS[user_sub.subscription_tier]
    
    if action not in tier.limits:
        return {"allowed": True, "remaining": -1}
    
    limit = tier.limits[action]
    if limit == -1:  # Unlimited
        return {"allowed": True, "remaining": -1}
    
    current_usage = user_sub.usage_this_month.get(action, 0)
    remaining = limit - current_usage
    
    return {
        "allowed": remaining > 0,
        "remaining": remaining,
        "limit": limit,
        "current_usage": current_usage,
        "subscription_tier": user_sub.subscription_tier
    }

# API Endpoints for Subscription Management

@app.get("/api/subscription-tiers")
async def get_subscription_tiers():
    """Get available subscription tiers and pricing"""
    return {
        "tiers": SUBSCRIPTION_TIERS,
        "current_promotions": {
            "basic": "7-day free trial",
            "pro": "30-day money-back guarantee", 
            "business": "Free setup consultation"
        }
    }

@app.get("/api/user/subscription/{user_email}")
async def get_user_subscription(user_email: str):
    """Get user's current subscription details"""
    if user_email not in user_subscriptions:
        # Create free tier for new user
        user_subscriptions[user_email] = UserSubscription(
            user_email=user_email,
            subscription_tier="free",
            current_period_start=datetime.now().isoformat(),
            current_period_end=(datetime.now() + timedelta(days=30)).isoformat(),
            usage_this_month={}
        )
    
    user_sub = user_subscriptions[user_email]
    tier_info = SUBSCRIPTION_TIERS[user_sub.subscription_tier]
    
    return {
        "subscription": user_sub,
        "tier_details": tier_info,
        "usage_summary": user_sub.usage_this_month,
        "limits_status": {
            action: check_user_limits(user_email, action) 
            for action in ["competitor_analyses", "reports", "ai_chats"]
        }
    }

@app.post("/api/user/upgrade")
async def upgrade_subscription(request: dict):
    """Upgrade user subscription (integrate with Stripe later)"""
    user_email = request.get("user_email")
    new_tier = request.get("subscription_tier")
    payment_method = request.get("payment_method", "stripe")
    
    if new_tier not in SUBSCRIPTION_TIERS:
        raise HTTPException(status_code=400, detail="Invalid subscription tier")
    
    # For now, just update the subscription (integrate Stripe payment later)
    if user_email not in user_subscriptions:
        user_subscriptions[user_email] = UserSubscription(
            user_email=user_email,
            subscription_tier="free",
            current_period_start=datetime.now().isoformat(),
            current_period_end=(datetime.now() + timedelta(days=30)).isoformat(),
            usage_this_month={}
        )
    
    user_subscriptions[user_email].subscription_tier = new_tier
    user_subscriptions[user_email].current_period_start = datetime.now().isoformat()
    user_subscriptions[user_email].current_period_end = (datetime.now() + timedelta(days=30)).isoformat()
    
    # Reset usage for new tier
    user_subscriptions[user_email].usage_this_month = {}
    
    # Send confirmation via WhatsApp if number provided
    whatsapp_number = request.get("whatsapp_number")
    if whatsapp_number:
        user_subscriptions[user_email].whatsapp_number = whatsapp_number
        tier_info = SUBSCRIPTION_TIERS[new_tier]
        message = f"🎉 Welcome to Prospera AI {new_tier.title()}! Your subscription is now active. Monthly price: ${tier_info.monthly_price}. Ask me anything about your competitors!"
        await send_whatsapp_message(whatsapp_number, message)
    
    return {
        "success": True,
        "message": f"Successfully upgraded to {new_tier}",
        "subscription": user_subscriptions[user_email],
        "next_steps": [
            "Connect your WhatsApp for instant alerts",
            "Set up Slack integration for team updates", 
            "Run your first unlimited competitor analysis"
        ]
    }

# WhatsApp Business API Endpoints

@app.post("/api/whatsapp/send")
async def send_whatsapp(request: WhatsAppMessage):
    """Send WhatsApp message to user"""
    result = await send_whatsapp_message(request.to, request.message)
    return result

@app.post("/api/whatsapp/webhook")
async def whatsapp_webhook(request: dict):
    """Handle incoming WhatsApp messages"""
    try:
        # Verify webhook (WhatsApp requirement)
        if request.get("hub.mode") == "subscribe" and request.get("hub.verify_token") == WHATSAPP_VERIFY_TOKEN:
            return {"hub.challenge": request.get("hub.challenge")}
        
        # Handle incoming messages
        if "messages" in request.get("entry", [{}])[0].get("changes", [{}])[0].get("value", {}):
            message_data = request["entry"][0]["changes"][0]["value"]["messages"][0]
            from_number = message_data["from"]
            message_text = message_data["text"]["body"]
            
            # Find user by WhatsApp number
            user_email = None
            for email, sub in user_subscriptions.items():
                if sub.whatsapp_number == from_number:
                    user_email = email
                    break
            
            # Process the message with AI
            if user_email:
                # Check limits
                limits = check_user_limits(user_email, "ai_chats")
                if not limits["allowed"]:
                    response_text = f"You've reached your monthly limit of {limits['limit']} AI chats. Upgrade to continue: https://app.prospera.ai/upgrade"
                else:
                    # Generate AI response
                    system_prompt = f"You are Prospera AI, a business intelligence assistant. The user is subscribed to {user_subscriptions[user_email].subscription_tier} tier. Keep responses concise for WhatsApp format (under 300 chars)."
                    
                    try:
                        response_text = await call_perplexity_api(message_text, system_prompt)
                        
                        # Update usage
                        if user_email in user_subscriptions:
                            current_usage = user_subscriptions[user_email].usage_this_month.get("ai_chats", 0)
                            user_subscriptions[user_email].usage_this_month["ai_chats"] = current_usage + 1
                            
                    except Exception as e:
                        response_text = "Sorry, I'm having technical difficulties. Please try again or contact support."
            else:
                response_text = """👋 Hi! I'm Prospera AI.

To get started with business intelligence:
1. Sign up: https://app.prospera.ai/signup
2. Connect your WhatsApp
3. Ask me about competitors, opportunities, market trends!

Free tier includes 1 competitor analysis. Upgrade for unlimited access."""
            
            # Send response
            await send_whatsapp_message(from_number, response_text)
            
        return {"status": "ok"}
        
    except Exception as e:
        print(f"WhatsApp webhook error: {e}")
        return {"status": "error"}

# Slack Integration Endpoints

@app.post("/api/slack/send")
async def send_slack(request: SlackMessage):
    """Send message to Slack channel"""
    result = await send_slack_message(request.channel, request.text, request.user_email)
    return result

@app.post("/api/slack/setup")
async def setup_slack_integration(request: dict):
    """Set up Slack integration for user"""
    user_email = request.get("user_email")
    slack_channel = request.get("slack_channel")
    webhook_url = request.get("webhook_url")
    
    if user_email not in user_subscriptions:
        raise HTTPException(status_code=404, detail="User subscription not found")
    
    user_sub = user_subscriptions[user_email]
    if user_sub.subscription_tier == "free":
        raise HTTPException(status_code=403, detail="Slack integration requires Pro or Business subscription")
    
    # Save Slack configuration
    user_subscriptions[user_email].slack_channel = slack_channel
    
    # Send test message
    test_message = f"🚀 Prospera AI connected to {slack_channel}! You'll now receive competitive intelligence alerts here."
    await send_slack_message(slack_channel, test_message, user_email)
    
    return {
        "success": True,
        "message": "Slack integration set up successfully",
        "channel": slack_channel
    }

@app.post("/api/alerts/competitor")
async def send_competitor_alert(request: dict):
    """Send competitor alert via WhatsApp and/or Slack"""
    user_email = request.get("user_email")
    competitor_name = request.get("competitor_name")
    alert_type = request.get("alert_type")  # "funding", "product_launch", "news", etc.
    details = request.get("details")
    
    if user_email not in user_subscriptions:
        raise HTTPException(status_code=404, detail="User not found")
    
    user_sub = user_subscriptions[user_email]
    alert_message = f"🚨 Competitor Alert: {competitor_name}\n\n{alert_type.title()}: {details}\n\nView full analysis: https://app.prospera.ai/competitors"
    
    results = {}
    
    # Send WhatsApp alert
    if user_sub.whatsapp_number:
        whatsapp_result = await send_whatsapp_message(user_sub.whatsapp_number, alert_message)
        results["whatsapp"] = whatsapp_result
    
    # Send Slack alert (Pro+ only)
    if user_sub.slack_channel and user_sub.subscription_tier in ["pro", "business"]:
        slack_result = await send_slack_message(user_sub.slack_channel, alert_message, user_email)
        results["slack"] = slack_result
    
    return {
        "success": True,
        "alerts_sent": results,
        "alert_type": alert_type,
        "competitor": competitor_name
    }

# Usage tracking and limit enforcement for existing endpoints

def track_usage(user_email: str, action: str):
    """Track user action for limit enforcement"""
    if user_email not in user_subscriptions:
        return
    
    current_usage = user_subscriptions[user_email].usage_this_month.get(action, 0)
    user_subscriptions[user_email].usage_this_month[action] = current_usage + 1

@app.post("/api/user/settings")
async def save_user_settings(request: dict):
    """Save user notification and email preferences"""
    user_email = request.get("user_email")
    settings = request.get("settings", {})
    
    if not user_email:
        raise HTTPException(status_code=400, detail="User email required")
    
    # Check if user has subscription (settings only available for Basic+ users)
    if user_email not in user_subscriptions:
        raise HTTPException(status_code=404, detail="User subscription not found")
    
    user_sub = user_subscriptions[user_email]
    if user_sub.subscription_tier == "free":
        raise HTTPException(status_code=403, detail="Settings require Basic subscription or higher")
    
    # Save WhatsApp number if provided
    if settings.get("whatsapp_number"):
        user_subscriptions[user_email].whatsapp_number = settings["whatsapp_number"]
    
    # Save Slack channel if provided (Pro+ only)
    if settings.get("slack_channel") and user_sub.subscription_tier in ["pro", "business"]:
        user_subscriptions[user_email].slack_channel = settings["slack_channel"]
    
    # Store settings in user subscription (in production, use proper database)
    if not hasattr(user_subscriptions[user_email], 'settings'):
        user_subscriptions[user_email].settings = {}
    user_subscriptions[user_email].settings = settings
    
    # Send confirmation via WhatsApp if enabled and number provided
    if settings.get("whatsapp_number") and settings.get("email_notifications"):
        confirmation_msg = f"✅ Prospera AI settings updated! You'll receive {settings.get('summary_frequency', 'weekly')} summaries and competitive alerts."
        await send_whatsapp_message(settings["whatsapp_number"], confirmation_msg)
    
    return {
        "success": True,
        "message": "Settings saved successfully",
        "settings": settings,
        "subscription_tier": user_sub.subscription_tier
    }

@app.post("/api/reports/email")
async def email_report(request: dict):
    """Email a report to user (Basic+ feature)"""
    user_email = request.get("user_email")
    report_id = request.get("report_id")
    email_address = request.get("email_address", user_email)
    
    if not user_email or not report_id:
        raise HTTPException(status_code=400, detail="User email and report ID required")
    
    # Check subscription level
    if user_email not in user_subscriptions:
        raise HTTPException(status_code=404, detail="User subscription not found")
    
    user_sub = user_subscriptions[user_email]
    if user_sub.subscription_tier == "free":
        raise HTTPException(status_code=403, detail="Email reports require Basic subscription")
    
    # Get report
    if report_id not in saved_reports:
        raise HTTPException(status_code=404, detail="Report not found")
    
    report = saved_reports[report_id]
    
    # Generate email content
    email_subject = f"Prospera AI Report: {report.title}"
    email_body = f"""
Dear {user_email},

Please find your competitive intelligence report attached.

Report: {report.title}
Company: {report.company_name}
Generated: {report.created_at}

                Download link: {os.getenv('BASE_URL', 'https://web-production-98401.up.railway.app')}/api/reports/download/{report_id}

Best regards,
Prospera AI Team

---
This is an automated email from your Basic subscription.
Manage preferences: https://app.prospera.ai/profile
"""
    
    # In production, integrate with email service like SendGrid/Mailgun
    # For now, return email content
    return {
        "success": True,
        "message": "Email prepared (integrate with email service)",
        "email_subject": email_subject,
        "email_body": email_body,
        "to": email_address,
                    "report_download_url": f"{os.getenv('BASE_URL', 'https://web-production-98401.up.railway.app')}/api/reports/download/{report_id}"
    }

@app.post("/api/reports/print")
async def prepare_print_report(request: dict):
    """Prepare a report for printing with professional formatting"""
    user_email = request.get("user_email")
    report_id = request.get("report_id")
    
    if not user_email or not report_id:
        raise HTTPException(status_code=400, detail="User email and report ID required")
    
    # Check subscription level
    if user_email not in user_subscriptions:
        raise HTTPException(status_code=404, detail="User subscription not found")
    
    user_sub = user_subscriptions[user_email]
    if user_sub.subscription_tier == "free":
        raise HTTPException(status_code=403, detail="Print-ready reports require Basic subscription")
    
    # Get report
    if report_id not in saved_reports:
        raise HTTPException(status_code=404, detail="Report not found")
    
    report = saved_reports[report_id]
    
    # Generate print-ready HTML with professional styling
    print_html = f"""
<!DOCTYPE html>
<html>
<head>
    <title>{report.title}</title>
    <style>
        body {{ font-family: 'Arial', sans-serif; margin: 40px; line-height: 1.6; }}
        .header {{ text-align: center; border-bottom: 3px solid #3B82F6; padding-bottom: 20px; margin-bottom: 30px; }}
        .company-name {{ font-size: 24px; font-weight: bold; color: #1F2937; }}
        .report-title {{ font-size: 18px; color: #6B7280; margin-top: 10px; }}
        .date {{ color: #9CA3AF; font-size: 14px; }}
        .section {{ margin-bottom: 30px; page-break-inside: avoid; }}
        .section-title {{ font-size: 18px; font-weight: bold; color: #1F2937; border-left: 4px solid #3B82F6; padding-left: 15px; margin-bottom: 15px; }}
        .competitor {{ background: #F9FAFB; padding: 15px; margin: 10px 0; border-radius: 8px; border-left: 4px solid #10B981; }}
        .competitor-name {{ font-weight: bold; color: #065F46; }}
        .score {{ background: #DC2626; color: white; padding: 2px 8px; border-radius: 12px; font-size: 12px; }}
        .recommendation {{ background: #EFF6FF; padding: 15px; border-radius: 8px; border-left: 4px solid #2563EB; margin: 10px 0; }}
        @media print {{ body {{ margin: 20px; }} .no-print {{ display: none; }} }}
    </style>
</head>
<body>
    <div class="header">
        <div class="company-name">{report.company_name}</div>
        <div class="report-title">{report.title}</div>
        <div class="date">Generated: {report.created_at}</div>
        <div class="date">Powered by Prospera AI</div>
    </div>
    
    <div class="section">
        <div class="section-title">Executive Summary</div>
        <p>Comprehensive competitive intelligence analysis for {report.company_name}, identifying key market players, strategic positioning, and actionable recommendations.</p>
    </div>
    
    <div class="section">
        <div class="section-title">Direct Competitors</div>
"""
    
    # Add competitors if it's a competitor analysis report
    if report.report_type == "competitor_analysis" and "direct_competitors" in report.report_data:
        for competitor in report.report_data["direct_competitors"]:
            print_html += f"""
        <div class="competitor">
            <div class="competitor-name">{competitor['name']} <span class="score">{competitor['similarity_score']}% Match</span></div>
            <p>{competitor['description']}</p>
            <p><strong>Market Position:</strong> {competitor['market_position']}</p>
            <p><strong>Key Differentiators:</strong> {', '.join(competitor['key_differentiators'])}</p>
        </div>
"""
    
    print_html += f"""
    </div>
    
    <div class="section">
        <div class="section-title">Strategic Recommendations</div>
"""
    
    if report.report_type == "competitor_analysis" and "strategic_recommendations" in report.report_data:
        for i, rec in enumerate(report.report_data["strategic_recommendations"], 1):
            print_html += f"""
        <div class="recommendation">
            <strong>{i}.</strong> {rec}
        </div>
"""
    
    print_html += """
    </div>
    
    <div class="section">
        <div class="section-title">Market Analysis</div>
"""
    
    if report.report_type == "competitor_analysis" and "market_analysis" in report.report_data:
        print_html += f"<p>{report.report_data['market_analysis']}</p>"
    
    print_html += """
    </div>
    
    <footer style="margin-top: 50px; text-align: center; color: #6B7280; font-size: 12px; border-top: 1px solid #E5E7EB; padding-top: 20px;">
        <p>This report was generated by Prospera AI - Advanced Business Intelligence Platform</p>
        <p>For more insights, visit https://app.prospera.ai</p>
    </footer>
</body>
</html>
"""
    
    return {
        "success": True,
        "message": "Print-ready report generated",
        "print_html": print_html,
        "report_title": report.title,
        "print_instructions": "Use your browser's print function. Recommended: A4 size, portrait orientation."
    }

# Enhanced Company Verification Models
class CompanyVerificationRequest(BaseModel):
    company_name: str
    website_url: Optional[str] = None
    domain: Optional[str] = None

class CompanyProfile(BaseModel):
    company_name: str
    industry: str
    business_model: str
    description: str
    website: Optional[str] = None
    verified: bool = False
    confidence_score: float = 0.0
    data_sources: List[str] = []
    key_products_services: List[str] = []
    target_market: str = ""
    company_size: str = ""
    founded_year: Optional[int] = None
    headquarters: str = ""

async def scrape_and_analyze_website(url: str) -> dict:
    """Scrape website content and extract key business information"""
    try:
        import aiohttp
        from bs4 import BeautifulSoup
        import re
        
        async with aiohttp.ClientSession() as session:
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
            async with session.get(url, headers=headers, timeout=15) as response:
                if response.status == 200:
                    html = await response.text()
                    soup = BeautifulSoup(html, 'html.parser')
                    
                    # Extract key sections
                    result = {
                        "title": "",
                        "description": "",
                        "main_content": "",
                        "services": [],
                        "about_text": "",
                        "industry_keywords": []
                    }
                    
                    # Get page title
                    title_tag = soup.find('title')
                    if title_tag:
                        result["title"] = title_tag.get_text().strip()
                    
                    # Get meta description
                    meta_desc = soup.find('meta', attrs={'name': 'description'})
                    if meta_desc:
                        result["description"] = meta_desc.get('content', '').strip()
                    
                    # Remove scripts and styles
                    for script in soup(["script", "style", "nav", "footer", "header"]):
                        script.decompose()
                    
                    # Extract main content areas
                    main_content_selectors = ['main', '.content', '#content', '.main', 'article']
                    main_content = ""
                    for selector in main_content_selectors:
                        content_elem = soup.select_one(selector)
                        if content_elem:
                            main_content = content_elem.get_text()
                            break
                    
                    if not main_content:
                        main_content = soup.get_text()
                    
                    # Clean up text
                    lines = (line.strip() for line in main_content.splitlines())
                    chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
                    clean_text = ' '.join(chunk for chunk in chunks if chunk)
                    result["main_content"] = clean_text[:2000]  # Limit for AI processing
                    
                    # Extract services/products mentioned
                    service_keywords = ['services', 'products', 'solutions', 'offerings', 'expertise']
                    for keyword in service_keywords:
                        pattern = rf'{keyword}[:\s]*([^.!?]*[.!?])'
                        matches = re.findall(pattern, clean_text, re.IGNORECASE)
                        if matches:
                            result["services"].extend(matches[:3])  # Limit to 3 matches
                    
                    # Look for about section
                    about_sections = soup.find_all(['div', 'section'], {'id': re.compile(r'about|company', re.I)})
                    about_sections.extend(soup.find_all(['div', 'section'], {'class': re.compile(r'about|company', re.I)}))
                    
                    for section in about_sections[:2]:
                        about_text = section.get_text().strip()
                        if about_text:
                            result["about_text"] = about_text[:500]  # Limit length
                            break
                    
                    # Identify industry keywords
                    industry_patterns = {
                        'crypto': ['crypto', 'cryptocurrency', 'blockchain', 'bitcoin', 'ethereum', 'defi', 'market making', 'trading'],
                        'fintech': ['fintech', 'financial', 'payments', 'banking', 'lending', 'investment'],
                        'saas': ['saas', 'software as a service', 'cloud', 'platform', 'api'],
                        'ai': ['artificial intelligence', 'machine learning', 'ai', 'ml', 'neural', 'automation'],
                        'healthcare': ['healthcare', 'medical', 'health', 'pharmaceutical', 'biotech'],
                        'ecommerce': ['ecommerce', 'e-commerce', 'online store', 'marketplace', 'retail']
                    }
                    
                    text_lower = clean_text.lower()
                    for industry, keywords in industry_patterns.items():
                        for keyword in keywords:
                            if keyword in text_lower:
                                result["industry_keywords"].append(industry)
                                break
                    
                    return result
                    
                return {"error": f"HTTP {response.status}"}
                
    except Exception as e:
        print(f"Error scraping website {url}: {e}")
        return {"error": str(e)}

async def verify_company_with_perplexity(company_name: str, website: str = None) -> dict:
    """Use Perplexity to verify company information with real-time web data"""
    
    search_query = f"What is {company_name}? What industry are they in? What do they do? Business model and services"
    if website:
        search_query += f" site:{website}"
    
    verification_prompt = f"""Research and verify information about the company "{company_name}"{f' at {website}' if website else ''}.

Please provide accurate, current information about:

1. COMPANY NAME: Official company name
2. INDUSTRY: Specific industry classification (e.g., Financial Services, Technology, Healthcare, Manufacturing, etc.)
3. BUSINESS MODEL: How they make money (B2B, B2C, SaaS, marketplace, trading, consulting, etc.)
4. CORE SERVICES: Main products or services they offer
5. TARGET MARKET: Who are their customers
6. COMPANY SIZE: Startup, SME, Enterprise, or employee count if available
7. FOUNDED: Year founded if available
8. HEADQUARTERS: Location

Be very specific about the industry. For example:
- If they're crypto/blockchain related: "Financial Services - Cryptocurrency"
- If they're AI/ML: "Technology - Artificial Intelligence"
- If they're market makers: "Financial Services - Market Making"
- If they're SaaS: "Technology - Software

Provide factual, current information only."""

    try:
        result = await call_perplexity_api(verification_prompt)
        return {"source": "perplexity", "data": result}
    except Exception as e:
        print(f"Error in Perplexity verification: {e}")
        return {"source": "perplexity", "data": ""}

async def analyze_company_with_ai(company_name: str, website_data: dict, perplexity_data: str) -> CompanyProfile:
    """Use AI to analyze all gathered data and create accurate company profile"""
    
    website_summary = f"""
WEBSITE TITLE: {website_data.get('title', 'N/A')}
META DESCRIPTION: {website_data.get('description', 'N/A')}
MAIN CONTENT: {website_data.get('main_content', 'N/A')[:1000]}
ABOUT SECTION: {website_data.get('about_text', 'N/A')}
SERVICES MENTIONED: {', '.join(website_data.get('services', []))}
DETECTED INDUSTRY KEYWORDS: {', '.join(website_data.get('industry_keywords', []))}
"""
    
    analysis_prompt = f"""As a business intelligence expert, analyze the following data about "{company_name}" and create an accurate company profile.

WEBSITE ANALYSIS:
{website_summary}

RESEARCH DATA:
{perplexity_data}

Based on this comprehensive data, provide a JSON response with:

1. company_name: Official company name from the data
2. industry: Specific industry classification 
3. business_model: How they operate and make money
4. description: 2-3 sentence accurate company description
5. key_products_services: List of main offerings
6. target_market: Primary customer base
7. company_size: Startup/SME/Enterprise based on available info
8. confidence_score: How confident you are (0.0-1.0)

INDUSTRY CLASSIFICATION RULES:
- Crypto/Blockchain/DeFi/Market Making → "Financial Services - Cryptocurrency"
- Trading/Investment/Finance → "Financial Services - Trading" 
- SaaS/Cloud/Software → "Technology - Software"
- AI/ML/Automation → "Technology - Artificial Intelligence"
- Healthcare/Medical/Biotech → "Healthcare"
- Manufacturing/Industrial → "Manufacturing"

SPECIAL ATTENTION to keywords found: {', '.join(website_data.get('industry_keywords', []))}

Return ONLY a valid JSON object:
{{
    "company_name": "Official Name",
    "industry": "Specific Industry Classification", 
    "business_model": "B2B/B2C + Service Type",
    "description": "Accurate description based on website content",
    "key_products_services": ["Service 1", "Service 2", "Service 3"],
    "target_market": "Primary customers",
    "company_size": "Startup/SME/Enterprise",
    "confidence_score": 0.85
}}"""

    try:
        ai_result = await call_claude_api(analysis_prompt)
        
        # Try to parse JSON-like response
        import json
        import re
        
        # Extract JSON-like content
        json_match = re.search(r'\{.*\}', ai_result, re.DOTALL)
        if json_match:
            try:
                parsed = json.loads(json_match.group())
                return CompanyProfile(
                    company_name=parsed.get("company_name", company_name),
                    industry=parsed.get("industry", "Unknown"),
                    business_model=parsed.get("business_model", "Unknown"),
                    description=parsed.get("description", ""),
                    key_products_services=parsed.get("key_products_services", []),
                    target_market=parsed.get("target_market", ""),
                    company_size=parsed.get("company_size", "Unknown"),
                    confidence_score=float(parsed.get("confidence_score", 0.0)),
                    verified=True,
                    data_sources=["website", "perplexity", "ai_analysis"]
                )
            except:
                pass
        
        # Fallback: parse text response
        return CompanyProfile(
            company_name=company_name,
            industry="Analysis Required",
            business_model="Unknown",
            description=ai_result[:200] if ai_result else "Unable to analyze",
            confidence_score=0.3,
            verified=False,
            data_sources=["ai_analysis"]
        )
        
    except Exception as e:
        print(f"Error in AI analysis: {e}")
        return CompanyProfile(
            company_name=company_name,
            industry="Unknown",
            business_model="Unknown", 
            description="Verification failed",
            confidence_score=0.0,
            verified=False,
            data_sources=[]
        )

@app.get("/api/debug-ai")
async def debug_ai_providers():
    """Debug endpoint to check AI provider status and test connections"""
    try:
        debug_info = {
            "timestamp": datetime.now().isoformat(),
            "ai_keys_detected": {
                "claude": bool(CLAUDE_API_KEY),
                "openai": bool(OPENAI_API_KEY), 
                "gemini": bool(GEMINI_API_KEY),
                "perplexity": bool(PERPLEXITY_API_KEY)
            },
            "ai_enabled": bool(CLAUDE_API_KEY or OPENAI_API_KEY or GEMINI_API_KEY or PERPLEXITY_API_KEY),
            "test_results": {}
        }
        
        # Test a simple prompt with each available provider
        test_prompt = "Reply with just 'OK' if this API call works."
        
        # Test Claude
        if CLAUDE_API_KEY:
            try:
                claude_result = await call_claude_api(test_prompt, "You are a test assistant.")
                debug_info["test_results"]["claude"] = {"status": "success", "response": claude_result[:50]}
            except Exception as e:
                debug_info["test_results"]["claude"] = {"status": "error", "error": str(e)}
        
        # Test OpenAI
        if OPENAI_API_KEY:
            try:
                openai_result = await call_openai_api(test_prompt, "You are a test assistant.")
                debug_info["test_results"]["openai"] = {"status": "success", "response": openai_result[:50]}
            except Exception as e:
                debug_info["test_results"]["openai"] = {"status": "error", "error": str(e)}
        
        # Test Gemini
        if GEMINI_API_KEY:
            try:
                gemini_result = await call_gemini_api(test_prompt, "You are a test assistant.")
                debug_info["test_results"]["gemini"] = {"status": "success", "response": gemini_result[:50]}
            except Exception as e:
                debug_info["test_results"]["gemini"] = {"status": "error", "error": str(e)}
        
        # Test Perplexity
        if PERPLEXITY_API_KEY:
            try:
                perplexity_result = await call_perplexity_api(test_prompt, "You are a test assistant.")
                debug_info["test_results"]["perplexity"] = {"status": "success", "response": perplexity_result[:50]}
            except Exception as e:
                debug_info["test_results"]["perplexity"] = {"status": "error", "error": str(e)}
        
        # Add key length info (first 10 chars for security)
        debug_info["key_previews"] = {}
        if CLAUDE_API_KEY:
            debug_info["key_previews"]["claude"] = CLAUDE_API_KEY[:10] + "..."
        if OPENAI_API_KEY:
            debug_info["key_previews"]["openai"] = OPENAI_API_KEY[:10] + "..."
        if GEMINI_API_KEY:
            debug_info["key_previews"]["gemini"] = GEMINI_API_KEY[:10] + "..."
        if PERPLEXITY_API_KEY:
            debug_info["key_previews"]["perplexity"] = PERPLEXITY_API_KEY[:10] + "..."
        
        return debug_info
        
    except Exception as e:
        return {
            "status": "error",
            "message": f"Debug endpoint error: {str(e)}",
            "ai_keys_detected": {
                "claude": bool(CLAUDE_API_KEY),
                "openai": bool(OPENAI_API_KEY),
                "gemini": bool(GEMINI_API_KEY),
                "perplexity": bool(PERPLEXITY_API_KEY)
            }
        }

@app.get("/api/test-keys")
async def test_api_keys():
    """Direct API key testing endpoint"""
    results = {}
    
    # Test Claude API with minimal request
    if CLAUDE_API_KEY:
        try:
            headers = {
                "Content-Type": "application/json",
                "x-api-key": CLAUDE_API_KEY,
                "anthropic-version": "2023-06-01"
            }
            data = {
                "model": "claude-3-5-sonnet-20241022",
                "max_tokens": 10,
                "messages": [{"role": "user", "content": "Say OK"}]
            }
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post("https://api.anthropic.com/v1/messages", headers=headers, json=data)
                if response.status_code == 200:
                    result = response.json()
                    results["claude"] = {"status": "working", "response": result.get("content", [{}])[0].get("text", "OK")}
                else:
                    results["claude"] = {"status": "failed", "code": response.status_code, "error": response.text[:200]}
        except Exception as e:
            results["claude"] = {"status": "error", "error": str(e)}
    else:
        results["claude"] = {"status": "no_key"}
    
    # Test OpenAI API with minimal request  
    if OPENAI_API_KEY:
        try:
            headers = {
                "Content-Type": "application/json",
                "Authorization": f"Bearer {OPENAI_API_KEY}"
            }
            data = {
                "model": "gpt-4",
                "max_tokens": 10,
                "messages": [{"role": "user", "content": "Say OK"}]
            }
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post("https://api.openai.com/v1/chat/completions", headers=headers, json=data)
                if response.status_code == 200:
                    result = response.json()
                    results["openai"] = {"status": "working", "response": result["choices"][0]["message"]["content"]}
                else:
                    results["openai"] = {"status": "failed", "code": response.status_code, "error": response.text[:200]}
        except Exception as e:
            results["openai"] = {"status": "error", "error": str(e)}
    else:
        results["openai"] = {"status": "no_key"}
    
    return {
        "test_results": results,
        "key_formats": {
            "claude_key_prefix": CLAUDE_API_KEY[:15] + "..." if CLAUDE_API_KEY else "None",
            "openai_key_prefix": OPENAI_API_KEY[:15] + "..." if OPENAI_API_KEY else "None"
        },
        "timestamp": datetime.now().isoformat()
    }

@app.post("/api/company/verify", response_model=CompanyProfile)
async def verify_company(request: CompanyVerificationRequest):
    """
    Comprehensive company verification using multiple data sources
    
    This endpoint:
    1. Scrapes company website content
    2. Uses Perplexity for real-time web research
    3. Analyzes all data with AI for accurate classification
    4. Returns verified company profile with confidence score
    """
    
    try:
        website_content = ""
        website_url = request.website_url
        
        # If no website provided, try to construct from domain or company name
        if not website_url and request.domain:
            website_url = f"https://{request.domain}"
        elif not website_url:
            # Try common patterns
            domain_guess = request.company_name.lower().replace(" ", "").replace("inc", "").replace("ltd", "")
            website_url = f"https://{domain_guess}.com"
        
        # Step 1: Scrape and analyze website content
        website_data = {}
        if website_url:
            website_data = await scrape_and_analyze_website(website_url)
        
        # Step 2: Get real-time data from Perplexity
        perplexity_data = await verify_company_with_perplexity(request.company_name, website_url)
        
        # Step 3: Analyze with AI for accurate classification
        company_profile = await analyze_company_with_ai(
            request.company_name,
            website_data,
            perplexity_data.get("data", "")
        )
        
        # Set website URL in profile
        if website_url:
            company_profile.website = website_url
        
        return company_profile
        
    except Exception as e:
        print(f"Error in company verification: {e}")
        # Return minimal profile with error indication
        return CompanyProfile(
            company_name=request.company_name,
            industry="Verification Failed",
            business_model="Unknown",
            description=f"Unable to verify company: {str(e)}",
            confidence_score=0.0,
            verified=False,
            data_sources=[]
        )

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)
