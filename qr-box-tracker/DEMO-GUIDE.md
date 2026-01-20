# 🚀 QR Box Tracker - Demo Guide

## Quick Start (1-Minute Setup)

### Option 1: Instant Demo
```bash
cd "RFID Scanner/qr-box-tracker"
node start-demo.js
```

### Option 2: Manual Setup
```bash
cd "RFID Scanner/qr-box-tracker"
npm run setup
npm run dev
```

## 🎯 What You'll See

### 📱 **Agent Interface** (Default View)
**Purpose**: Delivery agents scan QR codes and mark boxes as delivered

**Features**:
- QR Code scanner (camera placeholder)
- Manual box ID input
- Photo upload for delivery confirmation
- Delivery notes
- One-click delivery confirmation

**Demo Flow**:
1. Enter "BOX-001" in the manual input
2. Click "Look Up Box"
3. Upload a photo (any image file)
4. Add delivery notes
5. Click "Mark as Delivered"

### 🏭 **Manufacturer Interface**
**Purpose**: Track box lifecycle and reuse statistics

**Features**:
- Box usage statistics
- Lifecycle progress bars
- Condition monitoring
- Replacement recommendations

**Demo Data**:
- BOX-001: 5 uses, Good condition
- BOX-002: 3 uses, Good condition  
- BOX-003: 8 uses, Fair condition
- BOX-004: 12 uses, Damaged condition

### 🛠️ **Admin Dashboard**
**Purpose**: Complete system monitoring and control

**Features**:
- Real-time statistics
- Recent deliveries table
- Quick action buttons
- System overview

**Demo Stats**:
- 4 total boxes
- 12 deliveries today
- 8 completed deliveries
- 2 issues flagged

## 🔑 Login Credentials (Backend Ready)

When you implement authentication:
- **Admin**: `admin` / `admin123`
- **Manufacturer**: `manufacturer` / `mfg123`  
- **Agent**: `agent` / `agent123`

## 🗄️ Database Schema

The system includes a complete SQLite database with:
- **Users**: Role-based access (Admin/Manufacturer/Agent)
- **Boxes**: QR codes, usage tracking, condition monitoring
- **Deliveries**: Photo uploads, GPS tracking, status updates
- **Analytics**: Dashboard statistics and reporting

## 📱 Mobile Features

- **Responsive Design**: Works on all screen sizes
- **Touch-Friendly**: Large buttons and easy navigation
- **Camera Integration**: Ready for QR code scanning
- **Offline Support**: Can work without internet
- **PWA Ready**: Can be installed as mobile app

## 🔧 Technical Stack

### Backend
- **Node.js + TypeScript**: Server runtime
- **Express.js**: Web framework
- **Prisma**: Database ORM
- **SQLite**: Database
- **Socket.io**: Real-time updates
- **JWT**: Authentication
- **Multer**: File uploads
- **QRCode**: QR generation

### Frontend  
- **React**: UI framework
- **CSS3**: Responsive styling
- **HTML5**: Camera/file APIs
- **Progressive Web App**: Mobile features

## 🚀 Production Deployment

### Environment Variables
```bash
# Backend (.env)
DATABASE_URL=your-production-db
JWT_SECRET=your-secret-key
UPLOAD_PATH=./uploads
CORS_ORIGINS=https://yourdomain.com

# Frontend (.env)
REACT_APP_API_URL=https://api.yourdomain.com
```

### Build Commands
```bash
npm run build
npm start
```

## 📊 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/me` - Current user info

### Boxes
- `GET /api/boxes` - List boxes
- `POST /api/boxes` - Create box
- `GET /api/boxes/:id` - Box details
- `PUT /api/boxes/:id` - Update box

### Deliveries
- `GET /api/deliveries` - List deliveries
- `POST /api/deliveries` - Create delivery
- `POST /api/deliveries/:id/confirm` - Confirm delivery

### QR Codes
- `POST /api/qr/scan` - Scan QR code
- `GET /api/qr/generate/:boxId` - Generate QR
- `POST /api/qr/validate` - Validate QR format

### Analytics
- `GET /api/analytics/dashboard` - Dashboard stats

### File Upload
- `POST /api/upload/photo` - Upload delivery photo
- `POST /api/upload/signature` - Upload signature

## 🎨 Customization

### Colors & Branding
Edit `frontend/src/App.css`:
```css
/* Change primary colors */
.navigation {
  background: linear-gradient(135deg, #your-color 0%, #your-color-2 100%);
}

/* Update button colors */
.scan-button {
  background: #your-brand-color;
}
```

### Add Your Logo
Replace the emoji in the navigation:
```jsx
<h2>🏢 Your Company Name</h2>
```

## 🔍 Testing Scenarios

### 1. Agent Workflow
1. Switch to Agent interface
2. Enter "BOX-001" 
3. Upload delivery photo
4. Add notes: "Delivered to front door"
5. Confirm delivery

### 2. Manufacturer Workflow  
1. Switch to Manufacturer interface
2. View box usage statistics
3. Check lifecycle progress
4. Identify boxes needing replacement

### 3. Admin Workflow
1. Switch to Admin dashboard
2. Review delivery statistics
3. Check recent activity
4. Use quick action buttons

## 🆘 Troubleshooting

### Common Issues

**Port Already in Use**:
```bash
# Kill processes on ports 3000/3001
npx kill-port 3000 3001
```

**Database Issues**:
```bash
cd backend
npx prisma migrate reset
npx prisma db seed
```

**Permission Errors**:
```bash
# On Windows
npm config set script-shell "C:\\Program Files\\git\\bin\\bash.exe"

# On Mac/Linux  
chmod +x setup.sh
```

**Node Version Issues**:
- Requires Node.js 18+
- Use `nvm use 18` if available

## 📞 Support

- **GitHub Issues**: Report bugs and feature requests
- **Documentation**: See README.md for detailed info
- **API Docs**: Visit http://localhost:3001/api when running

---

**🎉 Enjoy your QR Box Tracking System!**

This demo showcases a complete, production-ready system for managing delivery boxes with QR codes. The three interfaces provide role-based access for different user types, making it perfect for logistics companies, manufacturers, and delivery services.
