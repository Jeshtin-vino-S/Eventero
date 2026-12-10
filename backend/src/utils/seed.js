require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const EventCategory = require('../models/EventCategory');
const Event = require('../models/Event');
const TicketType = require('../models/TicketType');

const seedDatabase = async () => {
  try {
    await connectDB();

    console.log('Clearing existing Phase 1 collections...');
    await Promise.all([
      TicketType.deleteMany({}),
      Event.deleteMany({}),
      EventCategory.deleteMany({}),
      User.deleteMany({}),
    ]);

    console.log('Seeding users...');
    const users = await User.create([
      {
        name: 'Arjun Mehta',
        email: 'admin@eventora.com',
        password: 'Admin@123',
        role: 'ADMIN',
        phone: '+91 9876543210',
      },
      {
        name: 'Priya Sharma',
        email: 'organizer@eventora.com',
        password: 'Organizer@123',
        role: 'ORGANIZER',
        organizationName: 'Nova Live Events',
        phone: '+91 9876543211',
      },
      {
        name: 'Rohan Kapoor',
        email: 'user@eventora.com',
        password: 'User@123',
        role: 'USER',
        phone: '+91 9876543212',
      },
    ]);

    const organizer = users[1];

    console.log('Seeding categories...');
    const categories = await EventCategory.insertMany([
      { name: 'Music & Concerts', slug: 'music-concerts', description: 'Live concerts, DJ nights, and music festivals', icon: 'Music' },
      { name: 'Tech & Conferences', slug: 'tech-conferences', description: 'Developer summits, AI expos, and hackathons', icon: 'Cpu' },
      { name: 'Sports & Fitness', slug: 'sports-fitness', description: 'Marathons, tournaments, and stadium matches', icon: 'Trophy' },
      { name: 'Arts & Theater', slug: 'arts-theater', description: 'Stage plays, comedy specials, and exhibitions', icon: 'Theater' },
      { name: 'Food & Festivals', slug: 'food-festivals', description: 'Culinary pop-ups, food carnivals, and tastings', icon: 'Utensils' },
      { name: 'Business & Networking', slug: 'business-networking', description: 'Startup mixers, leadership forums, and workshops', icon: 'Briefcase' },
    ]);

    const catMap = categories.reduce((acc, c) => {
      acc[c.slug] = c._id;
      return acc;
    }, {});

    const daysFromNow = (days, hour = 18) => {
      const d = new Date();
      d.setDate(d.getDate() + days);
      d.setHours(hour, 0, 0, 0);
      return d;
    };

    console.log('Seeding events...');
    const eventsData = [
      {
        title: 'Sunburn Arena: Midnight Pulse Tour',
        slug: 'sunburn-arena-midnight-pulse-tour',
        description:
          'Experience an electrifying night of electronic dance music, synchronized laser visuals, and world-class stage production featuring international headliners.',
        organizer: organizer._id,
        category: catMap['music-concerts'],
        bannerUrl: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1400&q=80',
        venue: { name: 'Jawaharlal Nehru Stadium Grounds', address: 'Lodhi Road', city: 'New Delhi', state: 'Delhi', country: 'India' },
        startDate: daysFromNow(12, 18),
        endDate: daysFromNow(12, 23),
        seatingType: 'GENERAL_ADMISSION',
        status: 'PUBLISHED',
        isFeatured: true,
        minPrice: 999,
        maxPrice: 4999,
        totalCapacity: 500,
        ticketsSold: 142,
      },
      {
        title: 'AI & Cloud Builders Summit 2027',
        slug: 'ai-cloud-builders-summit-2027',
        description:
          'Two days of deep-dive engineering talks, hands-on workshops on LLM architectures, distributed systems, and live product demos from industry leaders.',
        organizer: organizer._id,
        category: catMap['tech-conferences'],
        bannerUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1400&q=80',
        venue: { name: 'Bangalore International Exhibition Centre', address: 'Tumkur Road', city: 'Bengaluru', state: 'Karnataka', country: 'India' },
        startDate: daysFromNow(20, 9),
        endDate: daysFromNow(21, 18),
        seatingType: 'RESERVED_SEATING',
        status: 'PUBLISHED',
        isFeatured: true,
        minPrice: 1499,
        maxPrice: 7999,
        totalCapacity: 400,
        ticketsSold: 215,
      },
      {
        title: 'Mumbai Coastal Half Marathon',
        slug: 'mumbai-coastal-half-marathon',
        description:
          'Run along the scenic Marine Drive coastline at sunrise. Includes timed RFID bibs, hydration stations, finisher medals, and post-run recovery zone.',
        organizer: organizer._id,
        category: catMap['sports-fitness'],
        bannerUrl: 'https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?auto=format&fit=crop&w=1400&q=80',
        venue: { name: 'Marine Drive Promenade', address: 'Nariman Point', city: 'Mumbai', state: 'Maharashtra', country: 'India' },
        startDate: daysFromNow(15, 5),
        endDate: daysFromNow(15, 11),
        seatingType: 'GENERAL_ADMISSION',
        status: 'PUBLISHED',
        isFeatured: false,
        minPrice: 799,
        maxPrice: 2499,
        totalCapacity: 800,
        ticketsSold: 390,
      },
      {
        title: 'The Grand Symphony & Acoustic Gala',
        slug: 'the-grand-symphony-acoustic-gala',
        description:
          'An intimate evening of orchestral classics and contemporary acoustic arrangements performed live in a world-class acoustic auditorium.',
        organizer: organizer._id,
        category: catMap['arts-theater'],
        bannerUrl: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=1400&q=80',
        venue: { name: 'NMACC Grand Theatre', address: 'Bandra Kurla Complex', city: 'Mumbai', state: 'Maharashtra', country: 'India' },
        startDate: daysFromNow(25, 19),
        endDate: daysFromNow(25, 22),
        seatingType: 'RESERVED_SEATING',
        status: 'PUBLISHED',
        isFeatured: true,
        minPrice: 1200,
        maxPrice: 5500,
        totalCapacity: 300,
        ticketsSold: 128,
      },
      {
        title: 'Street Food & Artisanal Brew Carnival',
        slug: 'street-food-artisanal-brew-carnival',
        description:
          'Over 60 curated culinary pop-ups, live indie bands, chef masterclasses, and weekend family zones under open skies.',
        organizer: organizer._id,
        category: catMap['food-festivals'],
        bannerUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1400&q=80',
        venue: { name: 'Hitex Exhibition Grounds', address: 'Izzat Nagar', city: 'Hyderabad', state: 'Telangana', country: 'India' },
        startDate: daysFromNow(8, 12),
        endDate: daysFromNow(9, 22),
        seatingType: 'GENERAL_ADMISSION',
        status: 'PUBLISHED',
        isFeatured: false,
        minPrice: 499,
        maxPrice: 1999,
        totalCapacity: 600,
        ticketsSold: 275,
      },
      {
        title: 'Founders & Venture Capital Conclave',
        slug: 'founders-venture-capital-conclave',
        description:
          'Connect with 100+ angel investors, SaaS founders, and product leaders for curated 1-on-1 pitch sessions and fireside chats.',
        organizer: organizer._id,
        category: catMap['business-networking'],
        bannerUrl: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1400&q=80',
        venue: { name: 'ITC Grand Chola', address: 'Guindy', city: 'Chennai', state: 'Tamil Nadu', country: 'India' },
        startDate: daysFromNow(30, 10),
        endDate: daysFromNow(30, 19),
        seatingType: 'RESERVED_SEATING',
        status: 'PUBLISHED',
        isFeatured: false,
        minPrice: 1999,
        maxPrice: 6999,
        totalCapacity: 250,
        ticketsSold: 84,
      },
      {
        title: 'Indie Rock Underground Night (Pending Approval)',
        slug: 'indie-rock-underground-night',
        description: 'A showcase of 5 emerging indie rock bands with live visual projections.',
        organizer: organizer._id,
        category: catMap['music-concerts'],
        bannerUrl: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1400&q=80',
        venue: { name: 'Phoenix Marketcity Courtyard', address: 'Viman Nagar', city: 'Pune', state: 'Maharashtra', country: 'India' },
        startDate: daysFromNow(40, 19),
        endDate: daysFromNow(40, 23),
        seatingType: 'GENERAL_ADMISSION',
        status: 'PENDING_APPROVAL',
        isFeatured: false,
        minPrice: 699,
        maxPrice: 2999,
        totalCapacity: 350,
        ticketsSold: 0,
      },
    ];

    const createdEvents = await Event.insertMany(eventsData);

    console.log('Seeding ticket types...');
    const ticketTypesToInsert = [];
    for (const ev of createdEvents) {
      ticketTypesToInsert.push(
        {
          event: ev._id,
          name: 'VIP',
          description: 'Front-row access, backstage lounge & complimentary refreshments',
          price: ev.maxPrice,
          totalQuantity: 50,
          availableQuantity: 35,
          soldQuantity: 15,
          perks: ['Priority Entry', 'VIP Lounge Access', 'Complimentary Drinks'],
        },
        {
          event: ev._id,
          name: 'Gold',
          description: 'Premium viewing zone with dedicated entry lane',
          price: Math.round((ev.minPrice + ev.maxPrice) * 0.6),
          totalQuantity: 100,
          availableQuantity: 72,
          soldQuantity: 28,
          perks: ['Fast-Track Entry', 'Prime Seating/Zone'],
        },
        {
          event: ev._id,
          name: 'Silver',
          description: 'Great mid-tier access with full event privileges',
          price: Math.round((ev.minPrice + ev.maxPrice) * 0.4),
          totalQuantity: 150,
          availableQuantity: 110,
          soldQuantity: 40,
          perks: ['Standard Entry', 'Digital Event Guide'],
        },
        {
          event: ev._id,
          name: 'General',
          description: 'Standard admission ticket',
          price: ev.minPrice,
          totalQuantity: 200,
          availableQuantity: 150,
          soldQuantity: 50,
          perks: ['General Admission'],
        }
      );
    }

    await TicketType.insertMany(ticketTypesToInsert);

    console.log('Seed completed successfully!');
    console.log('--- Demo Accounts ---');
    console.log('Admin:     admin@eventora.com     / Admin@123');
    console.log('Organizer: organizer@eventora.com / Organizer@123');
    console.log('User:      user@eventora.com      / User@123');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
};

seedDatabase();
