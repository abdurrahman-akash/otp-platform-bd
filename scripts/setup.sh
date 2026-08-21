#!/bin/bash

# OTP Platform BD - Setup Script
# This script helps set up the project for development

echo "🚀 Setting up OTP Platform BD..."

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18 or higher."
    exit 1
fi

echo "✅ Node.js $(node -v) found"

# Check npm
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed."
    exit 1
fi

echo "✅ npm $(npm -v) found"

# Check MongoDB
if ! command -v mongod &> /dev/null; then
    echo "⚠️  MongoDB is not installed. Please install MongoDB."
    echo "   Visit: https://www.mongodb.com/docs/manual/installation/"
else
    echo "✅ MongoDB found"
fi

# Check Redis
if ! command -v redis-server &> /dev/null; then
    echo "⚠️  Redis is not installed. Please install Redis."
    echo "   Visit: https://redis.io/docs/getting-started/installation/"
else
    echo "✅ Redis found"
fi

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
npm install

# Create .env if it doesn't exist
if [ ! -f .env ]; then
    echo ""
    echo "📝 Creating .env file from template..."
    cp .env.example .env
    echo "✅ .env file created. Please edit it with your configuration."
else
    echo "✅ .env file already exists"
fi

# Create logs directory
mkdir -p logs
echo "✅ Logs directory created"

# Build TypeScript
echo ""
echo "🔨 Building TypeScript..."
npm run build

echo ""
echo "✅ Setup complete!"
echo ""
echo "📝 Next steps:"
echo "   1. Edit .env file with your API credentials"
echo "   2. Start MongoDB: mongod"
echo "   3. Start Redis: redis-server"
echo "   4. Run development server: npm run dev"
echo "   5. Run worker (in another terminal): npm run dev:worker"
echo ""
echo "📖 For more information, see README.md"
