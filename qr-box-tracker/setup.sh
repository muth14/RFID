#!/bin/bash

# QR Box Tracker Setup Script

echo "🚀 Setting up QR Box Tracker System..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version 18+ is required. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js version: $(node -v)"

# Install root dependencies
echo "📦 Installing root dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install root dependencies"
    exit 1
fi

# Setup backend
echo "🔧 Setting up backend..."
cd backend

# Install backend dependencies
echo "📦 Installing backend dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install backend dependencies"
    exit 1
fi

# Create uploads directory
echo "📁 Creating uploads directory..."
mkdir -p uploads/qr-codes
mkdir -p uploads/photos
mkdir -p uploads/signatures
mkdir -p logs

# Copy environment file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    cp .env.example .env 2>/dev/null || echo "⚠️  Please create .env file manually"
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
npx prisma migrate dev --name init

if [ $? -ne 0 ]; then
    echo "❌ Failed to run database migrations"
    exit 1
fi

# Seed database
echo "🌱 Seeding database..."
npm run db:seed

if [ $? -ne 0 ]; then
    echo "❌ Failed to seed database"
    exit 1
fi

# Go back to root and setup frontend
cd ..

echo "🎨 Setting up frontend..."
cd frontend

# Install frontend dependencies
echo "📦 Installing frontend dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install frontend dependencies"
    exit 1
fi

# Copy environment file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating frontend .env file..."
    cp .env.example .env 2>/dev/null || echo "⚠️  Please create frontend .env file manually"
fi

cd ..

echo ""
echo "🎉 Setup completed successfully!"
echo ""
echo "📋 Next steps:"
echo "1. Review and update .env files in backend/ and frontend/ directories"
echo "2. Run 'npm run dev' to start both backend and frontend servers"
echo "3. Visit http://localhost:3000 to access the application"
echo ""
echo "🔑 Default credentials:"
echo "Admin: username=admin, password=admin123"
echo "Manufacturer: username=manufacturer, password=mfg123"
echo "Agent: username=agent, password=agent123"
echo ""
echo "📚 Available interfaces:"
echo "• End User (Agent): http://localhost:3000/"
echo "• Manufacturer: http://localhost:3000/manufacturer"
echo "• Admin Dashboard: http://localhost:3000/admin"
echo ""
echo "🛠️ Useful commands:"
echo "• npm run dev - Start development servers"
echo "• npm run build - Build for production"
echo "• cd backend && npm run db:studio - Open database studio"
echo ""
echo "📖 Documentation: See README.md for detailed information"
