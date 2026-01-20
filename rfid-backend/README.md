# RFID Scanner Backend

A robust Node.js/Express backend API for the RFID Scanner Dashboard application with real-time WebSocket support.

## Features

- 🚀 **RESTful API** - Complete CRUD operations for RFID scans, boxes, and locations
- 🔐 **Authentication** - JWT-based authentication with role-based access control
- 📡 **Real-time Updates** - WebSocket support for live dashboard updates
- 🗄️ **Database** - Prisma ORM with SQLite (development) / PostgreSQL (production)
- 📊 **Statistics** - Dashboard analytics and reporting endpoints
- 🛡️ **Security** - Rate limiting, CORS, input validation, and security headers
- 📝 **Logging** - Structured logging with Winston
- 🧪 **Testing** - Jest testing framework setup

## Quick Start

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. **Clone and navigate to backend directory**
   ```bash
   cd "RFID Scanner/rfid-backend"
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Initialize database**
   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   ```

5. **Seed database with sample data**
   ```bash
   npm run db:seed
   ```

6. **Start development server**
   ```bash
   npm run dev
   ```

The server will start on `http://localhost:3001`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user profile
- `POST /api/auth/refresh` - Refresh JWT token
- `POST /api/auth/logout` - Logout user

### RFID Scans
- `GET /api/scans` - Get all scans (with filtering & pagination)
- `GET /api/scans/:id` - Get single scan
- `POST /api/scans` - Create new scan
- `PUT /api/scans/:id` - Update scan
- `DELETE /api/scans/:id` - Delete scan

### Boxes
- `GET /api/boxes` - Get all boxes
- `GET /api/boxes/:id` - Get single box with scan history
- `POST /api/boxes` - Create new box
- `PUT /api/boxes/:id` - Update box
- `DELETE /api/boxes/:id` - Soft delete box

### Locations
- `GET /api/locations` - Get all locations
- `GET /api/locations/:id` - Get single location with recent scans
- `POST /api/locations` - Create new location
- `PUT /api/locations/:id` - Update location
- `DELETE /api/locations/:id` - Soft delete location

### Statistics
- `GET /api/stats` - Get comprehensive dashboard statistics
- `GET /api/stats/summary` - Get quick summary stats

### Health Check
- `GET /health` - Server health check

## WebSocket Events

### Client → Server
- `requestStats` - Request latest statistics
- `requestRecentScans` - Request recent scans
- `ping` - Connection health check

### Server → Client
- `newScan` - New RFID scan created
- `statsUpdate` - Updated statistics
- `recentScansUpdate` - Updated recent scans list
- `pong` - Response to ping

## Database Schema

### Models
- **User** - Authentication and user management
- **Box** - Physical boxes with RFID tags
- **Location** - Scanning locations/zones
- **RFIDScan** - Individual scan records

### Relationships
- Box → RFIDScan (one-to-many)
- Location → RFIDScan (one-to-many)

## Development

### Available Scripts

```bash
npm run dev          # Start development server with hot reload
npm run build        # Build for production
npm start           # Start production server
npm test            # Run tests
npm run test:watch  # Run tests in watch mode
npm run migrate     # Run database migrations
npm run db:seed     # Seed database with sample data
npm run db:studio   # Open Prisma Studio
```

### Default Credentials

After seeding the database:
- **Admin**: username=`admin`, password=`admin123`
- **Demo User**: username=`demo`, password=`demo123`

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3001` |
| `NODE_ENV` | Environment | `development` |
| `DATABASE_URL` | Database connection string | `file:./dev.db` |
| `JWT_SECRET` | JWT signing secret | Required |
| `CORS_ORIGINS` | Allowed CORS origins | `http://localhost:5173` |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window | `900000` |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window | `100` |
| `LOG_LEVEL` | Logging level | `info` |
| `LOG_FILE` | Log file path | `logs/app.log` |

## Production Deployment

1. **Set production environment variables**
2. **Use PostgreSQL database**
3. **Run database migrations**
4. **Build the application**
5. **Start with process manager (PM2)**

```bash
npm run build
pm2 start dist/server.js --name rfid-backend
```

## API Response Format

### Success Response
```json
{
  "success": true,
  "data": { ... }
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "message": "Error description",
    "statusCode": 400
  }
}
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License
