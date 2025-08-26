#!/usr/bin/env python3
"""
🚀 PROSPERA AI FULLSTACK v4.2.0 - FORCE RAILWAY BUILD
"""

import os
import json
import asyncio
import re
import sqlite3
import uuid
from datetime import datetime, timedelta
from typing import List, Optional, Dict, Any
from dataclasses import dataclass
from urllib.parse import urlparse

import requests
import httpx
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from dotenv import load_dotenv
from bs4 import BeautifulSoup
from pathlib import Path

# Load environment variables
load_dotenv()

# Force build marker
BUILD_VERSION = "4.2.0-FULLSTACK-FORCE-BUILD"
print(f"🚀 Starting Prospera AI {BUILD_VERSION}")
print(f"⚡ Force rebuild timestamp: {datetime.now().isoformat()}")

# ===============================
# SECURE LLM API PROXY SYSTEM
# ===============================

class LLMProxyManager:
    """Secure proxy for all LLM API calls - API keys ONLY on backend"""
    
    @staticmethod
    def get_api_key(provider: str) -> Optional[str]:
        """Get API key for provider from environment variables"""
        key_mapping = {
            'openai': os.getenv('OPENAI_API_KEY'),
            'claude': os.getenv('CLAUDE_API_KEY') or os.getenv('ANTHROPIC_API_KEY'),
            'gemini': os.getenv('GEMINI_API_KEY'),
            'perplexity': os.getenv('PERPLEXITY_API_KEY')
        }
        return key_mapping.get(provider)
    
    @staticmethod
    def validate_api_key(provider: str, api_key: Optional[str]) -> bool:
        """Validate API key format"""
        if not api_key:
            return False
            
        validation_rules = {
            'openai': lambda k: k.startswith('sk-proj-') or k.startswith('sk-'),
            'claude': lambda k: k.startswith('sk-ant-api'),
            'gemini': lambda k: len(k) > 20,
            'perplexity': lambda k: k.startswith('pplx-')
        }
        
        validator = validation_rules.get(provider)
        return validator(api_key) if validator else False
    
    @staticmethod
    async def call_openai(message: str, api_key: str, model: str = 'gpt-4') -> dict:
        """Call OpenAI API"""
        async with httpx.AsyncClient() as client:
            response = await client.post(
                'https://api.openai.com/v1/chat/completions',
                headers={
                    'Authorization': f'Bearer {api_key}',
                    'Content-Type': 'application/json'
                },
                json={
                    'model': model,
                    'messages': [{'role': 'user', 'content': message}],
                    'max_tokens': 1000,
                    'temperature': 0.7
                }
            )
            
            if response.status_code != 200:
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"OpenAI API error: {response.status_code} - {response.text}"
                )
            
            return response.json()
    
    @staticmethod
    async def call_claude(message: str, api_key: str, model: str = 'claude-3-5-sonnet-20241022') -> dict:
        """Call Claude API"""
        async with httpx.AsyncClient() as client:
            response = await client.post(
                'https://api.anthropic.com/v1/messages',
                headers={
                    'x-api-key': api_key,
                    'Content-Type': 'application/json',
                    'anthropic-version': '2023-06-01'
                },
                json={
                    'model': model,
                    'max_tokens': 1000,
                    'messages': [{'role': 'user', 'content': message}]
                }
            )
            
            if response.status_code != 200:
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"Claude API error: {response.status_code} - {response.text}"
                )
            
            return response.json()
    
    @staticmethod
    async def call_gemini(message: str, api_key: str) -> dict:
        """Call Gemini API"""
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={api_key}',
                headers={'Content-Type': 'application/json'},
                json={
                    'contents': [{'parts': [{'text': message}]}],
                    'generationConfig': {
                        'maxOutputTokens': 1000,
                        'temperature': 0.7
                    }
                }
            )
            
            if response.status_code != 200:
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"Gemini API error: {response.status_code} - {response.text}"
                )
            
            return response.json()
    
    @staticmethod
    async def call_perplexity(message: str, api_key: str, model: str = 'llama-3.1-sonar-small-128k-online') -> dict:
        """Call Perplexity API"""
        async with httpx.AsyncClient() as client:
            response = await client.post(
                'https://api.perplexity.ai/chat/completions',
                headers={
                    'Authorization': f'Bearer {api_key}',
                    'Content-Type': 'application/json'
                },
                json={
                    'model': model,
                    'messages': [{'role': 'user', 'content': message}],
                    'max_tokens': 1000,
                    'temperature': 0.7
                }
            )
            
            if response.status_code != 200:
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"Perplexity API error: {response.status_code} - {response.text}"
                )
            
            return response.json()
    
    @staticmethod
    def extract_response_text(provider: str, api_response: dict) -> str:
        """Extract response text from different provider formats"""
        try:
            extractors = {
                'openai': lambda r: r.get('choices', [{}])[0].get('message', {}).get('content', 'No response'),
                'claude': lambda r: r.get('content', [{}])[0].get('text', 'No response'),
                'gemini': lambda r: r.get('candidates', [{}])[0].get('content', {}).get('parts', [{}])[0].get('text', 'No response'),
                'perplexity': lambda r: r.get('choices', [{}])[0].get('message', {}).get('content', 'No response')
            }
            
            extractor = extractors.get(provider)
            return extractor(api_response) if extractor else 'Unknown provider response format'
            
        except Exception as e:
            return f"Error parsing {provider} response: {str(e)}"

# Pydantic models for LLM proxy
class LLMRequest(BaseModel):
    message: str
    provider: str
    model: Optional[str] = None
    max_tokens: Optional[int] = 1000

class LLMResponse(BaseModel):
    success: bool
    response: Optional[str] = None
    error: Optional[str] = None
    provider: str
    usage: Optional[dict] = None

# Database Setup for Goal Storage with Supporting Data
DATABASE_PATH = "prospera_tokens.db"

