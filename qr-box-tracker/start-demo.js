#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log('🚀 Starting QR Box Tracker Demo...\n');

// Check if we're in the right directory
const currentDir = process.cwd();
const expectedFiles = ['package.json', 'backend', 'frontend'];
const hasRequiredFiles = expectedFiles.every(file => 
  fs.existsSync(path.join(currentDir, file))
);

if (!hasRequiredFiles) {
  console.error('❌ Please run this script from the qr-box-tracker root directory');
  console.error('Expected files/folders: package.json, backend/, frontend/');
  process.exit(1);
}

// Function to run command and stream output
function runCommand(command, args, cwd, color = '\x1b[0m') {
  return new Promise((resolve, reject) => {
    const process = spawn(command, args, { 
      cwd, 
      stdio: 'pipe',
      shell: true 
    });
    
    process.stdout.on('data', (data) => {
      console.log(`${color}[${path.basename(cwd)}] ${data.toString().trim()}\x1b[0m`);
    });
    
    process.stderr.on('data', (data) => {
      console.error(`${color}[${path.basename(cwd)}] ${data.toString().trim()}\x1b[0m`);
    });
    
    process.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Process exited with code ${code}`));
      }
    });
  });
}

async function setupAndStart() {
  try {
    console.log('📦 Installing dependencies...\n');
    
    // Install root dependencies
    console.log('Installing root dependencies...');
    await runCommand('npm', ['install'], currentDir, '\x1b[36m');
    
    // Install backend dependencies
    console.log('\nInstalling backend dependencies...');
    await runCommand('npm', ['install'], path.join(currentDir, 'backend'), '\x1b[32m');
    
    // Install frontend dependencies
    console.log('\nInstalling frontend dependencies...');
    await runCommand('npm', ['install'], path.join(currentDir, 'frontend'), '\x1b[33m');
    
    console.log('\n✅ Dependencies installed successfully!\n');
    
    // Setup database
    console.log('🗄️ Setting up database...\n');
    
    const backendDir = path.join(currentDir, 'backend');
    
    // Generate Prisma client
    console.log('Generating Prisma client...');
    await runCommand('npx', ['prisma', 'generate'], backendDir, '\x1b[32m');
    
    // Run migrations
    console.log('\nRunning database migrations...');
    await runCommand('npx', ['prisma', 'migrate', 'dev', '--name', 'init'], backendDir, '\x1b[32m');
    
    // Seed database
    console.log('\nSeeding database with sample data...');
    await runCommand('npx', ['prisma', 'db', 'seed'], backendDir, '\x1b[32m');
    
    console.log('\n✅ Database setup completed!\n');
    
    // Start the application
    console.log('🚀 Starting application servers...\n');
    console.log('Backend will start on: http://localhost:3001');
    console.log('Frontend will start on: http://localhost:3000');
    console.log('\n📋 Default login credentials:');
    console.log('• Admin: username=admin, password=admin123');
    console.log('• Manufacturer: username=manufacturer, password=mfg123');
    console.log('• Agent: username=agent, password=agent123');
    console.log('\n🔄 Starting servers (this may take a moment)...\n');
    
    // Start both servers concurrently
    const backendProcess = spawn('npm', ['run', 'dev'], { 
      cwd: backendDir, 
      stdio: 'pipe',
      shell: true 
    });
    
    const frontendProcess = spawn('npm', ['start'], { 
      cwd: path.join(currentDir, 'frontend'), 
      stdio: 'pipe',
      shell: true 
    });
    
    // Handle backend output
    backendProcess.stdout.on('data', (data) => {
      console.log(`\x1b[32m[Backend] ${data.toString().trim()}\x1b[0m`);
    });
    
    backendProcess.stderr.on('data', (data) => {
      console.error(`\x1b[32m[Backend] ${data.toString().trim()}\x1b[0m`);
    });
    
    // Handle frontend output
    frontendProcess.stdout.on('data', (data) => {
      console.log(`\x1b[33m[Frontend] ${data.toString().trim()}\x1b[0m`);
    });
    
    frontendProcess.stderr.on('data', (data) => {
      console.error(`\x1b[33m[Frontend] ${data.toString().trim()}\x1b[0m`);
    });
    
    // Handle process termination
    process.on('SIGINT', () => {
      console.log('\n\n🛑 Shutting down servers...');
      backendProcess.kill('SIGINT');
      frontendProcess.kill('SIGINT');
      process.exit(0);
    });
    
    // Wait for processes to exit
    backendProcess.on('close', (code) => {
      console.log(`\x1b[32m[Backend] Process exited with code ${code}\x1b[0m`);
    });
    
    frontendProcess.on('close', (code) => {
      console.log(`\x1b[33m[Frontend] Process exited with code ${code}\x1b[0m`);
    });
    
    // Show success message after a delay
    setTimeout(() => {
      console.log('\n🎉 QR Box Tracker is now running!');
      console.log('\n📱 Access the application:');
      console.log('• Main App: http://localhost:3000');
      console.log('• API Docs: http://localhost:3001/api');
      console.log('• Health Check: http://localhost:3001/health');
      console.log('\n💡 Features available:');
      console.log('• 📱 Agent Interface: Scan QR codes and mark deliveries');
      console.log('• 🏭 Manufacturer Interface: Track box lifecycle');
      console.log('• 🛠️ Admin Dashboard: Full system control');
      console.log('\n⌨️ Press Ctrl+C to stop the servers');
    }, 5000);
    
  } catch (error) {
    console.error('\n❌ Setup failed:', error.message);
    console.error('\n🔧 Troubleshooting:');
    console.error('1. Make sure Node.js 18+ is installed');
    console.error('2. Check that ports 3000 and 3001 are available');
    console.error('3. Ensure you have write permissions in this directory');
    console.error('4. Try running: npm run setup');
    process.exit(1);
  }
}

// Start the setup and demo
setupAndStart();
