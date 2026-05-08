#!/bin/bash

# EV Trip Planner - Quick Setup Script
# This script automates the entire setup process

set -e  # Exit on error

echo "=================================="
echo "EV TRIP PLANNER - QUICK SETUP"
echo "=================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check Node.js
echo "Checking prerequisites..."
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed${NC}"
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi
echo -e "${GREEN}✓ Node.js found:$(node -v)${NC}"

# Check npm
if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm is not installed${NC}"
    exit 1
fi
echo -e "${GREEN}✓ npm found: $(npm -v)${NC}"

# Check MongoDB
if ! command -v mongosh &> /dev/null && ! command -v mongo &> /dev/null; then
    echo -e "${YELLOW}⚠️  MongoDB CLI not found${NC}"
    echo "Please ensure MongoDB is installed and running"
    echo "Visit: https://www.mongodb.com/try/download/community"
    read -p "Continue anyway? (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
else
    echo -e "${GREEN}✓ MongoDB found${NC}"
fi

echo ""
echo "=================================="
echo "BACKEND SETUP"
echo "=================================="
echo ""

cd backend

# Install backend dependencies
echo "Installing backend dependencies..."
npm install

# Setup environment file
if [ ! -f .env ]; then
    echo "Creating .env file..."
    cp .env.example .env
    echo -e "${YELLOW}⚠️  Please edit backend/.env and add your OpenRouteService API key${NC}"
    echo "   Get a free key at: https://openrouteservice.org/dev/#/signup"
fi

# Seed database
echo ""
echo "Seeding database..."
npm run seed || echo -e "${YELLOW}⚠️  Database seeding failed. Make sure MongoDB is running.${NC}"

echo ""
echo "=================================="
echo "FRONTEND SETUP"
echo "=================================="
echo ""

cd ../frontend

# Install frontend dependencies
echo "Installing frontend dependencies..."
npm install

# Setup environment file
if [ ! -f .env ]; then
    echo "Creating .env file..."
    cp .env.example .env
fi

cd ..

echo ""
echo "=================================="
echo -e "${GREEN}✓ SETUP COMPLETE!${NC}"
echo "=================================="
echo ""
echo "To start the application:"
echo ""
echo "Terminal 1 (Backend):"
echo "  cd backend"
echo "  npm start"
echo ""
echo "Terminal 2 (Frontend):"
echo "  cd frontend"
echo "  npm start"
echo ""
echo "The app will open at http://localhost:3000"
echo ""
echo -e "${YELLOW}⚠️  IMPORTANT:${NC}"
echo "  1. Make sure MongoDB is running"
echo "  2. Add your OpenRouteService API key to backend/.env"
echo "  3. Backend runs on port 5000"
echo "  4. Frontend runs on port 3000"
echo ""
echo "For detailed instructions, see SETUP_GUIDE.md"
echo ""
