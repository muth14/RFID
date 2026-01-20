import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Create default admin user
  const hashedPassword = await bcrypt.hash('admin123', 12);
  
  const adminUser = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@rfidscanner.com',
      password: hashedPassword,
      role: 'ADMIN'
    }
  });

  console.log('✅ Created admin user:', adminUser.username);

  // Create default locations
  const locations = [
    { name: 'Warehouse A', description: 'Main storage warehouse' },
    { name: 'Warehouse B', description: 'Secondary storage warehouse' },
    { name: 'Loading Dock', description: 'Shipping and receiving area' },
    { name: 'Storage Room', description: 'Small items storage' },
    { name: 'Quality Control', description: 'Inspection and testing area' }
  ];

  const createdLocations = [];
  for (const location of locations) {
    const createdLocation = await prisma.location.upsert({
      where: { name: location.name },
      update: {},
      create: location
    });
    createdLocations.push(createdLocation);
  }

  console.log('✅ Created locations:', createdLocations.length);

  // Create sample boxes
  const boxes = [];
  for (let i = 1001; i <= 1050; i++) {
    const box = await prisma.box.upsert({
      where: { boxId: `BOX-${i}` },
      update: {},
      create: {
        boxId: `BOX-${i}`,
        description: `Sample box ${i}`
      }
    });
    boxes.push(box);
  }

  console.log('✅ Created boxes:', boxes.length);

  // Create sample RFID scans
  const statuses: string[] = ['IN', 'OUT', 'DAMAGED'];
  const scansToCreate = [];

  for (let i = 0; i < 200; i++) {
    const randomBox = boxes[Math.floor(Math.random() * boxes.length)];
    const randomLocation = createdLocations[Math.floor(Math.random() * createdLocations.length)];
    const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
    
    // Create scans over the last 30 days
    const randomDate = new Date();
    randomDate.setDate(randomDate.getDate() - Math.floor(Math.random() * 30));

    scansToCreate.push({
      boxId: randomBox.id,
      locationId: randomLocation.id,
      status: randomStatus,
      scanTime: randomDate,
      notes: Math.random() > 0.7 ? `Sample note for scan ${i + 1}` : null
    });
  }

  // Batch create scans
  await prisma.rFIDScan.createMany({
    data: scansToCreate
  });

  console.log('✅ Created RFID scans:', scansToCreate.length);

  // Create some recent scans for real-time demo
  const recentScans = [];
  for (let i = 0; i < 10; i++) {
    const randomBox = boxes[Math.floor(Math.random() * boxes.length)];
    const randomLocation = createdLocations[Math.floor(Math.random() * createdLocations.length)];
    const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
    
    const recentDate = new Date();
    recentDate.setMinutes(recentDate.getMinutes() - (i * 5)); // 5 minutes apart

    recentScans.push({
      boxId: randomBox.id,
      locationId: randomLocation.id,
      status: randomStatus,
      scanTime: recentDate,
      notes: `Recent scan ${i + 1}`
    });
  }

  await prisma.rFIDScan.createMany({
    data: recentScans
  });

  console.log('✅ Created recent scans:', recentScans.length);

  // Create a demo user
  const demoUserPassword = await bcrypt.hash('demo123', 12);
  
  const demoUser = await prisma.user.upsert({
    where: { username: 'demo' },
    update: {},
    create: {
      username: 'demo',
      email: 'demo@rfidscanner.com',
      password: demoUserPassword,
      role: 'USER'
    }
  });

  console.log('✅ Created demo user:', demoUser.username);

  console.log('🎉 Database seeding completed successfully!');
  console.log('\n📋 Default credentials:');
  console.log('Admin: username=admin, password=admin123');
  console.log('Demo:  username=demo, password=demo123');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
