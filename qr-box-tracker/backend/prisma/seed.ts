import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { qrCodeGenerator } from '../src/utils/qrCode';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting QR Box Tracker database seeding...');

  // Create default users
  const hashedAdminPassword = await bcrypt.hash('admin123', 12);
  const hashedMfgPassword = await bcrypt.hash('mfg123', 12);
  const hashedAgentPassword = await bcrypt.hash('agent123', 12);
  
  const adminUser = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@qrboxtracker.com',
      password: hashedAdminPassword,
      firstName: 'System',
      lastName: 'Administrator',
      role: 'ADMIN'
    }
  });

  const manufacturerUser = await prisma.user.upsert({
    where: { username: 'manufacturer' },
    update: {},
    create: {
      username: 'manufacturer',
      email: 'manufacturer@qrboxtracker.com',
      password: hashedMfgPassword,
      firstName: 'Box',
      lastName: 'Manufacturer',
      role: 'MANUFACTURER'
    }
  });

  const agentUser = await prisma.user.upsert({
    where: { username: 'agent' },
    update: {},
    create: {
      username: 'agent',
      email: 'agent@qrboxtracker.com',
      password: hashedAgentPassword,
      firstName: 'Delivery',
      lastName: 'Agent',
      role: 'AGENT'
    }
  });

  console.log('✅ Created default users');

  // Create sample boxes with QR codes
  const boxData = [
    { boxId: 'BOX-001', description: 'Standard cardboard box - Medium', material: 'Cardboard', dimensions: '30x20x15 cm', weight: 0.5 },
    { boxId: 'BOX-002', description: 'Plastic container - Large', material: 'Plastic', dimensions: '40x30x25 cm', weight: 1.2 },
    { boxId: 'BOX-003', description: 'Eco-friendly box - Small', material: 'Recycled Cardboard', dimensions: '20x15x10 cm', weight: 0.3 },
    { boxId: 'BOX-004', description: 'Heavy-duty container', material: 'Reinforced Cardboard', dimensions: '50x40x30 cm', weight: 2.0 },
    { boxId: 'BOX-005', description: 'Express delivery box', material: 'Cardboard', dimensions: '25x20x12 cm', weight: 0.4 },
  ];

  const createdBoxes = [];
  for (const box of boxData) {
    try {
      // Generate QR code for the box
      const { qrCode, qrCodeImage } = await qrCodeGenerator.generateBoxQR(box.boxId);
      
      const createdBox = await prisma.box.upsert({
        where: { boxId: box.boxId },
        update: {},
        create: {
          ...box,
          qrCode,
          qrCodeImage,
          manufacturer: 'QR Box Manufacturing Co.',
          createdBy: manufacturerUser.id,
          usageCount: Math.floor(Math.random() * 10), // Random usage count for demo
          status: ['CREATED', 'IN_TRANSIT', 'DELIVERED', 'RETURNED'][Math.floor(Math.random() * 4)],
          condition: ['GOOD', 'FAIR'][Math.floor(Math.random() * 2)]
        }
      });
      createdBoxes.push(createdBox);
    } catch (error) {
      console.error(`Error creating box ${box.boxId}:`, error);
    }
  }

  console.log('✅ Created sample boxes with QR codes');

  // Create sample deliveries
  const deliveryStatuses = ['PENDING', 'IN_TRANSIT', 'DELIVERED', 'FAILED'];
  const addresses = [
    '123 Main Street, New York, NY 10001',
    '456 Oak Avenue, Los Angeles, CA 90210',
    '789 Pine Road, Chicago, IL 60601',
    '321 Elm Street, Houston, TX 77001',
    '654 Maple Drive, Phoenix, AZ 85001'
  ];

  const customerNames = ['John Smith', 'Jane Doe', 'Mike Johnson', 'Sarah Wilson', 'David Brown'];

  for (let i = 0; i < 15; i++) {
    const randomBox = createdBoxes[Math.floor(Math.random() * createdBoxes.length)];
    const randomStatus = deliveryStatuses[Math.floor(Math.random() * deliveryStatuses.length)];
    const randomAddress = addresses[Math.floor(Math.random() * addresses.length)];
    const randomCustomer = customerNames[Math.floor(Math.random() * customerNames.length)];
    
    // Create delivery date within last 30 days
    const deliveryDate = new Date();
    deliveryDate.setDate(deliveryDate.getDate() - Math.floor(Math.random() * 30));

    await prisma.delivery.create({
      data: {
        boxId: randomBox.id,
        agentId: agentUser.id,
        status: randomStatus,
        deliveryAddress: randomAddress,
        customerName: randomCustomer,
        customerPhone: `+1-555-${String(Math.floor(Math.random() * 9000) + 1000)}`,
        scheduledAt: deliveryDate,
        deliveredAt: randomStatus === 'DELIVERED' ? deliveryDate : null,
        notes: randomStatus === 'DELIVERED' ? 'Package delivered successfully' : 
               randomStatus === 'FAILED' ? 'Customer not available' : null,
        trackingNumber: `TRK${String(Date.now() + i).slice(-8)}`
      }
    });
  }

  console.log('✅ Created sample deliveries');

  // Create system settings
  const systemSettings = [
    { key: 'MAX_BOX_USAGE', value: '50', description: 'Maximum recommended usage count for boxes' },
    { key: 'NOTIFICATION_EMAIL', value: 'admin@qrboxtracker.com', description: 'Email for system notifications' },
    { key: 'AUTO_RETIRE_DAMAGED', value: 'true', description: 'Automatically retire damaged boxes' },
    { key: 'QR_CODE_SIZE', value: '200', description: 'QR code image size in pixels' }
  ];

  for (const setting of systemSettings) {
    await prisma.systemSettings.upsert({
      where: { key: setting.key },
      update: { value: setting.value },
      create: setting
    });
  }

  console.log('✅ Created system settings');

  // Update box usage counts based on deliveries
  for (const box of createdBoxes) {
    const deliveryCount = await prisma.delivery.count({
      where: { 
        boxId: box.id,
        status: 'DELIVERED'
      }
    });

    await prisma.box.update({
      where: { id: box.id },
      data: { 
        usageCount: deliveryCount,
        lastDelivery: deliveryCount > 0 ? new Date() : null
      }
    });
  }

  console.log('✅ Updated box usage statistics');

  console.log('🎉 Database seeding completed successfully!');
  console.log('\n📋 Default credentials:');
  console.log('Admin: username=admin, password=admin123');
  console.log('Manufacturer: username=manufacturer, password=mfg123');
  console.log('Agent: username=agent, password=agent123');
  console.log('\n📊 Sample data created:');
  console.log(`• ${createdBoxes.length} boxes with QR codes`);
  console.log('• 15 sample deliveries');
  console.log('• 3 user accounts with different roles');
  console.log('• System configuration settings');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
