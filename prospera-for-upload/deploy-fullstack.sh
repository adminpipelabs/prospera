#!/bin/bash

# 🚀 PROSPERA AI - FULLSTACK DEPLOYMENT SCRIPT
# Handles Backend + Frontend deployment to Railway
# Usage: ./deploy-fullstack.sh [message]

set -e  # Exit on any error

echo "🚀 PROSPERA AI - FULLSTACK DEPLOYMENT"
echo "======================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Get commit message or use default
COMMIT_MSG="${1:-Automated fullstack deployment $(date '+%Y-%m-%d %H:%M:%S')}"

echo -e "${BLUE}📝 Commit Message: ${COMMIT_MSG}${NC}"

# 1. Check prerequisites
echo -e "\n${YELLOW}Step 1: Checking prerequisites...${NC}"

if [ ! -d "frontend" ]; then
    echo -e "${RED}❌ Frontend directory not found${NC}"
    exit 1
fi

if [ ! -f "requirements.txt" ]; then
    echo -e "${RED}❌ Backend requirements.txt not found${NC}"
    exit 1
fi

if [ ! -f "frontend/package.json" ]; then
    echo -e "${RED}❌ Frontend package.json not found${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Prerequisites check passed${NC}"

# 2. Backend preparation
echo -e "\n${YELLOW}Step 2: Backend preparation...${NC}"

# Check Python dependencies
if command -v python3 &> /dev/null; then
    echo -e "${GREEN}✅ Python3 found${NC}"
else
    echo -e "${RED}❌ Python3 not found${NC}"
    exit 1
fi

# 3. Frontend preparation
echo -e "\n${YELLOW}Step 3: Frontend preparation...${NC}"

cd frontend

# Check Node.js
if command -v npm &> /dev/null; then
    echo -e "${GREEN}✅ npm found${NC}"
else
    echo -e "${RED}❌ npm not found${NC}"
    exit 1
fi

# Install dependencies if needed
if [ ! -d "node_modules" ] || [ "package.json" -nt "node_modules" ]; then
    echo -e "${BLUE}📦 Installing frontend dependencies...${NC}"
    npm install
else
    echo -e "${GREEN}✅ Frontend dependencies up to date${NC}"
fi

# Build frontend
echo -e "${BLUE}🏗️ Building frontend...${NC}"
npm run build

if [ -d "out" ]; then
    echo -e "${GREEN}✅ Frontend build successful (out/ directory created)${NC}"
else
    echo -e "${RED}❌ Frontend build failed (no out/ directory)${NC}"
    exit 1
fi

cd ..

# 4. Git operations
echo -e "\n${YELLOW}Step 4: Git operations...${NC}"

# Check if we're in a git repo
if [ ! -d ".git" ]; then
    echo -e "${RED}❌ Not a git repository${NC}"
    exit 1
fi

# Check git status
if [[ -n $(git status --porcelain) ]]; then
    echo -e "${BLUE}📝 Changes detected, committing...${NC}"
    
    git add .
    git status --short
    git commit -m "$COMMIT_MSG"
    echo -e "${GREEN}✅ Changes committed${NC}"
else
    echo -e "${YELLOW}⚠️ No changes to commit${NC}"
fi

# 5. Push to GitHub (triggers Railway)
echo -e "\n${YELLOW}Step 5: Deploying to Railway via GitHub...${NC}"

git push origin main

echo -e "${GREEN}✅ Pushed to GitHub${NC}"
echo -e "${BLUE}⏳ Railway deployment triggered...${NC}"

# 6. Wait and verify deployment
echo -e "\n${YELLOW}Step 6: Verifying deployment...${NC}"

RAILWAY_URL="https://web-production-98401.up.railway.app"

echo -e "${BLUE}⏳ Waiting 60 seconds for Railway to process...${NC}"
sleep 60

# Test backend API
echo -e "${BLUE}🧪 Testing backend API...${NC}"
if curl -f -s "$RAILWAY_URL/api/status" > /dev/null; then
    echo -e "${GREEN}✅ Backend API responding${NC}"
else
    echo -e "${RED}❌ Backend API not responding${NC}"
fi

# Test frontend
echo -e "${BLUE}🧪 Testing frontend...${NC}"
if curl -f -s -I "$RAILWAY_URL" > /dev/null; then
    echo -e "${GREEN}✅ Frontend responding${NC}"
else
    echo -e "${RED}❌ Frontend not responding${NC}"
fi

# 7. Summary
echo -e "\n${GREEN}🎉 DEPLOYMENT COMPLETE!${NC}"
echo "======================================"
echo -e "${BLUE}🌐 Live URL: ${RAILWAY_URL}${NC}"
echo -e "${BLUE}📊 API Status: ${RAILWAY_URL}/api/status${NC}"
echo -e "${BLUE}💚 Health Check: ${RAILWAY_URL}/health${NC}"
echo ""
echo -e "${YELLOW}📋 Next steps:${NC}"
echo "1. Check Railway dashboard for deployment status"
echo "2. Test the application manually"
echo "3. Monitor for any issues"
echo ""
echo -e "${GREEN}Deployment script completed successfully! 🚀${NC}" 