def init_goal_database():
    """Initialize database tables for goal storage with supporting data"""
    conn = sqlite3.connect(DATABASE_PATH)
    cursor = conn.cursor()
    
    # Create business_goals table with supporting data columns
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS business_goals (
            id TEXT PRIMARY KEY,
            company_url TEXT NOT NULL,
            company_domain TEXT NOT NULL,
            goal_text TEXT NOT NULL,
            goal_category TEXT DEFAULT 'general',
            goal_type TEXT DEFAULT 'general',
            supporting_data TEXT DEFAULT '{}',
            matching_criteria TEXT DEFAULT '{}',
            is_active BOOLEAN DEFAULT 1,
            is_searchable BOOLEAN DEFAULT 0,
            usage_count INTEGER DEFAULT 0,
            last_used_at TIMESTAMP,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    # Create goal_usage_log table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS goal_usage_log (
            id TEXT PRIMARY KEY,
            goal_id TEXT,
            used_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            analysis_session_id TEXT,
            FOREIGN KEY (goal_id) REFERENCES business_goals (id)
        )
    """)
    
    # Create indexes for better performance
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_company_domain ON business_goals(company_domain)")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_company_url ON business_goals(company_url)")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_created_at ON business_goals(created_at)")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_goal_id ON goal_usage_log(goal_id)")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_goal_type ON business_goals(goal_type)")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_goals_searchable ON business_goals(is_searchable)")
    
    conn.commit()
    conn.close()
    print("✅ Goal storage database with supporting data initialized")

class GoalTypeDetector:
    """Detects goal types and generates smart forms"""
    
    @staticmethod
    def detect_goal_type(goal_text: str) -> str:
        """Detect goal type from text"""
        text = goal_text.lower()
        
        patterns = {
            'distribution': ['distributor', 'distribute', 'retail', 'reseller', 'channel', 'sell products'],
            'partnership': ['partner', 'alliance', 'collaborate', 'joint venture', 'strategic partner'],
            'expansion': ['expand', 'new market', 'international', 'geographic', 'scale up'],
            'sales': ['increase sales', 'grow revenue', 'more customers', 'sales growth', 'boost sales'],
            'funding': ['funding', 'investment', 'capital', 'investor', 'raise money'],
            'hiring': ['hire', 'recruit', 'talent', 'team', 'employees', 'staff'],
            'marketing': ['marketing', 'promotion', 'brand awareness', 'advertising', 'visibility'],
            'product': ['product development', 'new product', 'innovation', 'launch', 'features']
        }
        
        scores = {}
        for goal_type, keywords in patterns.items():
            score = sum(1 for keyword in keywords if keyword in text)
            scores[goal_type] = score
        
        max_type = max(scores, key=scores.get)
        return max_type if scores[max_type] > 0 else 'general'
    
    @staticmethod
    def get_smart_questions(goal_type: str) -> List[Dict[str, Any]]:
        """Get smart questions based on goal type"""
        question_sets = {
            'distribution': [
                {
                    'field': 'targetMarkets',
                    'label': 'Which markets are you targeting?',
                    'type': 'multiselect',
                    'options': ['North America', 'Europe', 'Asia', 'Latin America', 'Middle East', 'Africa', 'Oceania'],
                    'required': True
                },
                {
                    'field': 'productType',
                    'label': 'What products need distribution?',
                    'type': 'text',
                    'placeholder': 'e.g., Luxury leather shoes',
                    'required': True
                },
                {
                    'field': 'distributorType',
                    'label': 'What type of distributor do you prefer?',
                    'type': 'select',
                    'options': ['Exclusive', 'Non-exclusive', 'Regional', 'Online only', 'Retail chains'],
                    'required': False
                }
            ],
            'partnership': [
                {
                    'field': 'partnershipType',
                    'label': 'What type of partnership?',
                    'type': 'multiselect',
                    'options': ['Strategic Alliance', 'Joint Venture', 'Reseller Agreement', 'Technology Partnership', 'Marketing Partnership'],
                    'required': True
                },
                {
                    'field': 'partnerSize',
                    'label': 'Preferred partner company size?',
                    'type': 'select',
                    'options': ['Startup (1-10)', 'Small (11-50)', 'Medium (51-200)', 'Large (200+)', 'Any size'],
                    'required': False
                },
                {
                    'field': 'partnerLocation',
                    'label': 'Geographic preference for partners?',
                    'type': 'multiselect',
                    'options': ['Local/Regional', 'National', 'International', 'Specific countries'],
                    'required': False
                }
            ],
            'sales': [
                {
                    'field': 'salesTarget',
                    'label': 'What is your sales increase target?',
                    'type': 'select',
                    'options': ['10-25%', '25-50%', '50-100%', '100%+', 'Double revenue'],
                    'required': True
                },
                {
                    'field': 'customerType',
                    'label': 'Target customer type?',
                    'type': 'multiselect',
                    'options': ['B2B', 'B2C', 'Enterprise', 'SMB', 'Consumers', 'Government'],
                    'required': True
                },
                {
                    'field': 'salesChannels',
                    'label': 'Preferred sales channels?',
                    'type': 'multiselect',
                    'options': ['Online', 'Retail stores', 'Direct sales', 'Partners', 'Distributors', 'Marketplaces'],
                    'required': False
                }
            ],
            'expansion': [
                {
                    'field': 'expansionType',
                    'label': 'Type of expansion?',
                    'type': 'multiselect',
                    'options': ['Geographic', 'Product line', 'Market segment', 'Distribution channels', 'International'],
                    'required': True
                },
                {
                    'field': 'targetRegions',
                    'label': 'Target regions for expansion?',
                    'type': 'multiselect',
                    'options': ['North America', 'Europe', 'Asia-Pacific', 'Latin America', 'Middle East', 'Africa'],
                    'required': False
                }
            ],
            'general': [
                {
                    'field': 'businessPriority',
                    'label': 'What is your main business priority?',
                    'type': 'select',
                    'options': ['Growth', 'Efficiency', 'Innovation', 'Market share', 'Profitability'],
                    'required': True
                },
                {
                    'field': 'challengeArea',
                    'label': 'Main challenge area?',
                    'type': 'select',
                    'options': ['Sales & Marketing', 'Operations', 'Technology', 'Finance', 'Human Resources'],
                    'required': False
                }
            ]
        }
        
        return question_sets.get(goal_type, question_sets['general'])
    
    @staticmethod
    def generate_matching_criteria(supporting_data: Dict[str, Any], goal_type: str) -> Dict[str, Any]:
        """Generate matching criteria from supporting data"""
        return {
            'seeking': {
                'type': supporting_data.get('partnershipType', []) or supporting_data.get('distributorType', []),
                'markets': supporting_data.get('targetMarkets', []) or supporting_data.get('partnerLocation', []),
                'size': [supporting_data.get('partnerSize', '')] if supporting_data.get('partnerSize') else [],
                'experience': supporting_data.get('requirements', '')
            },
            'offering': {
                'products': [supporting_data.get('productType', '')] if supporting_data.get('productType') else [],
                'services': [supporting_data.get('serviceType', '')] if supporting_data.get('serviceType') else [],
                'markets': supporting_data.get('geographicScope', []),
                'expertise': supporting_data.get('expertise', [])
            },
            'investment': {
                'range': supporting_data.get('budgetRange', 'negotiable'),
                'type': 'negotiable'
            },
            'timeline': {
                'start': supporting_data.get('timeline', ''),
                'duration': supporting_data.get('timeline', ''),
                'urgency': supporting_data.get('urgency', 'medium')
            }
        }

class GoalManager:
    """Enhanced goal manager with supporting data"""
    
    @staticmethod
    def extract_domain(url: str) -> str:
        """Extract domain from URL"""
        try:
            parsed = urlparse(url)
            return parsed.netloc.lower()
        except:
            return url.lower()
    
    @staticmethod
    def categorize_goal(goal_text: str) -> str:
        """Categorize goal based on keywords"""
        text = goal_text.lower()
        
        categories = {
            'sales': ['sales', 'revenue', 'customers', 'growth', 'increase', 'sell', 'profit'],
            'expansion': ['expand', 'new markets', 'international', 'regions', 'geographic', 'scale'],
            'partnerships': ['partners', 'distributors', 'alliances', 'collaborate', 'joint', 'distribution'],
            'efficiency': ['efficiency', 'optimize', 'streamline', 'reduce costs', 'improve', 'automate'],
            'marketing': ['marketing', 'brand', 'awareness', 'promotion', 'advertising', 'visibility'],
            'product': ['product', 'service', 'development', 'innovation', 'features', 'launch']
        }
        
        for category, keywords in categories.items():
            if any(keyword in text for keyword in keywords):
                return category
        
        return 'general'
    
    @staticmethod
    def save_goal(company_url: str, goal_text: str, save_for_reuse: bool = True) -> Dict[str, Any]:
        """Save a business goal to database"""
        conn = sqlite3.connect(DATABASE_PATH)
        cursor = conn.cursor()
        
        goal_id = str(uuid.uuid4())
        domain = GoalManager.extract_domain(company_url)
        category = GoalManager.categorize_goal(goal_text)
        goal_type = GoalTypeDetector.detect_goal_type(goal_text)
        
        cursor.execute("""
            INSERT INTO business_goals 
            (id, company_url, company_domain, goal_text, goal_category, goal_type, is_active)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (goal_id, company_url, domain, goal_text, category, goal_type, save_for_reuse))
        
        conn.commit()
        conn.close()
        
        return {
            'id': goal_id,
            'goalText': goal_text,
            'goalCategory': category,
            'goalType': goal_type,
            'usageCount': 0,
            'createdAt': datetime.now().isoformat(),
            'needsSupportingData': True
        }
    
    @staticmethod
    def update_supporting_data(goal_id: str, supporting_data: Dict[str, Any]) -> bool:
        """Update goal with supporting data"""
        conn = sqlite3.connect(DATABASE_PATH)
        cursor = conn.cursor()
        
        # Get goal type for matching criteria generation
        cursor.execute("SELECT goal_type FROM business_goals WHERE id = ?", (goal_id,))
        result = cursor.fetchone()
        if not result:
            conn.close()
            return False
            
        goal_type = result[0]
        
        # Generate matching criteria
        matching_criteria = GoalTypeDetector.generate_matching_criteria(supporting_data, goal_type)
        
        cursor.execute("""
            UPDATE business_goals 
            SET supporting_data = ?, 
                matching_criteria = ?,
                is_searchable = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        """, (
            json.dumps(supporting_data),
            json.dumps(matching_criteria),
            supporting_data.get('isSearchable', False),
            goal_id
        ))
        
        conn.commit()
        success = cursor.rowcount > 0
        conn.close()
        
        return success
    
    @staticmethod
    def get_goals_by_url(company_url: str) -> List[Dict[str, Any]]:
        """Retrieve goals for a specific company URL"""
        domain = GoalManager.extract_domain(company_url)
        
        conn = sqlite3.connect(DATABASE_PATH)
        cursor = conn.cursor()
        
        cursor.execute("""
            SELECT id, goal_text, goal_category, goal_type, supporting_data, usage_count, last_used_at, created_at, is_searchable
            FROM business_goals 
            WHERE company_domain = ? AND is_active = 1
            ORDER BY last_used_at DESC, created_at DESC
            LIMIT 10
        """, (domain,))
        
        goals = []
        for row in cursor.fetchall():
            supporting_data = json.loads(row[4]) if row[4] else {}
            goals.append({
                'id': row[0],
                'goalText': row[1],
                'goalCategory': row[2],
                'goalType': row[3],
                'supportingData': supporting_data,
                'usageCount': row[5] or 0,
                'lastUsedAt': row[6],
                'createdAt': row[7],
                'isSearchable': row[8],
                'needsSupportingData': len(supporting_data) == 0
            })
        
        conn.close()
        return goals
    
    @staticmethod
    def get_goal_by_id(goal_id: str) -> Optional[Dict[str, Any]]:
        """Get a specific goal by ID"""
        conn = sqlite3.connect(DATABASE_PATH)
        cursor = conn.cursor()
        
        cursor.execute("""
            SELECT id, goal_text, goal_category, goal_type, supporting_data, company_url, is_searchable, created_at
            FROM business_goals 
            WHERE id = ? AND is_active = 1
        """, (goal_id,))
        
        row = cursor.fetchone()
        conn.close()
        
        if not row:
            return None
            
        supporting_data = json.loads(row[4]) if row[4] else {}
        return {
            'id': row[0],
            'goalText': row[1],
            'goalCategory': row[2],
            'goalType': row[3],
            'supportingData': supporting_data,
            'companyUrl': row[5],
            'isSearchable': row[6],
            'createdAt': row[7],
            'needsSupportingData': len(supporting_data) == 0
        }
    
    @staticmethod
    def use_goal(goal_id: str) -> bool:
        """Log goal usage and increment counter"""
        conn = sqlite3.connect(DATABASE_PATH)
        cursor = conn.cursor()
        
        # Update usage count and timestamp
        cursor.execute("""
            UPDATE business_goals 
            SET usage_count = usage_count + 1, 
                last_used_at = CURRENT_TIMESTAMP,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        """, (goal_id,))
        
        # Log the usage
        log_id = str(uuid.uuid4())
        session_id = f"session_{int(datetime.now().timestamp())}"
        
        cursor.execute("""
            INSERT INTO goal_usage_log (id, goal_id, analysis_session_id)
            VALUES (?, ?, ?)
        """, (log_id, goal_id, session_id))
        
        conn.commit()
        success = cursor.rowcount > 0
        conn.close()
        
        return success
    
    @staticmethod
    def delete_goal(goal_id: str) -> bool:
        """Soft delete a goal"""
        conn = sqlite3.connect(DATABASE_PATH)
        cursor = conn.cursor()
        
        cursor.execute("""
            UPDATE business_goals 
            SET is_active = 0, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        """, (goal_id,))
        
        conn.commit()
        success = cursor.rowcount > 0
        conn.close()
        
        return success

