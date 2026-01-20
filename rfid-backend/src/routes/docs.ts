import express from 'express';

const router = express.Router();

// GET /api - API documentation
router.get('/', (req, res) => {
  const apiDocs = {
    name: 'RFID Scanner Backend API',
    version: '1.0.0',
    description: 'RESTful API for RFID Scanner Dashboard with real-time WebSocket support',
    baseUrl: `${req.protocol}://${req.get('host')}/api`,
    endpoints: {
      authentication: {
        'POST /auth/register': 'Register new user',
        'POST /auth/login': 'Login user',
        'GET /auth/me': 'Get current user profile (requires auth)',
        'POST /auth/refresh': 'Refresh JWT token (requires auth)',
        'POST /auth/logout': 'Logout user (requires auth)'
      },
      scans: {
        'GET /scans': 'Get all RFID scans with filtering and pagination',
        'GET /scans/:id': 'Get single RFID scan',
        'POST /scans': 'Create new RFID scan',
        'PUT /scans/:id': 'Update RFID scan',
        'DELETE /scans/:id': 'Delete RFID scan'
      },
      boxes: {
        'GET /boxes': 'Get all boxes with pagination',
        'GET /boxes/:id': 'Get single box with scan history',
        'POST /boxes': 'Create new box',
        'PUT /boxes/:id': 'Update box',
        'DELETE /boxes/:id': 'Soft delete box'
      },
      locations: {
        'GET /locations': 'Get all locations with pagination',
        'GET /locations/:id': 'Get single location with recent scans',
        'POST /locations': 'Create new location',
        'PUT /locations/:id': 'Update location',
        'DELETE /locations/:id': 'Soft delete location'
      },
      statistics: {
        'GET /stats': 'Get comprehensive dashboard statistics',
        'GET /stats/summary': 'Get quick summary statistics'
      }
    },
    websocket: {
      url: `ws://${req.get('host')}`,
      events: {
        client_to_server: {
          'requestStats': 'Request latest statistics',
          'requestRecentScans': 'Request recent scans (limit optional)',
          'ping': 'Connection health check'
        },
        server_to_client: {
          'newScan': 'New RFID scan created',
          'statsUpdate': 'Updated statistics',
          'recentScansUpdate': 'Updated recent scans list',
          'pong': 'Response to ping'
        }
      }
    },
    authentication: {
      type: 'Bearer Token (JWT)',
      header: 'Authorization: Bearer <token>',
      note: 'Include JWT token in Authorization header for protected endpoints'
    },
    responseFormat: {
      success: {
        success: true,
        data: '{ ... }'
      },
      error: {
        success: false,
        error: {
          message: 'Error description',
          statusCode: 400
        }
      }
    },
    queryParameters: {
      pagination: {
        page: 'Page number (default: 1)',
        limit: 'Items per page (default: 10, max: 100)',
        sortBy: 'Field to sort by',
        sortOrder: 'Sort order: asc or desc (default: desc)'
      },
      filtering: {
        status: 'Filter by scan status: IN, OUT, DAMAGED',
        boxId: 'Filter by box ID (partial match)',
        locationId: 'Filter by location ID',
        startDate: 'Filter scans from date (ISO format)',
        endDate: 'Filter scans to date (ISO format)'
      }
    },
    examples: {
      createScan: {
        url: 'POST /api/scans',
        body: {
          boxId: 'BOX-1001',
          status: 'IN',
          locationId: 'location-id-here',
          notes: 'Optional scan notes'
        }
      },
      createBox: {
        url: 'POST /api/boxes',
        body: {
          boxId: 'BOX-1001',
          description: 'Sample box description'
        }
      },
      login: {
        url: 'POST /api/auth/login',
        body: {
          username: 'admin',
          password: 'admin123'
        }
      }
    }
  };

  res.json(apiDocs);
});

export default router;
