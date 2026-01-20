#!/bin/bash

# RFID Scanner Backend Deployment Script

echo "🚀 Deploying RFID Scanner Backend..."

# Set production environment
export NODE_ENV=production

# Install production dependencies
echo "📦 Installing production dependencies..."
npm ci --only=production

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

# Generate Prisma client
echo "🗄️ Generating Prisma client..."
npx prisma generate

if [ $? -ne 0 ]; then
    echo "❌ Failed to generate Prisma client"
    exit 1
fi

# Run database migrations
echo "🔄 Running database migrations..."
npx prisma migrate deploy

if [ $? -ne 0 ]; then
    echo "❌ Failed to run database migrations"
    exit 1
fi

# Build the application
echo "🔨 Building application..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Failed to build application"
    exit 1
fi

# Create logs directory
mkdir -p logs

echo ""
echo "🎉 Deployment completed successfully!"
echo ""
echo "📋 To start the server:"
echo "npm start"
echo ""
echo "📋 Or with PM2:"
echo "pm2 start dist/server.js --name rfid-backend"