# Smart Prompts System - Business Context Analysis
@dataclass
class BusinessContext:
    business_type: str = 'unknown'  # manufacturing, saas, retail, services
    industry: str = 'unknown'
    company_size: str = 'unknown'  # startup, sme, enterprise
    market_scope: str = 'unknown'  # local, national, global
    description: Optional[str] = None
    company_url: Optional[str] = None

@dataclass 
class UserGoal:
    primary: str = 'general'  # sales, expansion, partnerships, efficiency, competitive
    keywords: List[str] = None
    urgency: str = 'short-term'  # immediate, short-term, long-term
    specificity: str = 'broad'  # broad, focused, specific

class BusinessContextAnalyzer:
    """Analyzes user input and business context for smart prompt generation"""
    
    def __init__(self):
        # Business type detection patterns
        self.business_patterns = {
            'manufacturing': ['manufacture', 'factory', 'production', 'assembly', 'industrial', 'machinery', 'goods', 'physical products'],
            'saas': ['software', 'platform', 'app', 'cloud', 'API', 'dashboard', 'subscription', 'digital platform'],
            'retail': ['store', 'shop', 'e-commerce', 'retail', 'selling products', 'online store', 'marketplace'],
            'services': ['consulting', 'agency', 'professional services', 'advisory', 'service provider', 'freelance']
        }
        
        # Industry detection patterns
        self.industry_patterns = {
            'technology': ['tech', 'software', 'AI', 'machine learning', 'blockchain', 'cybersecurity'],
            'fashion': ['fashion', 'clothing', 'apparel', 'shoes', 'luxury', 'designer'],
            'food': ['food', 'restaurant', 'catering', 'beverage', 'culinary', 'dining'],
            'healthcare': ['health', 'medical', 'pharmaceutical', 'wellness', 'clinic'],
            'finance': ['financial', 'banking', 'insurance', 'investment', 'fintech'],
            'education': ['education', 'training', 'learning', 'course', 'academy', 'school']
        }
        
        # Company size indicators
        self.size_patterns = {
            'startup': ['startup', 'new business', 'just started', 'founding', 'early stage'],
            'sme': ['small business', 'medium business', 'family business', 'local business'],
            'enterprise': ['corporation', 'enterprise', 'multinational', 'large company', 'global company']
        }
        
        # Market scope indicators
        self.market_patterns = {
            'local': ['local', 'neighborhood', 'city', 'town', 'community'],
            'national': ['national', 'country', 'domestic', 'nationwide'],
            'global': ['global', 'international', 'worldwide', 'export', 'multinational']
        }
    
    async def analyze_context(self, user_input: str, company_url: Optional[str] = None) -> BusinessContext:
        """Analyze business context from user input and optional company URL"""
        context = BusinessContext(company_url=company_url)
        
        # Analyze from URL if provided
        if company_url:
            url_context = await self.analyze_from_url(company_url)
            context = self.merge_context(context, url_context)
        
        # Analyze user input
        input_context = self.analyze_user_input(user_input)
        context = self.merge_context(context, input_context)
        
        return context
    
    async def analyze_from_url(self, url: str) -> BusinessContext:
        """Extract business context from company website"""
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(url, timeout=10)
                if response.status_code == 200:
                    soup = BeautifulSoup(response.text, 'html.parser')
                    
                    # Extract text content
                    text_content = ' '.join([
                        soup.get_text(),
                        soup.find('title').get_text() if soup.find('title') else '',
                        ' '.join([meta.get('content', '') for meta in soup.find_all('meta') if meta.get('content')])
                    ]).lower()
                    
                    return BusinessContext(
                        business_type=self.detect_business_type(text_content),
                        industry=self.detect_industry(text_content),
                        company_size=self.detect_company_size(text_content),
                        market_scope=self.detect_market_scope(text_content),
                        description=text_content[:500]  # First 500 chars for context
                    )
        except Exception as e:
            print(f"URL analysis failed: {e}")
        
        return BusinessContext()
    
    def analyze_user_input(self, input_text: str) -> BusinessContext:
        """Extract business context from user input text"""
        text = input_text.lower()
        
        return BusinessContext(
            business_type=self.detect_business_type(text),
            industry=self.detect_industry(text),
            company_size=self.detect_company_size(text),
            market_scope=self.detect_market_scope(text)
        )
    
    def detect_business_type(self, text: str) -> str:
        """Detect business type from text content"""
        scores = {}
        for btype, patterns in self.business_patterns.items():
            score = sum(1 for pattern in patterns if pattern in text)
            scores[btype] = score
        
        max_type = max(scores, key=scores.get)
        return max_type if scores[max_type] > 0 else 'unknown'
    
    def detect_industry(self, text: str) -> str:
        """Detect industry from text content"""
        scores = {}
        for industry, patterns in self.industry_patterns.items():
            score = sum(1 for pattern in patterns if pattern in text)
            scores[industry] = score
        
        max_industry = max(scores, key=scores.get)
        return max_industry if scores[max_industry] > 0 else 'unknown'
    
    def detect_company_size(self, text: str) -> str:
        """Detect company size from text content"""
        for size, patterns in self.size_patterns.items():
            if any(pattern in text for pattern in patterns):
                return size
        return 'unknown'
    
    def detect_market_scope(self, text: str) -> str:
        """Detect market scope from text content"""
        for scope, patterns in self.market_patterns.items():
            if any(pattern in text for pattern in patterns):
                return scope
        return 'unknown'
    
    def merge_context(self, base: BusinessContext, new: BusinessContext) -> BusinessContext:
        """Merge two business contexts, prioritizing non-unknown values"""
        return BusinessContext(
            business_type=new.business_type if new.business_type != 'unknown' else base.business_type,
            industry=new.industry if new.industry != 'unknown' else base.industry,
            company_size=new.company_size if new.company_size != 'unknown' else base.company_size,
            market_scope=new.market_scope if new.market_scope != 'unknown' else base.market_scope,
            description=new.description or base.description,
            company_url=new.company_url or base.company_url
        )

