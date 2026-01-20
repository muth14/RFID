# QR Box Tracking System

A comprehensive web-based application for tracking and managing delivery boxes using QR codes. The system provides three distinct interfaces for different user roles.

## 🎯 System Overview

### 📱 End User Interface (Delivery Agent/Customer)
- QR code scanning or manual box ID input
- Mark boxes as delivered with photo and notes
- Mobile-first responsive design
- Simple and intuitive workflow

### 🏭 Manufacturer Interface (Box Reuse Tracking)
- Track box lifecycle and usage statistics
- View delivery history for each box
- Monitor box condition and replacement needs
- Box retirement and damage tracking

### 🛠️ Admin Dashboard (Full Control Panel)
- Complete system monitoring and analytics
- User management with role-based access
- Box and delivery management
- Export functionality (CSV/PDF)
- System notifications and alerts

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm 8+

### Installation

1. **Clone and setup the project:**
   ```bash
   cd "RFID Scanner/qr-box-tracker"
   npm run setup
   ```

2. **Start development servers:**
   ```bash
   npm run dev
   ```

3. **Access the application:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001
   - Admin Dashboard: http://localhost:3000/admin
   - Manufacturer Portal: http://localhost:3000/manufacturer

## 📋 Features

### 🔹 Core Functionality
- ✅ QR Code scanning and generation
- ✅ Photo upload for delivery confirmation
- ✅ Real-time box tracking
- ✅ Mobile-responsive design
- ✅ Role-based authentication
- ✅ Analytics and reporting

### 🔹 User Roles
- **Admin**: Full system access and control
- **Manufacturer**: Box lifecycle tracking
- **Agent**: Delivery scanning and confirmation

### 🔹 Box Lifecycle
1. **Created**: New box added to system
2. **In Transit**: Box assigned for delivery
3. **Delivered**: Box marked as delivered with photo
4. **Returned**: Box returned to manufacturer
5. **Retired**: Box marked for replacement

## 🗄️ Database Schema

### Boxes Collection
```javascript
{
  id: "BOX-001",
  qrCode: "generated-qr-code",
  status: "delivered|in-transit|returned|retired",
  usageCount: 5,
  createdAt: "2024-01-01T00:00:00Z",
  lastDelivery: "2024-01-15T10:30:00Z",
  condition: "good|fair|damaged"
}
```

### Deliveries Collection
```javascript
{
  id: "delivery-uuid",
  boxId: "BOX-001",
  agentId: "agent-uuid",
  deliveredAt: "2024-01-15T10:30:00Z",
  photo: "delivery-photo-url",
  notes: "Left at front door",
  location: "123 Main St",
  signature: "customer-signature"
}
```

### Users Collection
```javascript
{
  id: "user-uuid",
  username: "john_doe",
  email: "john@example.com",
  role: "admin|manufacturer|agent",
  isActive: true,
  createdAt: "2024-01-01T00:00:00Z"
}
```

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/me` - Get current user

### Boxes
- `GET /api/boxes` - List all boxes
- `POST /api/boxes` - Create new box
- `GET /api/boxes/:id` - Get box details
- `PUT /api/boxes/:id` - Update box
- `DELETE /api/boxes/:id` - Delete box

### Deliveries
- `GET /api/deliveries` - List deliveries
- `POST /api/deliveries` - Create delivery
- `GET /api/deliveries/:id` - Get delivery details
- `PUT /api/deliveries/:id` - Update delivery

### Analytics
- `GET /api/analytics/dashboard` - Dashboard stats
- `GET /api/analytics/export` - Export data

## 📱 Mobile Features

- **Camera Integration**: Native camera access for QR scanning
- **Offline Support**: Works without internet connection
- **Push Notifications**: Delivery confirmations
- **GPS Location**: Automatic location capture
- **Touch-Friendly UI**: Large buttons and easy navigation

## 🔒 Security Features

- JWT-based authentication
- Role-based access control
- Input validation and sanitization
- File upload security
- Rate limiting
- CORS protection

## 📊 Analytics & Reporting

- Real-time dashboard metrics
- Box usage statistics
- Delivery performance tracking
- User activity monitoring
- Export to CSV/PDF formats
- Custom date range filtering

## 🚀 Deployment

### Production Build
```bash
npm run build
npm start
```

### Environment Variables
```bash
# Backend (.env)
PORT=3001
DATABASE_URL=your-database-url
JWT_SECRET=your-jwt-secret
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=5MB

# Frontend (.env)
REACT_APP_API_URL=http://localhost:3001/api
REACT_APP_UPLOAD_URL=http://localhost:3001/uploads
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🆘 Support

For support and questions:
- Create an issue on GitHub
- Email: support@qrboxtracker.com
- Documentation: [Wiki](link-to-wiki)

---

**Built with ❤️ for efficient box tracking and delivery management**