class GoalClassifier:
    """Classifies user goals and intent for business analysis"""
    
    def __init__(self):
        self.goal_patterns = {
            'sales': ['increase sales', 'boost revenue', 'more customers', 'grow sales', 'revenue growth', 'customer acquisition'],
            'expansion': ['expand to', 'new markets', 'international', 'global', 'scale up', 'market expansion'],
            'partnerships': ['partnerships', 'distributors', 'alliances', 'collaborate', 'joint venture', 'strategic partners'],
            'efficiency': ['reduce costs', 'optimize', 'efficiency', 'streamline', 'improve processes', 'cost reduction'],
            'competitive': ['competitors', 'market position', 'competitive advantage', 'market share', 'competition']
        }
        
        self.urgency_patterns = {
            'immediate': ['urgent', 'asap', 'immediately', 'right now', 'quickly'],
            'short-term': ['soon', 'next quarter', 'this year', 'short term'],
            'long-term': ['long term', 'future', 'eventually', 'strategic']
        }
    
    def classify_goal(self, user_input: str, context: BusinessContext) -> UserGoal:
        """Classify user's primary business goal"""
        text = user_input.lower()
        keywords = self.extract_keywords(text)
        
        # Calculate goal scores
        goal_scores = {}
        for goal, patterns in self.goal_patterns.items():
            score = sum(1 for pattern in patterns if pattern in text)
            goal_scores[goal] = score
        
        primary_goal = max(goal_scores, key=goal_scores.get)
        if goal_scores[primary_goal] == 0:
            primary_goal = 'general'
        
        return UserGoal(
            primary=primary_goal,
            keywords=keywords,
            urgency=self.detect_urgency(text),
            specificity=self.detect_specificity(text)
        )
    
    def extract_keywords(self, text: str) -> List[str]:
        """Extract relevant business keywords"""
        # Remove common words and extract meaningful terms
        stop_words = {'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'i', 'my'}
        words = re.findall(r'\b\w+\b', text.lower())
        return [word for word in words if word not in stop_words and len(word) > 2]
    
    def detect_urgency(self, text: str) -> str:
        """Detect urgency level from text"""
        for urgency, patterns in self.urgency_patterns.items():
            if any(pattern in text for pattern in patterns):
                return urgency
        return 'short-term'
    
    def detect_specificity(self, text: str) -> str:
        """Detect how specific the request is"""
        if len(text.split()) > 20:
            return 'specific'
        elif len(text.split()) > 10:
            return 'focused'
        return 'broad'

class SmartPromptGenerator:
    """Generates optimized prompts for each LLM provider based on context and goals"""
    
    def __init__(self):
        self.context_analyzer = BusinessContextAnalyzer()
        self.goal_classifier = GoalClassifier()
    
    async def generate_smart_prompts(self, user_input: str, company_url: Optional[str] = None) -> Dict[str, Any]:
        """Generate optimized prompts for all LLM providers"""
        
        # Analyze context and goals
        context = await self.context_analyzer.analyze_context(user_input, company_url)
        goal = self.goal_classifier.classify_goal(user_input, context)
        
        # Generate provider-specific prompts
        providers = ['claude', 'openai', 'gemini', 'perplexity']
        smart_prompts = {}
        
        for provider in providers:
            smart_prompts[provider] = {
                'optimized_prompt': self.create_provider_prompt(user_input, context, goal, provider),
                'reasoning': self.explain_optimization(provider, context, goal),
                'focus_areas': self.get_focus_areas(provider, goal)
            }
        
        return {
            'context': context,
            'goal': goal,
            'prompts': smart_prompts
        }
    
    def create_provider_prompt(self, user_input: str, context: BusinessContext, goal: UserGoal, provider: str) -> str:
        """Create optimized prompt for specific LLM provider"""
        
        context_string = self.build_context_string(context)
        goal_string = self.build_goal_string(goal)
        
        prompt_generators = {
            'claude': self.optimize_for_claude,
            'openai': self.optimize_for_openai,
            'gemini': self.optimize_for_gemini,
            'perplexity': self.optimize_for_perplexity
        }
        
        return prompt_generators[provider](user_input, context_string, goal_string, context, goal)
    
    def optimize_for_claude(self, input_text: str, context: str, goal: str, ctx: BusinessContext, g: UserGoal) -> str:
        """Optimize prompt for Claude's strategic analysis capabilities"""
        return f"""You are a senior strategic business consultant with deep expertise in {ctx.industry} {ctx.business_type} businesses.

Business Context: {context}
Strategic Objective: {goal}
Client Question: {input_text}

Provide a comprehensive strategic analysis focusing on:

1. **Situation Analysis**: What are the underlying factors affecting this challenge?
2. **Strategic Options**: What are 3-4 strategic approaches they could take, with pros/cons?
3. **Risk Assessment**: What are the key risks and how can they be mitigated?
4. **Implementation Framework**: What would a phased implementation look like?
5. **Success Metrics**: How should they measure progress and success?
6. **Long-term Implications**: How does this fit into their broader business strategy?

Be thorough, analytical, and strategic. Consider both immediate tactics and long-term positioning. Focus on creating sustainable competitive advantages."""
    
    def optimize_for_openai(self, input_text: str, context: str, goal: str, ctx: BusinessContext, g: UserGoal) -> str:
        """Optimize prompt for OpenAI's creative problem-solving capabilities"""
        return f"""You are an innovative business strategist and creative problem solver specializing in {ctx.industry} {ctx.business_type} companies.

Business Profile: {context}
Challenge: {goal}
Specific Request: {input_text}

Generate creative and actionable solutions with:

1. **5 Innovative Approaches**: Creative strategies they might not have considered
2. **Quick Wins**: 3 things they can implement immediately (within 2 weeks)
3. **Implementation Playbook**: Step-by-step action plans for top 2 approaches
4. **Resource Requirements**: What they'll need (budget, people, tools, time)
5. **Creative Workarounds**: Solutions for common obstacles and constraints
6. **Growth Hacks**: Unconventional tactics specific to their business type

Focus on practical, implementable solutions with clear next steps. Be creative but realistic about what a {ctx.company_size} {ctx.business_type} business can achieve."""
    
    def optimize_for_gemini(self, input_text: str, context: str, goal: str, ctx: BusinessContext, g: UserGoal) -> str:
        """Optimize prompt for Gemini's data-driven analysis capabilities"""
        return f"""You are a data-driven business analyst and market researcher specializing in {ctx.industry} sector analysis.

Company Profile: {context}
Analysis Goal: {goal}
Research Question: {input_text}

Provide comprehensive data-driven insights including:

1. **Market Size & Opportunity**: Quantify the market opportunity and growth potential
2. **Industry Benchmarks**: Key performance metrics and industry standards
3. **Competitive Landscape**: Market share data, competitor analysis, positioning
4. **Financial Projections**: ROI estimates, revenue impact, cost-benefit analysis
5. **Performance Metrics**: KPIs they should track and target benchmarks
6. **Market Trends**: Data-supported trends affecting their industry and business model

Support all recommendations with specific data points, statistics, and quantifiable outcomes. Include market research sources and cite relevant industry reports where applicable."""
    
    def optimize_for_perplexity(self, input_text: str, context: str, goal: str, ctx: BusinessContext, g: UserGoal) -> str:
        """Optimize prompt for Perplexity's current market intelligence capabilities"""
        return f"""Research the latest market conditions and current trends for {ctx.industry} {ctx.business_type} businesses.

Company Type: {context}
Research Focus: {goal}
Specific Interest: {input_text}

Provide up-to-date market intelligence covering:

1. **Latest Industry Developments**: Recent news, changes, and market shifts (last 6 months)
2. **Current Market Conditions**: What's happening right now in their industry
3. **Emerging Opportunities**: New trends and opportunities they should be aware of
4. **Recent Success Stories**: Examples of similar companies achieving this goal recently
5. **Regulatory/Market Changes**: Recent policy changes or market developments
6. **Competitive Intelligence**: Recent moves by competitors and market leaders

Focus on current, actionable market intelligence with specific examples, recent data, and real-world case studies. Prioritize information from the last 6-12 months."""
    
    def build_context_string(self, context: BusinessContext) -> str:
        """Build human-readable context string"""
        parts = []
        if context.business_type != 'unknown':
            parts.append(f"Business Type: {context.business_type}")
        if context.industry != 'unknown':
            parts.append(f"Industry: {context.industry}")
        if context.company_size != 'unknown':
            parts.append(f"Company Size: {context.company_size}")
        if context.market_scope != 'unknown':
            parts.append(f"Market Scope: {context.market_scope}")
        
        return " | ".join(parts) if parts else "General Business"
    
    def build_goal_string(self, goal: UserGoal) -> str:
        """Build human-readable goal string"""
        goal_names = {
            'sales': 'Sales Growth & Revenue Increase',
            'expansion': 'Market Expansion & Scaling',
            'partnerships': 'Partnership Development',
            'efficiency': 'Operational Efficiency',
            'competitive': 'Competitive Analysis',
            'general': 'General Business Analysis'
        }
        return goal_names.get(goal.primary, 'General Business Analysis')
    
    def explain_optimization(self, provider: str, context: BusinessContext, goal: UserGoal) -> str:
        """Explain why prompt was optimized for this provider"""
        explanations = {
            'claude': f"Optimized for strategic analysis and comprehensive business planning, focusing on {goal.primary} strategy for {context.business_type} businesses",
            'openai': f"Optimized for creative solutions and actionable implementation steps, generating innovative approaches to {goal.primary} challenges",
            'gemini': f"Optimized for data-driven insights and market research, providing quantitative analysis for {goal.primary} in {context.industry}",
            'perplexity': f"Optimized for current market intelligence and trends, researching latest developments in {goal.primary} for {context.industry}"
        }
        return explanations[provider]
    
    def get_focus_areas(self, provider: str, goal: UserGoal) -> List[str]:
        """Get focus areas for each provider"""
        focus_map = {
            'claude': ['Strategic Planning', 'Risk Analysis', 'Implementation Framework'],
            'openai': ['Creative Solutions', 'Action Plans', 'Quick Wins'],
            'gemini': ['Market Data', 'Performance Metrics', 'ROI Analysis'],
            'perplexity': ['Market Trends', 'Current Conditions', 'Recent Examples']
        }
        return focus_map[provider]

# REAL AI API Configuration from Railway Environment
class AIProviderConfig:
    def __init__(self):
        self.claude_api_key = os.getenv("ANTHROPIC_API_KEY") or os.getenv("CLAUDE_API_KEY")
        self.openai_api_key = os.getenv("OPENAI_API_KEY") 
        self.gemini_api_key = os.getenv("GEMINI_API_KEY")
        self.perplexity_api_key = os.getenv("PERPLEXITY_API_KEY")
        
        # API endpoints
        self.claude_url = "https://api.anthropic.com/v1/messages"
        self.openai_url = "https://api.openai.com/v1/chat/completions"
        self.gemini_url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={self.gemini_api_key}"
        self.perplexity_url = "https://api.perplexity.ai/chat/completions"
        
        # Provider availability
        self.available_providers = []
        if self.claude_api_key:
            self.available_providers.append("claude")
            print("✅ Claude API key detected")
        if self.openai_api_key:
            self.available_providers.append("openai")
            print("✅ OpenAI API key detected")
        if self.gemini_api_key:
            self.available_providers.append("gemini")
            print("✅ Gemini API key detected")
        if self.perplexity_api_key:
            self.available_providers.append("perplexity")
            print("✅ Perplexity API key detected")
            
        print(f"🚀 Available AI providers: {', '.join(self.available_providers)}")

# Real AI Client for multi-LLM responses
class RealAIClient:
    def __init__(self, config: AIProviderConfig):
        self.config = config
        
    async def call_provider(self, provider: str, message: str) -> dict:
        """Call specific AI provider with real API"""
        try:
            if provider == "claude":
                return await self._call_claude_api(message)
            elif provider == "openai":
                return await self._call_openai_api(message)
            elif provider == "gemini":
                return await self._call_gemini_api(message)
            elif provider == "perplexity":
                return await self._call_perplexity_api(message)
            else:
                return {"success": False, "error": "Provider not supported"}
        except Exception as e:
            return {"success": False, "error": str(e)}
    
    async def _call_claude_api(self, message: str) -> dict:
        """Real Claude API call"""
        if not self.config.claude_api_key:
            return {"success": False, "error": "Claude API key not configured"}
            
        async with httpx.AsyncClient() as client:
            headers = {
                "x-api-key": self.config.claude_api_key,
                "Content-Type": "application/json",
                "anthropic-version": "2023-06-01"
            }
            payload = {
                "model": "claude-3-haiku-20240307",
                "max_tokens": 1000,
                "messages": [{"role": "user", "content": message}]
            }
            
            response = await client.post(self.config.claude_url, headers=headers, json=payload)
            
            if response.status_code == 200:
                result = response.json()
                return {
                    "success": True,
                    "response": result["content"][0]["text"],
                    "provider": "claude"
                }
            else:
                return {
                    "success": False,
                    "error": f"Claude API error: {response.status_code} - {response.text}"
                }
    
    async def _call_openai_api(self, message: str) -> dict:
        """Real OpenAI API call"""
        if not self.config.openai_api_key:
            return {"success": False, "error": "OpenAI API key not configured"}
            
        async with httpx.AsyncClient() as client:
            headers = {
                "Authorization": f"Bearer {self.config.openai_api_key}",
                "Content-Type": "application/json"
            }
            payload = {
                "model": "gpt-4",
                "messages": [{"role": "user", "content": message}],
                "max_tokens": 1000
            }
            
            response = await client.post(self.config.openai_url, headers=headers, json=payload)
            
            if response.status_code == 200:
                result = response.json()
                return {
                    "success": True,
                    "response": result["choices"][0]["message"]["content"],
                    "provider": "openai"
                }
            else:
                return {
                    "success": False,
                    "error": f"OpenAI API error: {response.status_code} - {response.text}"
                }
    
    async def _call_gemini_api(self, message: str) -> dict:
        """Real Gemini API call"""
        if not self.config.gemini_api_key:
            return {"success": False, "error": "Gemini API key not configured"}
            
        async with httpx.AsyncClient() as client:
            headers = {"Content-Type": "application/json"}
            payload = {
                "contents": [{"parts": [{"text": message}]}]
            }
            
            response = await client.post(self.config.gemini_url, headers=headers, json=payload)
            
            if response.status_code == 200:
                result = response.json()
                return {
                    "success": True,
                    "response": result["candidates"][0]["content"]["parts"][0]["text"],
                    "provider": "gemini"
                }
            else:
                return {
                    "success": False,
                    "error": f"Gemini API error: {response.status_code} - {response.text}"
                }
    
    async def _call_perplexity_api(self, message: str) -> dict:
        """Real Perplexity API call"""
        if not self.config.perplexity_api_key:
            return {"success": False, "error": "Perplexity API key not configured"}
            
        async with httpx.AsyncClient() as client:
            headers = {
                "Authorization": f"Bearer {self.config.perplexity_api_key}",
                "Content-Type": "application/json"
            }
            payload = {
                "model": "llama-3.1-sonar-small-128k-online",
                "messages": [{"role": "user", "content": message}],
                "max_tokens": 1000
            }
            
            response = await client.post(self.config.perplexity_url, headers=headers, json=payload)
            
            if response.status_code == 200:
                result = response.json()
                return {
                    "success": True,
                    "response": result["choices"][0]["message"]["content"],
                    "provider": "perplexity"
                }
            else:
                return {
                    "success": False,
                    "error": f"Perplexity API error: {response.status_code} - {response.text}"
                }

# Initialize database and AI components
init_goal_database()
ai_config = AIProviderConfig()
ai_client = RealAIClient(ai_config)
smart_prompt_generator = SmartPromptGenerator()

app = FastAPI(
    title="Prospera AI API",
    description="Smart AI-powered Business Intelligence Platform with Advanced Goal Storage",
    version="4.3.0-FIXED-BUILD"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Basic setup - no complex frontend serving

# ===============================
# FULLSTACK FRONTEND SERVING  
# ===============================

# Serve frontend static files for fullstack Railway deployment
frontend_path = Path("frontend/out")
if frontend_path.exists():
    print(f"✅ Frontend found at: {frontend_path}")
    app.mount("/_next/static", StaticFiles(directory="frontend/out/static"), name="next_static")
    app.mount("/static", StaticFiles(directory="frontend/out/static"), name="static")
else:
    print(f"⚠️ Frontend not found at: {frontend_path} - API-only mode")

# Request/Response models
class ChatRequest(BaseModel):
    message: str
    provider: Optional[str] = None
    company_url: Optional[str] = None
    goal_text: Optional[str] = None
    context: Optional[str] = None

class SmartAnalysisRequest(BaseModel):
    message: str
    company_url: Optional[str] = None
    providers: Optional[List[str]] = None

class BusinessAnalysisRequest(BaseModel):
    url: str
    analysis_type: str = "comprehensive"

class GoalRequest(BaseModel):
    company_url: str
    goal_text: str
    save_for_reuse: bool = True

class GoalUseRequest(BaseModel):
    goal_id: str

class SupportingDataRequest(BaseModel):
    supporting_data: Dict[str, Any]

# API Routes - MUST be defined BEFORE catch-all routes
@app.get("/health")
async def health_check():
    """Health check endpoint for Railway deployment"""
    return {
        "status": "healthy",
        "service": "prospera-ai-backend",
        "version": "6.0.0-SUPPORTING-DATA",
        "available_providers": ai_config.available_providers,
        "features": ["smart_prompts", "context_analysis", "goal_classification", "goal_storage", "supporting_data"],
        "timestamp": datetime.now().isoformat()
    }

@app.get("/ping")
async def ping():
    return {"message": "pong", "timestamp": datetime.now().isoformat()}

@app.get("/api/test-simple")
async def test_simple():
    """Super simple test endpoint to verify frontend-backend connection"""
    return {
        "success": True,
        "message": "Frontend-backend connection works!",
        "timestamp": datetime.now().isoformat(),
        "test": "simple-connection"
    }

@app.get("/api/status")
async def api_status():
    return {
        "message": "Prospera AI Supporting Data - WORKING!",
        "status": "success", 
        "version": "6.0.0-SUPPORTING-DATA",
        "frontend": "integrated",
        "backend": "active",
        "ai_enabled": len(ai_config.available_providers) > 0,
        "available_providers": ai_config.available_providers,
        "smart_features": ["context_analysis", "goal_classification", "prompt_optimization", "goal_storage", "supporting_data"],
        "database": "sqlite_enabled",
        "scraping_enabled": True
    }

@app.get("/api/providers")
async def get_providers():
    """Get available AI providers"""
    return {
        "available_providers": ai_config.available_providers,
        "total_count": len(ai_config.available_providers)
    }

# Enhanced Goal Storage API Endpoints
@app.get("/api/goals")
async def get_goals(url: str):
    """Retrieve saved goals for a company URL"""
    if not url:
        raise HTTPException(status_code=400, detail="URL parameter required")
    
    try:
        goals = GoalManager.get_goals_by_url(url)
        return {
            "success": True,
            "goals": goals,
            "count": len(goals)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve goals: {str(e)}")

@app.get("/api/goals/{goal_id}")
async def get_goal(goal_id: str):
    """Get a specific goal by ID"""
    try:
        goal = GoalManager.get_goal_by_id(goal_id)
        if not goal:
            raise HTTPException(status_code=404, detail="Goal not found")
            
        return {
            "success": True,
            "goal": goal
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve goal: {str(e)}")

@app.get("/api/goals/{goal_id}/smart-questions")
async def get_smart_questions(goal_id: str):
    """Get smart questions for a goal based on its type"""
    try:
        goal = GoalManager.get_goal_by_id(goal_id)
        if not goal:
            raise HTTPException(status_code=404, detail="Goal not found")
        
        goal_type = goal.get('goalType', 'general')
        questions = GoalTypeDetector.get_smart_questions(goal_type)
        
        # Add common questions for all goal types
        common_questions = [
            {
                'field': 'companySize',
                'label': 'Company size?',
                'type': 'select',
                'options': ['1-10 employees', '11-50 employees', '51-200 employees', '200+ employees'],
                'required': False
            },
            {
                'field': 'budgetRange',
                'label': 'Budget range?',
                'type': 'select',
                'options': ['Under $10K', '$10K-50K', '$50K-200K', '$200K-1M', '$1M+', 'To be determined'],
                'required': False
            },
            {
                'field': 'timeline',
                'label': 'Timeline for achieving this goal?',
                'type': 'select',
                'options': ['1-3 months', '3-6 months', '6-12 months', '1-2 years', '2+ years'],
                'required': True
            },
            {
                'field': 'requirements',
                'label': 'Additional requirements or preferences',
                'type': 'textarea',
                'placeholder': 'Any specific requirements, preferences, or constraints...',
                'required': False
            },
            {
                'field': 'urgency',
                'label': 'How urgent is this goal?',
                'type': 'select',
                'options': ['Low - can wait', 'Medium - important', 'High - urgent'],
                'required': False
            },
            {
                'field': 'isSearchable',
                'label': 'Make this searchable for opportunity matching?',
                'type': 'checkbox',
                'description': 'Allow other businesses to find and connect with you based on complementary goals',
                'required': False
            }
        ]
        
        return {
            "success": True,
            "goal": goal,
            "questions": questions + common_questions,
            "goalType": goal_type
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get smart questions: {str(e)}")

@app.post("/api/goals")
async def save_goal(request: GoalRequest):
    """Save a new business goal"""
    try:
        goal = GoalManager.save_goal(
            request.company_url,
            request.goal_text,
            request.save_for_reuse
        )
        
        return {
            "success": True,
            "goal": goal,
            "message": "Goal saved successfully"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save goal: {str(e)}")

@app.put("/api/goals/{goal_id}/supporting-data")
async def update_supporting_data(goal_id: str, request: SupportingDataRequest):
    """Update goal with supporting data"""
    try:
        success = GoalManager.update_supporting_data(goal_id, request.supporting_data)
        
        if success:
            # Get updated goal
            updated_goal = GoalManager.get_goal_by_id(goal_id)
            return {
                "success": True,
                "goal": updated_goal,
                "message": "Supporting data saved successfully"
            }
        else:
            raise HTTPException(status_code=404, detail="Goal not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save supporting data: {str(e)}")

@app.post("/api/goals/use")
async def use_goal(request: GoalUseRequest):
    """Log goal usage"""
    try:
        success = GoalManager.use_goal(request.goal_id)
        
        if success:
            return {
                "success": True,
                "message": "Goal usage logged"
            }
        else:
            raise HTTPException(status_code=404, detail="Goal not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to log usage: {str(e)}")

@app.delete("/api/goals/{goal_id}")
async def delete_goal(goal_id: str):
    """Delete a business goal"""
    try:
        success = GoalManager.delete_goal(goal_id)
        
        if success:
            return {
                "success": True,
                "message": "Goal deleted successfully"
            }
        else:
            raise HTTPException(status_code=404, detail="Goal not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete goal: {str(e)}")

@app.post("/api/smart-analysis")
async def smart_analysis(request: SmartAnalysisRequest):
    """Generate smart prompts and analysis preview"""
    try:
        # Generate smart prompts
        smart_data = await smart_prompt_generator.generate_smart_prompts(
            request.message, 
            request.company_url
        )
        
        return {
            "success": True,
            "detected_context": {
                "business_type": smart_data['context'].business_type,
                "industry": smart_data['context'].industry,
                "company_size": smart_data['context'].company_size,
                "market_scope": smart_data['context'].market_scope
            },
            "detected_goal": {
                "primary": smart_data['goal'].primary,
                "urgency": smart_data['goal'].urgency,
                "specificity": smart_data['goal'].specificity
            },
            "optimized_prompts": {
                provider: {
                    "reasoning": data["reasoning"],
                    "focus_areas": data["focus_areas"]
                }
                for provider, data in smart_data['prompts'].items()
            },
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "timestamp": datetime.now().isoformat()
        }

# ===============================
# REPORT GENERATOR FUNCTIONALITY  
# ===============================

class ReportGenerator:
    """Generates comprehensive business intelligence reports"""
    
    @staticmethod
    def extract_company_name(url: str) -> str:
        """Extract company name from URL"""
        try:
            from urllib.parse import urlparse
            domain = urlparse(url).netloc.replace('www.', '')
            return domain.split('.')[0].capitalize()
        except:
            return 'Unknown Company'
    
    @staticmethod
    def analyze_llm_responses(llm_responses: list) -> dict:
        """Analyze LLM responses to extract key insights"""
        if not llm_responses:
            return {
                "providers_used": [],
                "key_insights": ["Comprehensive business analysis completed"],
                "confidence_level": "Medium"
            }
        
        providers = list(set([r.get('provider', 'unknown') for r in llm_responses]))
        all_text = ' '.join([r.get('message', '') for r in llm_responses])
        
        # Extract key insights using pattern matching
        insights = []
        patterns = [
            r'opportunities?\s+(?:include|are|involve)[^.]+\.',
            r'recommend[^.]+\.',
            r'should\s+(?:consider|focus|implement)[^.]+\.',
            r'potential\s+(?:for|in)[^.]+\.',
            r'market\s+(?:shows|indicates|suggests)[^.]+\.'
        ]
        
        import re
        for pattern in patterns:
            matches = re.findall(pattern, all_text, re.IGNORECASE)
            if matches:
                insights.extend(matches[:2])  # Limit to 2 per pattern
        
        # Clean insights
        clean_insights = [
            insight.strip() for insight in insights 
            if len(insight.strip()) > 20 and len(insight.strip()) < 200
        ][:5]  # Top 5 insights
        
        if not clean_insights:
            clean_insights = ["Comprehensive business analysis completed with AI insights"]
        
        confidence = "High" if len(llm_responses) >= 2 else "Medium"
        
        return {
            "providers_used": providers,
            "key_insights": clean_insights,
            "confidence_level": confidence
        }
    
    @staticmethod
    def generate_recommendations(goal: str, context: dict = None) -> dict:
        """Generate contextual recommendations based on goal type"""
        goal_lower = goal.lower()
        
        if 'sales' in goal_lower or 'revenue' in goal_lower:
            return {
                "top_priorities": [
                    "Optimize sales funnel conversion rates",
                    "Implement customer retention strategies", 
                    "Expand digital marketing reach"
                ],
                "action_plan": {
                    "immediate": ["Audit current sales process", "Set up analytics tracking"],
                    "short_term": ["Launch targeted campaigns", "Improve onboarding"],
                    "long_term": ["Scale sales team", "Develop new revenue streams"]
                },
                "success_metrics": [
                    "Monthly recurring revenue growth",
                    "Customer acquisition cost",
                    "Conversion rate improvement"
                ]
            }
        elif 'market' in goal_lower or 'expansion' in goal_lower:
            return {
                "top_priorities": [
                    "Conduct thorough market research",
                    "Identify strategic partnerships",
                    "Develop market entry strategy"
                ],
                "action_plan": {
                    "immediate": ["Market feasibility analysis", "Competitor mapping"],
                    "short_term": ["Pilot market testing", "Local partnerships"],
                    "long_term": ["Full market launch", "Scale operations"]
                },
                "success_metrics": [
                    "Market share capture",
                    "Local brand recognition", 
                    "Regional revenue growth"
                ]
            }
        elif 'partner' in goal_lower or 'distribution' in goal_lower:
            return {
                "top_priorities": [
                    "Define ideal partner profile",
                    "Create partnership value proposition",
                    "Establish partner onboarding process"
                ],
                "action_plan": {
                    "immediate": ["Partner criteria development", "Outreach strategy"],
                    "short_term": ["Partner discovery and vetting", "Pilot partnerships"],
                    "long_term": ["Scale partner network", "Optimize performance"]
                },
                "success_metrics": [
                    "Number of active partners",
                    "Partner-driven revenue",
                    "Partner satisfaction score"
                ]
            }
        else:
            return {
                "top_priorities": [
                    "Clarify strategic objectives",
                    "Assess current market position", 
                    "Identify growth opportunities"
                ],
                "action_plan": {
                    "immediate": ["Business audit", "Goal refinement"],
                    "short_term": ["Strategy development", "Resource allocation"],
                    "long_term": ["Implementation and scaling", "Performance optimization"]
                },
                "success_metrics": [
                    "Overall business growth",
                    "Market position improvement",
                    "Operational efficiency"
                ]
            }
    
    @staticmethod
    def create_report(data: dict) -> dict:
        """Create comprehensive business intelligence report"""
        report_id = f"rpt_{int(datetime.now().timestamp())}_{uuid.uuid4().hex[:8]}"
        share_token = f"share_{uuid.uuid4().hex[:16]}"
        
        company_name = ReportGenerator.extract_company_name(data.get('companyUrl', 'unknown.com'))
        ai_analysis = ReportGenerator.analyze_llm_responses(data.get('llmResponses', []))
        recommendations = ReportGenerator.generate_recommendations(data.get('businessGoal', ''))
        
        smart_context = data.get('smartContext', {})
        detected_context = smart_context.get('detected_context', {})
        detected_goal = smart_context.get('detected_goal', {})
        
        report_data = {
            "id": report_id,
            "companyUrl": data.get('companyUrl', ''),
            "reportType": "executive",
            "executiveSummary": f"Business intelligence analysis for {company_name} focused on \"{data.get('businessGoal', 'business growth')}\". {len(ai_analysis['providers_used'])} AI providers analyzed the business context and identified {len(ai_analysis['key_insights'])} key insights. Confidence level: {ai_analysis['confidence_level']}.",
            "companyProfile": {
                "name": company_name,
                "industry": detected_context.get('industry', 'Unknown'),
                "businessType": detected_context.get('business_type', 'Unknown'),
                "size": detected_context.get('company_size', 'Unknown'),
                "marketScope": detected_context.get('market_scope', 'Unknown')
            },
            "businessObjectives": {
                "primaryGoal": data.get('businessGoal', 'General business analysis'),
                "goalCategory": detected_goal.get('primary', 'General'),
                "urgency": detected_goal.get('urgency', 'Medium'),
                "specificity": detected_goal.get('specificity', 'Moderate')
            },
            "aiAnalysisSummary": ai_analysis,
            "recommendations": recommendations,
            "marketOpportunities": {
                "segments": ["Digital transformation", "Market expansion", "Strategic partnerships"],
                "strategies": ["Leverage AI insights", "Focus on data-driven decisions", "Implement action plan"],
                "timeline": "3-6 months for initial results"
            },
            "createdAt": datetime.now().isoformat(),
            "shareToken": share_token
        }
        
        return {
            "success": True,
            "reportId": report_id,
            "reportData": report_data,
            "shareUrl": f"{os.getenv('BASE_URL', 'https://web-production-98401.up.railway.app')}/reports/{share_token}",
            "message": "Report generated successfully"
        }

# Report Generation Endpoints
@app.post("/api/reports/generate")
async def generate_report(request: dict):
    """Generate comprehensive business intelligence report"""
    try:
        report_result = ReportGenerator.create_report(request)
        return report_result
    except Exception as e:
        print(f"❌ Report generation error: {e}")
        return {"success": False, "error": str(e)}

@app.get("/api/reports/{report_id}/pdf")
async def export_report_pdf(report_id: str):
    """Generate PDF version of report (returns HTML for now)"""
    try:
        # In real implementation, generate actual PDF using libraries like weasyprint
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <title>Business Intelligence Report</title>
            <style>
                body {{ font-family: Arial, sans-serif; margin: 40px; }}
                .header {{ text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; }}
                .section {{ margin: 20px 0; }}
                .title {{ color: #2563eb; font-size: 18px; font-weight: bold; }}
            </style>
        </head>
        <body>
            <div class="header">
                <h1>📊 Business Intelligence Report</h1>
                <p>Report ID: {report_id}</p>
                <p>Generated: {datetime.now().strftime('%B %d, %Y at %I:%M %p')}</p>
            </div>
            <div class="section">
                <div class="title">Executive Summary</div>
                <p>This is a professional business intelligence report generated by Prospera AI.</p>
            </div>
            <div class="section">
                <div class="title">Key Recommendations</div>
                <ul>
                    <li>Implement data-driven decision making</li>
                    <li>Focus on strategic growth opportunities</li>
                    <li>Optimize operational efficiency</li>
                </ul>
            </div>
            <div style="text-align: center; margin-top: 40px; color: #666;">
                <p>Report generated by Prospera AI • Professional Business Intelligence Platform</p>
            </div>
        </body>
        </html>
        """
        
        from fastapi.responses import HTMLResponse
        return HTMLResponse(
            content=html_content,
            headers={
                "Content-Disposition": f"attachment; filename=prospera-report-{report_id[:8]}.html"
            }
        )
    except Exception as e:
        return {"success": False, "error": str(e)}

@app.post("/api/reports/{report_id}/share")
async def share_report(report_id: str, request: dict):
    """Generate sharing link for report"""
    try:
        share_token = f"share_{uuid.uuid4().hex[:16]}"
        share_url = f"{os.getenv('BASE_URL', 'https://web-production-98401.up.railway.app')}/reports/{share_token}"
        expires_at = (datetime.now() + timedelta(days=30)).isoformat()
        
        return {
            "success": True,
            "shareUrl": share_url,
            "shareToken": share_token,
            "expiresAt": expires_at,
            "message": "Report sharing link generated successfully"
        }
    except Exception as e:
        return {"success": False, "error": str(e)}

# ===============================
# SECURE LLM PROXY ENDPOINTS
# ===============================

@app.post("/api/llm")
async def secure_llm_proxy(request: LLMRequest):
    """Secure LLM proxy - API keys ONLY on backend"""
    try:
        provider = request.provider.lower()
        message = request.message
        
        # Get and validate API key
        api_key = LLMProxyManager.get_api_key(provider)
        if not LLMProxyManager.validate_api_key(provider, api_key):
            return LLMResponse(
                success=False,
                error=f"Invalid or missing API key for {provider}",
                provider=provider
            )
        
        # Call appropriate provider
        try:
            if provider == 'openai':
                api_response = await LLMProxyManager.call_openai(message, api_key, request.model or 'gpt-4')
            elif provider == 'claude':
                api_response = await LLMProxyManager.call_claude(message, api_key, request.model or 'claude-3-5-sonnet-20241022')
            elif provider == 'gemini':
                api_response = await LLMProxyManager.call_gemini(message, api_key)
            elif provider == 'perplexity':
                api_response = await LLMProxyManager.call_perplexity(message, api_key, request.model or 'llama-3.1-sonar-small-128k-online')
            else:
                return LLMResponse(
                    success=False,
                    error=f"Unsupported provider: {provider}",
                    provider=provider
                )
            
            # Extract response text
            response_text = LLMProxyManager.extract_response_text(provider, api_response)
            
            return LLMResponse(
                success=True,
                response=response_text,
                provider=provider,
                usage=api_response.get('usage', {})
            )
            
        except Exception as api_error:
            # Extract proper error message from HTTPException or other errors
            if hasattr(api_error, 'detail'):
                error_msg = api_error.detail
            elif hasattr(api_error, 'message'):
                error_msg = api_error.message
            else:
                error_msg = str(api_error) or f"Unknown {provider} API error"
            
            return LLMResponse(
                success=False,
                error=f"{provider} API error: {error_msg}",
                provider=provider
            )
            
    except Exception as e:
        print(f"❌ LLM proxy error: {e}")
        return LLMResponse(
            success=False,
            error=f"LLM proxy error: {str(e)}",
            provider="unknown"
        )

@app.get("/api/llm")
async def get_llm_providers():
    """Get available LLM providers - secure endpoint"""
    try:
        providers = ['openai', 'claude', 'gemini', 'perplexity']
        availability = {}
        
        for provider in providers:
            try:
                api_key = LLMProxyManager.get_api_key(provider)
                availability[provider] = LLMProxyManager.validate_api_key(provider, api_key)
            except Exception as validation_error:
                print(f"❌ Provider {provider} validation error: {validation_error}")
                availability[provider] = False
        
        available_providers = [p for p, available in availability.items() if available]
        
        return {
            "available_providers": available_providers,
            "provider_status": availability,
            "environment": os.getenv('NODE_ENV', 'unknown'),
            "security_status": "API keys secured on backend",
            "total_providers": len(providers),
            "active_providers": len(available_providers)
        }
        
    except Exception as e:
        print(f"❌ Provider check error: {e}")
        return {"error": str(e), "available_providers": []}

@app.get("/api/providers")
async def list_llm_providers():
    """Alternative endpoint for getting available LLM providers"""
    try:
        providers = ['openai', 'claude', 'gemini', 'perplexity']
        availability = {}
        
        for provider in providers:
            try:
                api_key = LLMProxyManager.get_api_key(provider)
                availability[provider] = LLMProxyManager.validate_api_key(provider, api_key)
            except Exception as validation_error:
                print(f"❌ Provider {provider} validation error: {validation_error}")
                availability[provider] = False
        
        available_providers = [p for p, available in availability.items() if available]
        
        return {
            "available_providers": available_providers,
            "provider_status": availability,
            "environment": os.getenv('NODE_ENV', 'unknown'),
            "security_status": "API keys secured on backend",
            "total_providers": len(providers),
            "active_providers": len(available_providers)
        }
        
    except Exception as e:
        print(f"❌ Provider check error: {e}")
        return {"error": str(e), "available_providers": []}

@app.get("/api/debug/env")
async def debug_environment():
    """Debug endpoint for environment variable checking"""
    try:
        providers_data = [
            {'name': 'openai', 'envVar': 'OPENAI_API_KEY', 'expectedPrefix': 'sk-'},
            {'name': 'claude', 'envVar': 'CLAUDE_API_KEY', 'expectedPrefix': 'sk-ant-api'},
            {'name': 'claude_alt', 'envVar': 'ANTHROPIC_API_KEY', 'expectedPrefix': 'sk-ant-api'},
            {'name': 'gemini', 'envVar': 'GEMINI_API_KEY', 'expectedPrefix': None},
            {'name': 'perplexity', 'envVar': 'PERPLEXITY_API_KEY', 'expectedPrefix': 'pplx-'}
        ]
        
        environment_status = []
        
        for provider_info in providers_data:
            value = os.getenv(provider_info['envVar'])
            configured = bool(value)
            key_length = len(value) if value else 0
            key_format = f"{value[:10]}..." if value else "Not set"
            
            # Validate format
            valid = False
            if value and provider_info['expectedPrefix']:
                valid = value.startswith(provider_info['expectedPrefix']) and len(value) > len(provider_info['expectedPrefix']) + 10
            elif value:
                valid = len(value) > 20  # Basic validation for keys without known prefixes
            
            environment_status.append({
                "provider": f"{provider_info['name']} ({provider_info['envVar']})",
                "configured": configured,
                "keyFormat": key_format,
                "keyLength": key_length,
                "valid": valid
            })
        
        valid_providers = [s for s in environment_status if s["valid"]]
        missing_keys = [s for s in environment_status if not s["configured"]]
        invalid_keys = [s for s in environment_status if s["configured"] and not s["valid"]]
        
        additional_checks = {
            "nodeEnv": os.getenv('NODE_ENV', 'unknown'),
            "isProduction": os.getenv('NODE_ENV') == 'production',
            "hasBaseUrl": bool(os.getenv('BASE_URL')),
            "hasPort": bool(os.getenv('PORT')),
            "timestamp": datetime.now().isoformat()
        }
        
        recommendations = []
        if missing_keys:
            recommendations.append("Set missing API keys in environment variables")
        if invalid_keys:
            recommendations.append("Verify API key format and regenerate invalid keys")
        if not additional_checks["isProduction"]:
            recommendations.append("Ensure NODE_ENV=production for production deployment")
        
        return {
            "summary": {
                "totalProviders": len(environment_status),
                "configuredProviders": len([s for s in environment_status if s["configured"]]),
                "validProviders": len(valid_providers),
                "hasSecurityIssues": len(invalid_keys) > 0
            },
            "providers": environment_status,
            "environment": additional_checks,
            "issues": {
                "missingKeys": [k["provider"] for k in missing_keys],
                "invalidKeys": [k["provider"] for k in invalid_keys],
                "recommendations": recommendations
            }
        }
        
    except Exception as e:
        return {
            "success": False,
            "error": "Failed to check environment status",
            "details": str(e)
        }

# ===============================
# FULLSTACK SPA ROUTING
# ===============================

@app.get("/{full_path:path}")
async def serve_frontend_spa(full_path: str):
    """Serve frontend SPA - MUST BE LAST ROUTE"""
    # Skip API routes
    if full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="API endpoint not found")
    
    # Serve index.html for all non-API routes (SPA routing)
    # Try multiple possible paths for Next.js build output
    possible_paths = [
        Path("frontend/out/index.html"),
        Path("frontend/out/server/app/index.html"), 
        Path("frontend/build/index.html"),
        Path("out/index.html")
    ]
    
    for frontend_index in possible_paths:
        if frontend_index.exists():
            return FileResponse(frontend_index)
    
    # If no React build found, log the issue
    print(f"⚠️ No React build found. Checked paths: {[str(p) for p in possible_paths]}")
    raise HTTPException(status_code=404, detail="Frontend not built - React build not found")

# ===============================
# APPLICATION STARTUP
# ===============================

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8080))
    print(f"🚀 Starting Prospera AI Supporting Data v6.0.0")
    print(f"📱 Frontend: Integrated React App") 
    print(f"🔧 Backend: FastAPI on port {port}")
    print(f"🧠 Smart Features: Context Analysis, Goal Classification, Prompt Optimization")
    print(f"💾 Goal Storage: SQLite Database with Supporting Data")
    print(f"📋 Supporting Data: Progressive Forms & Smart Questions")
    
    # Check frontend build
    frontend_path = Path("frontend/out")
    if frontend_path.exists():
        print(f"✅ Frontend build detected - Fullstack mode enabled")
    else:
        print(f"⚠️ No frontend build - API-only mode")
    
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=port)
