import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { prisma } from './lib/prisma.js';
import { getCityConfig } from './config/city.js';
import { getDeadlineDate, getLocalDateStr } from './lib/date.js';
import { SKILL_LEVELS, SPORTS_LIST, SPORT_POSITIONS } from './lib/geo.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

function createRng(seed = 20261202) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const AVATAR_COLORS = ['#B8F34A', '#FFC247', '#6EE7B7', '#7DD3FC', '#FDA4AF', '#FDE047'];

const COLLEGES = [
  'IIT Delhi',
  'SRCC',
  'DTU',
  'NSUT',
  'Ashoka University',
  'Jamia Millia Islamia',
  "St. Stephen's College",
  'Amity University',
  'IIIT Delhi',
  null,
];

const PLAYER_NAMES = [
  'Aarav Mehta',
  'Rohan Sharma',
  'Ananya Kapoor',
  'Imran Ali',
  'Siddharth Verma',
  'Priya Nair',
  'Kabir Khanna',
  'Meera Joshi',
  'Arjun Malhotra',
  'Zoya Khan',
  'Devansh Gupta',
  'Ishita Sen',
  'Yashvardhan Rao',
  'Tanvi Deshmukh',
  'Karanveer Singh',
  'Nandini Iyer',
  'Pranav Kulkarni',
  'Rhea Chatterjee',
  'Aditya Bansal',
  'Sanya Mirza-Bhat',
  'Vikrant Chauhan',
  'Shreya Menon',
  'Harshvardhan Tiwari',
  'Diya Patel',
  'Nikhil Saxena',
  'Aisha Siddiqui',
  'Manav Sethi',
  'Kavya Krishnan',
  'Reyansh Bedi',
  'Tara Gill',
  'Uday Pratap',
  'Neha Choudhary',
  'Sahil Aggarwal',
  'Simran Kaur',
  'Varun Nambiar',
  'Pooja Hegde',
  'Gaurav Mishra',
  'Ritika Bhargava',
  'Farhan Qureshi',
  'Anjali Deshpande',
];

const VENUE_TEMPLATES = [
  {
    name: 'Green Field Turf',
    areaIdx: 0,
    address: 'Plot 14, Hauz Khas Enclave, Near Metro Gate 2',
    sports: ['Football', 'Cricket'],
    pricePerHour: 800,
    peakPricePerHour: 1000,
    rating: 4.8,
    featured: true,
    amenities: ['Floodlights', 'Parking', 'Drinking Water', 'Washroom', 'Bibs Included'],
    openHours: '06:00 - 23:00',
    description: 'FIFA-grade 5v5 & 7v7 artificial grass turf with bright LED floodlights and clean dugouts.',
  },
  {
    name: 'Turf Arena',
    areaIdx: 2,
    address: 'Sector 4 Sports Complex, Saket',
    sports: ['Football', 'Cricket'],
    pricePerHour: 900,
    peakPricePerHour: 1200,
    rating: 4.9,
    featured: true,
    amenities: ['Floodlights', 'Changing Room', 'Cafeteria', 'Parking', 'First Aid'],
    openHours: '06:00 - 23:30',
    description: 'Flagship multi-pitch turf arena popular with campus 5v5 squads and corporate leagues.',
  },
  {
    name: 'Hauz Khas Smash Court',
    areaIdx: 0,
    address: '22 SDA Market Lane, Hauz Khas',
    sports: ['Badminton', 'Table Tennis'],
    pricePerHour: 500,
    peakPricePerHour: 650,
    rating: 4.7,
    featured: false,
    amenities: ['Wooden Courts', 'AC Lounge', 'Equipment Rental', 'Drinking Water'],
    openHours: '06:00 - 22:00',
    description: '4 BWF-standard cushioned synthetic indoor badminton courts plus Olympic TT tables.',
  },
  {
    name: 'GK Hoops Dome',
    areaIdx: 3,
    address: 'M-Block Sports Ground, Greater Kailash II',
    sports: ['Basketball', 'Volleyball'],
    pricePerHour: 700,
    peakPricePerHour: 900,
    rating: 4.6,
    featured: false,
    amenities: ['Floodlights', 'Scoreboard', 'Washroom', 'Parking'],
    openHours: '06:00 - 22:30',
    description: 'Covered outdoor acrylic half & full basketball courts with pro breakaway rims.',
  },
  {
    name: 'Connaught Racquet Club',
    areaIdx: 1,
    address: 'Baba Kharak Singh Marg, Connaught Place',
    sports: ['Tennis', 'Padel', 'Badminton'],
    pricePerHour: 1100,
    peakPricePerHour: 1400,
    rating: 4.8,
    featured: true,
    amenities: ['Floodlights', 'Changing Room', 'Cafeteria', 'Equipment Rental', 'Parking'],
    openHours: '06:00 - 22:00',
    description: 'Central city clay/hard tennis courts and glass-walled panoramic Padel courts.',
  },
  {
    name: 'Vasant Kunj Box Arena',
    areaIdx: 4,
    address: 'Pocket B Community Grounds, Vasant Kunj',
    sports: ['Cricket', 'Football'],
    pricePerHour: 650,
    peakPricePerHour: 850,
    rating: 4.5,
    featured: false,
    amenities: ['Floodlights', 'Bowling Machine', 'Drinking Water', 'Parking'],
    openHours: '06:00 - 23:00',
    description: 'High-net box cricket arena with 30-yard turf strips and soft-ball/tennis-ball setups.',
  },
  {
    name: 'Noida Smash & Rally Hub',
    areaIdx: 7,
    address: 'Plot 9, Sector 18 Institutional Area, Noida',
    sports: ['Badminton', 'Table Tennis', 'Padel'],
    pricePerHour: 450,
    peakPricePerHour: 600,
    rating: 4.6,
    featured: false,
    amenities: ['AC Courts', 'Parking', 'Equipment Rental', 'Washroom'],
    openHours: '06:30 - 22:30',
    description: 'Air-conditioned indoor racquet sports hub right next to Noida Sector 18 metro.',
  },
  {
    name: 'CyberHub Padel & Turf',
    areaIdx: 9,
    address: 'DLF Phase 2 Sports Enclave, Gurugram',
    sports: ['Padel', 'Football', 'Basketball'],
    pricePerHour: 1200,
    peakPricePerHour: 1500,
    rating: 4.9,
    featured: true,
    amenities: ['Floodlights', 'Cafeteria', 'Changing Room', 'Valet Parking', 'Showers'],
    openHours: '06:00 - 23:30',
    description: 'Premium post-work sports social club with 2 Padel courts and a rooftop 5v5 pitch.',
  },
  {
    name: 'Dwarka Sports Pavilion',
    areaIdx: 5,
    address: 'Sector 11 Metro Sports Block, Dwarka',
    sports: ['Cricket', 'Volleyball', 'Football'],
    pricePerHour: 550,
    peakPricePerHour: 750,
    rating: 4.4,
    featured: false,
    amenities: ['Floodlights', 'Parking', 'Washroom', 'Drinking Water'],
    openHours: '05:30 - 22:30',
    description: 'Spacious community turf & sand volleyball court popular for weekend morning games.',
  },
  {
    name: 'Rohini Baseline Courts',
    areaIdx: 6,
    address: 'Sector 9 Recreation Park, Rohini',
    sports: ['Tennis', 'Badminton', 'Basketball'],
    pricePerHour: 400,
    peakPricePerHour: 550,
    rating: 4.5,
    featured: false,
    amenities: ['Floodlights', 'Drinking Water', 'Washroom'],
    openHours: '06:00 - 22:00',
    description: 'Affordable student-friendly floodlit courts near DTU and North West campus.',
  },
  {
    name: 'Indirapuram Net & Turf',
    areaIdx: 8,
    address: 'Ahinsa Khand 2, Indirapuram',
    sports: ['Cricket', 'Football', 'Volleyball'],
    pricePerHour: 600,
    peakPricePerHour: 800,
    rating: 4.5,
    featured: false,
    amenities: ['Floodlights', 'Parking', 'Drinking Water', 'First Aid'],
    openHours: '06:00 - 23:00',
    description: 'Crisp shock-pad turf with dual box cricket cages and night match lighting.',
  },
  {
    name: 'Saket Table & Shuttle Club',
    areaIdx: 2,
    address: 'J-Block Basement Studio, Saket',
    sports: ['Table Tennis', 'Badminton'],
    pricePerHour: 300,
    peakPricePerHour: 450,
    rating: 4.7,
    featured: false,
    amenities: ['AC Hall', 'Robot Sparring', 'Equipment Rental', 'Drinking Water'],
    openHours: '07:00 - 22:00',
    description: 'Focused indoor table tennis & shuttle arena with Stag tournament tables.',
  },
];

export async function seedDatabase() {
  const rng = createRng(20261202);
  const city = getCityConfig();
  console.log(`Seeding Pitch Pals for city: ${city.name} (${city.id})...`);

  // Clean tables in safe order
  await prisma.passwordResetToken.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.review.deleteMany();
  await prisma.rating.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversationParticipant.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.gameParticipant.deleteMany();
  await prisma.game.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.venueSlot.deleteMany();
  await prisma.favouriteVenue.deleteMany();
  await prisma.squadMember.deleteMany();
  await prisma.squad.deleteMany();
  await prisma.venue.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('Demo@1234', 10);

  // 1. Create Venue Owners
  const ownerConfigs = [
    { name: 'Vikram Malhotra', email: 'owner@demo.pitchpals.app', areaIdx: 0 },
    { name: 'Neha Sethi', email: 'neha.venues@demo.pitchpals.app', areaIdx: 1 },
    { name: 'Kabir Oberoi', email: 'kabir.venues@demo.pitchpals.app', areaIdx: 7 },
  ];

  const owners = [];
  for (let i = 0; i < ownerConfigs.length; i++) {
    const oc = ownerConfigs[i];
    const area = city.neighbourhoods[oc.areaIdx % city.neighbourhoods.length];
    const owner = await prisma.user.create({
      data: {
        name: oc.name,
        email: oc.email,
        passwordHash,
        role: 'VENUE_OWNER',
        area: area.name,
        lat: area.lat,
        lng: area.lng,
        bio: 'Partner turf & sports facility operator on Pitch Pals.',
        isDemo: true,
        onboardingCompleted: true,
        avatarColor: AVATAR_COLORS[i % AVATAR_COLORS.length],
        walletBalance: 5000,
      },
    });
    owners.push(owner);
  }

  // 2. Create 40 Players within ~8km of city center
  const players: Awaited<ReturnType<typeof prisma.user.create>>[] = [];
  for (let i = 0; i < 40; i++) {
    const name = PLAYER_NAMES[i];
    const first = name.split(' ')[0].toLowerCase().replace(/[^a-z]/g, '');
    const email =
      i === 0
        ? 'aarav@demo.pitchpals.app'
        : i === 1
          ? 'rohan@demo.pitchpals.app'
          : `${first}.${i}@demo.pitchpals.app`;

    // Spread players across central/south neighbourhoods within ~8 km for rich local matches
    const hood = city.neighbourhoods[i < 24 ? i % 5 : i % city.neighbourhoods.length];
    const jitterLat = (rng() - 0.5) * 0.028;
    const jitterLng = (rng() - 0.5) * 0.028;
    const lat = Math.round((hood.lat + jitterLat) * 10000) / 10000;
    const lng = Math.round((hood.lng + jitterLng) * 10000) / 10000;

    let sports;
    let college: string | null = COLLEGES[i % COLLEGES.length];
    let reliabilityScore = Math.round(64 + rng() * 35); // 64-99
    let gamesPlayed = Math.floor(2 + rng() * 18);
    let badges = ['First Game'];

    if (i === 0) {
      // Aarav Mehta - primary demo player
      college = 'IIT Delhi';
      reliabilityScore = 95;
      gamesPlayed = 12;
      badges = ['First Game', '10 Games', 'Campus Verified', 'Squad Captain'];
      sports = [
        { sport: 'Football', level: 'Intermediate', position: 'Midfield' },
        { sport: 'Badminton', level: 'Intermediate', position: 'Doubles Front' },
        { sport: 'Cricket', level: 'Beginner', position: 'All-rounder' },
      ];
    } else if (i === 1) {
      // Rohan Sharma (deck example: Striker)
      college = 'IIT Delhi';
      reliabilityScore = 96;
      gamesPlayed = 16;
      badges = ['First Game', '10 Games', 'Always On Time', 'Campus Verified'];
      sports = [
        { sport: 'Football', level: 'Advanced', position: 'Striker' },
        { sport: 'Cricket', level: 'Intermediate', position: 'Batter' },
      ];
    } else if (i === 2) {
      // Ananya Kapoor (deck example: Midfield)
      college = 'SRCC';
      reliabilityScore = 94;
      gamesPlayed = 14;
      badges = ['First Game', '10 Games', 'Always On Time'];
      sports = [
        { sport: 'Football', level: 'Intermediate', position: 'Midfield' },
        { sport: 'Badminton', level: 'Advanced', position: 'Doubles Back' },
      ];
    } else if (i === 3) {
      // Imran Ali (deck example: Defender)
      college = 'DTU';
      reliabilityScore = 92;
      gamesPlayed = 11;
      badges = ['First Game', '10 Games'];
      sports = [
        { sport: 'Football', level: 'Advanced', position: 'Defender' },
        { sport: 'Basketball', level: 'Intermediate', position: 'Forward' },
      ];
    } else {
      const s1 = SPORTS_LIST[i % SPORTS_LIST.length];
      const s2 = SPORTS_LIST[(i + 3) % SPORTS_LIST.length];
      const lv1 = SKILL_LEVELS[Math.floor(rng() * SKILL_LEVELS.length)];
      const lv2 = SKILL_LEVELS[Math.floor(rng() * SKILL_LEVELS.length)];
      const posList1 = SPORT_POSITIONS[s1] || ['Flex'];
      const posList2 = SPORT_POSITIONS[s2] || ['Flex'];
      sports = [
        { sport: s1, level: lv1, position: posList1[Math.floor(rng() * posList1.length)] },
        { sport: s2, level: lv2, position: posList2[Math.floor(rng() * posList2.length)] },
      ];
      if (gamesPlayed >= 10) badges.push('10 Games');
      if (reliabilityScore >= 93) badges.push('Always On Time');
    }

    const onTimeCount = Math.max(1, Math.round(gamesPlayed * (reliabilityScore / 100)));
    const totalRatings = Math.max(2, gamesPlayed);
    const ratingSum = Math.round(totalRatings * (4.1 + (reliabilityScore / 100) * 0.8));

    const player = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: 'PLAYER',
        college,
        campusVerified: i < 15 && college !== null,
        area: hood.name,
        lat: i === 0 ? city.neighbourhoods[0].lat : lat,
        lng: i === 0 ? city.neighbourhoods[0].lng : lng,
        radiusKm: 12,
        bio:
          i === 0
            ? 'IIT Delhi undergrad chasing fast-paced 5v5 football and evening badminton doubles.'
            : `${sports[0].level} ${sports[0].sport} player around ${hood.name}. Always up for reliable evening matches.`,
        sportsJson: JSON.stringify(sports),
        availabilityJson: JSON.stringify({
          weekdays: i % 2 === 0,
          weekends: true,
          slots: ['Evening (6-9 PM)', 'Night (9-11 PM)'],
        }),
        badgesJson: JSON.stringify(badges),
        reliabilityScore,
        gamesPlayed,
        onTimeCount,
        totalRatings,
        ratingSum,
        noShowCount: reliabilityScore < 75 ? 2 : 0,
        isPremium: i === 1 || i === 5,
        walletBalance: i < 3 ? 2500 : 1600,
        shareLocation: true,
        showOnline: true,
        isDemo: true,
        onboardingCompleted: true,
        avatarColor: AVATAR_COLORS[i % AVATAR_COLORS.length],
      },
    });
    players.push(player);
  }

  // 3. Create 12 Venues + 7 days of slots
  const slotTimes = [
    ['06:00', '07:00'],
    ['07:00', '08:00'],
    ['17:00', '18:00'],
    ['18:00', '19:00'],
    ['19:00', '20:00'],
    ['20:00', '21:00'],
    ['21:00', '22:00'],
  ];

  const venues = [];
  for (let i = 0; i < VENUE_TEMPLATES.length; i++) {
    const vt = VENUE_TEMPLATES[i];
    const owner = owners[i < 4 ? 0 : i < 8 ? 1 : 2];
    const hood = city.neighbourhoods[vt.areaIdx % city.neighbourhoods.length];
    const lat = Math.round((hood.lat + ((i % 3) - 1) * 0.005) * 10000) / 10000;
    const lng = Math.round((hood.lng + ((i % 2) - 0.5) * 0.006) * 10000) / 10000;

    const venue = await prisma.venue.create({
      data: {
        ownerId: owner.id,
        name: vt.name,
        area: hood.name,
        address: vt.address,
        lat,
        lng,
        sportsJson: JSON.stringify(vt.sports),
        pricePerHour: vt.pricePerHour,
        peakPricePerHour: vt.peakPricePerHour,
        rating: vt.rating,
        amenitiesJson: JSON.stringify(vt.amenities),
        openHours: vt.openHours,
        featured: vt.featured,
        description: vt.description,
      },
    });
    venues.push(venue);

    const slotRows = [];
    for (let d = 0; d < 7; d++) {
      const dateStr = getLocalDateStr(d);
      for (let t = 0; t < slotTimes.length; t++) {
        const [startTime, endTime] = slotTimes[t];
        const discountPct = t <= 1 && d % 2 === 0 ? 20 : 0;
        slotRows.push({
          venueId: venue.id,
          date: dateStr,
          startTime,
          endTime,
          isBlocked: false,
          discountPct,
        });
      }
    }
    await prisma.venueSlot.createMany({ data: slotRows });
  }

  // Favourite Green Field Turf for Aarav
  await prisma.favouriteVenue.create({
    data: { userId: players[0].id, venueId: venues[0].id },
  });

  // 4. Seed Reviews across venues
  const reviewTexts = [
    'Crisp shock-absorbing turf and bright floodlights. Zero puddles even after light rain.',
    'Super easy check-in with the Pitch Pals booking code. Changing rooms were clean.',
    'Great vibe for evening 5v5s! Parking right outside the gate.',
    'Courts have awesome grip and shuttle visibility is spot on.',
    'Loved the off-peak morning discount for our college squad session.',
  ];
  for (let i = 0; i < venues.length; i++) {
    for (let r = 0; r < 2; r++) {
      const reviewer = players[(i * 3 + r + 1) % players.length];
      await prisma.review.create({
        data: {
          venueId: venues[i].id,
          userId: reviewer.id,
          rating: r === 0 ? 5 : 4,
          comment: reviewTexts[(i + r) % reviewTexts.length],
        },
      });
    }
  }

  // 5. Create Squads across colleges for Campus Ladder
  const squadSpecs = [
    {
      name: 'IITD Night Owls',
      sport: 'Football',
      crest: 'shield',
      captain: players[0],
      college: 'IIT Delhi',
      recurringSlot: 'Wed & Sat · 7:00 PM',
      points: 680,
      description: 'IIT Delhi evening 5v5 & 7v7 football regulars. High attendance, clean play.',
      members: [players[0], players[1], players[3], players[6], players[10]],
      invited: [players[14]],
    },
    {
      name: 'South Delhi Strikers',
      sport: 'Football',
      crest: 'bolt',
      captain: players[1],
      college: 'IIT Delhi',
      recurringSlot: 'Sundays · 8:00 PM',
      points: 740,
      description: 'Competitive 5v5 squad playing at Turf Arena & Green Field Turf.',
      members: [players[1], players[2], players[3], players[8]],
      invited: [players[0]], // Aarav has 1 pending squad invite!
    },
    {
      name: 'SRCC Smashers',
      sport: 'Badminton',
      crest: 'wing',
      captain: players[2],
      college: 'SRCC',
      recurringSlot: 'Tue & Fri · 6:00 PM',
      points: 610,
      description: 'Doubles badminton crew always looking for tight 3-set matches.',
      members: [players[2], players[5], players[9], players[13]],
      invited: [],
    },
    {
      name: 'DTU Turf Titans',
      sport: 'Cricket',
      crest: 'crown',
      captain: players[3],
      college: 'DTU',
      recurringSlot: 'Saturdays · 6:00 PM',
      points: 590,
      description: 'Box cricket specialists hunting 6-over turf shootouts.',
      members: [players[3], players[4], players[7], players[12]],
      invited: [],
    },
    {
      name: 'NSUT Hoops Collective',
      sport: 'Basketball',
      crest: 'diamond',
      captain: players[12],
      college: 'NSUT',
      recurringSlot: 'Thursdays · 7:00 PM',
      points: 520,
      description: 'Full-court 5v5 & streetball runs around South & West Delhi.',
      members: [players[12], players[16], players[20], players[24]],
      invited: [],
    },
    {
      name: 'Ashoka Rally Aces',
      sport: 'Padel',
      crest: 'torch',
      captain: players[8],
      college: 'Ashoka University',
      recurringSlot: 'Sundays · 5:00 PM',
      points: 470,
      description: 'Weekend Padel & Tennis doubles ladder.',
      members: [players[8], players[15], players[19]],
      invited: [],
    },
  ];

  const squads = [];
  for (const sp of squadSpecs) {
    const squad = await prisma.squad.create({
      data: {
        name: sp.name,
        sport: sp.sport,
        crest: sp.crest,
        captainId: sp.captain.id,
        college: sp.college,
        recurringSlot: sp.recurringSlot,
        points: sp.points,
        description: sp.description,
        members: {
          create: [
            ...sp.members.map((m, idx) => ({
              userId: m.id,
              role: idx === 0 ? 'CAPTAIN' : 'MEMBER',
              position: idx === 0 ? 'Captain' : 'Starter',
              status: 'ACTIVE',
            })),
            ...sp.invited.map((m) => ({
              userId: m.id,
              role: 'MEMBER',
              position: 'Midfield',
              status: 'INVITED',
            })),
          ],
        },
        conversation: {
          create: {
            type: 'SQUAD',
            title: `${sp.name} · Squad Chat`,
            participants: {
              create: sp.members.map((m) => ({ userId: m.id })),
            },
          },
        },
      },
      include: { conversation: true },
    });
    squads.push(squad);
  }

  // 6. Create 30 Games across sports and statuses
  const gameSpecs: Array<{
    title: string;
    sport: string;
    venueIdx: number;
    hostIdx: number;
    dayOffset: number;
    startTime: string;
    endTime: string;
    playersNeeded: number;
    participantIdxs: number[];
    skillMin: string;
    skillMax: string;
    status: string;
    visibility?: string;
    notes?: string;
  }> = [
    // Game 0: Aarav's upcoming confirmed game (deck example!)
    {
      title: 'Football 5v5 · Turf Arena',
      sport: 'Football',
      venueIdx: 1,
      hostIdx: 1,
      dayOffset: 0,
      startTime: '19:00',
      endTime: '20:00',
      playersNeeded: 10,
      participantIdxs: [1, 0, 2, 3, 4, 6, 8, 10, 14, 18],
      skillMin: 'Intermediate',
      skillMax: 'Advanced',
      status: 'VENUE_CONFIRMED',
      notes: 'Bring turf studs or Astro shoes. Bibs provided at Turf Arena gate.',
    },
    // Game 1: Open game matching Aarav (Football)
    {
      title: 'Football 5v5 · Green Field Turf',
      sport: 'Football',
      venueIdx: 0,
      hostIdx: 2,
      dayOffset: 1,
      startTime: '19:00',
      endTime: '20:00',
      playersNeeded: 10,
      participantIdxs: [2, 1, 3, 6, 10, 14, 22],
      skillMin: 'Beginner',
      skillMax: 'Advanced',
      status: 'FILLING',
      notes: 'Need 3 more players! Friendly competitive pace, equal game time.',
    },
    // Game 2: Open game matching Aarav (Badminton Doubles)
    {
      title: 'Badminton Doubles · Smash Court',
      sport: 'Badminton',
      venueIdx: 2,
      hostIdx: 5,
      dayOffset: 1,
      startTime: '20:00',
      endTime: '21:00',
      playersNeeded: 4,
      participantIdxs: [5, 2, 9],
      skillMin: 'Intermediate',
      skillMax: 'Advanced',
      status: 'FILLING',
      notes: 'Yonex Mavis 350 shuttles ready. Need 1 more for doubles rotation!',
    },
    // Game 3: Box Cricket (deck example)
    {
      title: 'Box Cricket · Green Field Turf',
      sport: 'Cricket',
      venueIdx: 0,
      hostIdx: 3,
      dayOffset: 2,
      startTime: '18:00',
      endTime: '19:00',
      playersNeeded: 12,
      participantIdxs: [3, 4, 7, 12, 16, 20],
      skillMin: 'Beginner',
      skillMax: 'Intermediate',
      status: 'FILLING',
      notes: '6v6 soft-tennis ball shootout. Batting + bowling rotation for all.',
    },
    // Game 4: Played game from yesterday (for Aarav's history / ratings)
    {
      title: 'Weekend Turf Clash 5v5',
      sport: 'Football',
      venueIdx: 0,
      hostIdx: 0,
      dayOffset: -1,
      startTime: '19:00',
      endTime: '20:00',
      playersNeeded: 8,
      participantIdxs: [0, 1, 2, 3, 6, 8, 10, 14],
      skillMin: 'Intermediate',
      skillMax: 'Advanced',
      status: 'PLAYED',
      notes: 'Tight 6-5 finish under the Hauz Khas floodlights!',
    },
    // Game 5: Cancelled game (auto-refunded demo history)
    {
      title: 'Early Bird 5v5 · Rainout',
      sport: 'Football',
      venueIdx: 5,
      hostIdx: 4,
      dayOffset: -2,
      startTime: '06:00',
      endTime: '07:00',
      playersNeeded: 10,
      participantIdxs: [4, 0, 7],
      skillMin: 'Beginner',
      skillMax: 'Intermediate',
      status: 'CANCELLED',
      notes: 'Squad only reached 3/10 by deadline — automatically refunded to wallets.',
    },
  ];

  // Generate 24 more diverse games across all 8 sports & statuses
  const extraTitles: Record<string, string[]> = {
    Football: ['Evening 5v5 Kickabout', 'Campus Derby 6v6', 'Sunday Turf Meetup', 'Floodlight 5v5'],
    Cricket: ['8-Over Box Cricket', 'Midweek Turf T10', 'Corporate Box Cricket', 'Dawn Box Bash'],
    Badminton: ['Shuttle Doubles Rally', 'Quick Singles Ladder', 'Mixed Doubles Smash'],
    Basketball: ['3v3 Half-Court Run', 'Full Court 5v5 Scrimmage', 'Sunset Hoops Session'],
    Tennis: ['Baseline Singles Match', 'Weekend Doubles Set', 'Clay Court Rally'],
    Volleyball: ['6v6 Net Showdown', 'Evening Smash & Dig', 'Weekend Spike Session'],
    Padel: ['Glass Court Padel Doubles', 'After-Work Padel Social', 'Padel Rally Hour'],
    'Table Tennis': ['Spin & Smash Ladder', 'Quick Doubles TT', 'Evening Ping Pong Run'],
  };

  for (let idx = 6; idx < 30; idx++) {
    const sport = SPORTS_LIST[idx % SPORTS_LIST.length];
    // Pick a venue supporting this sport or fallback
    const matchingVenueIdx = venues.findIndex((v) => v.sportsJson.includes(sport));
    const venueIdx = matchingVenueIdx >= 0 ? matchingVenueIdx : idx % venues.length;
    const hostIdx = 1 + (idx % 25);
    const dayOffset = (idx % 5); // today .. +4
    const timeSlot = slotTimes[(idx + 2) % slotTimes.length];
    const playersNeeded =
      sport === 'Badminton' || sport === 'Tennis' || sport === 'Padel' || sport === 'Table Tennis'
        ? 4
        : sport === 'Basketball'
          ? 6
          : sport === 'Volleyball'
            ? 8
            : 10;

    let status = 'FILLING';
    let count = Math.max(2, Math.floor(playersNeeded * 0.6));
    if (idx % 7 === 0) {
      status = 'OPEN';
      count = 1;
    } else if (idx % 6 === 0) {
      status = 'SQUAD_FULL';
      count = playersNeeded;
    } else if (idx % 5 === 0) {
      status = 'VENUE_CONFIRMED';
      count = playersNeeded;
    } else if (idx === 28) {
      status = 'PLAYED';
      count = playersNeeded;
    }

    const participantIdxs = [hostIdx];
    for (let k = 1; k < count; k++) {
      participantIdxs.push((hostIdx + k * 2) % players.length);
    }

    const titleBank = extraTitles[sport] || [`${sport} Meetup`];
    const title = `${titleBank[idx % titleBank.length]}`;

    gameSpecs.push({
      title,
      sport,
      venueIdx,
      hostIdx,
      dayOffset,
      startTime: timeSlot[0],
      endTime: timeSlot[1],
      playersNeeded,
      participantIdxs: Array.from(new Set(participantIdxs)),
      skillMin: idx % 3 === 0 ? 'Beginner' : 'Intermediate',
      skillMax: idx % 4 === 0 ? 'Competitive' : 'Advanced',
      status,
      visibility: idx % 8 === 0 ? 'COLLEGE_ONLY' : 'PUBLIC',
      notes: 'Skill-verified Pitch Pals run. Split cost held safely until squad fills.',
    });
  }

  const createdGames = [];
  for (let i = 0; i < gameSpecs.length; i++) {
    const gs = gameSpecs[i];
    const venue = venues[gs.venueIdx];
    const host = players[gs.hostIdx];
    const dateStr = getLocalDateStr(gs.dayOffset);
    const hour = Number(gs.startTime.split(':')[0]);
    const totalCost = hour >= 18 && hour <= 21 ? venue.peakPricePerHour : venue.pricePerHour;
    const costPerHead = Math.ceil(totalCost / gs.playersNeeded);
    const posOptions = SPORT_POSITIONS[gs.sport] || ['Flex'];
    const positionsList = Array.from(
      { length: gs.playersNeeded },
      (_, pIdx) => posOptions[pIdx % posOptions.length]
    );

    const game = await prisma.game.create({
      data: {
        hostId: host.id,
        venueId: venue.id,
        sport: gs.sport,
        title: gs.title,
        date: dateStr,
        startTime: gs.startTime,
        endTime: gs.endTime,
        playersNeeded: gs.playersNeeded,
        skillMin: gs.skillMin,
        skillMax: gs.skillMax,
        visibility: gs.visibility || 'PUBLIC',
        collegeFilter: gs.visibility === 'COLLEGE_ONLY' ? host.college : null,
        costPerHead,
        totalCost,
        status: gs.status,
        squadDeadline: getDeadlineDate(dateStr, gs.startTime),
        recurringWeekly: i % 4 === 0,
        positionsJson: JSON.stringify(positionsList),
        notes: gs.notes || null,
      },
    });
    createdGames.push({ game, gs, venue, totalCost });

    const paymentStatus =
      gs.status === 'CANCELLED'
        ? 'REFUNDED'
        : gs.status === 'VENUE_CONFIRMED' || gs.status === 'PLAYED' || gs.status === 'SQUAD_FULL'
          ? 'CHARGED'
          : 'HELD';

    for (let pIdx = 0; pIdx < gs.participantIdxs.length; pIdx++) {
      const pUser = players[gs.participantIdxs[pIdx]];
      await prisma.gameParticipant.create({
        data: {
          gameId: game.id,
          userId: pUser.id,
          position: positionsList[pIdx % positionsList.length],
          status: 'JOINED',
          paymentStatus,
        },
      });
    }

    // Create game conversation
    const conv = await prisma.conversation.create({
      data: {
        type: 'GAME',
        title: `${gs.title} · ${venue.area}`,
        gameId: game.id,
        participants: {
          create: gs.participantIdxs.map((uidx) => ({
            userId: players[uidx].id,
            unreadCount: i === 0 && players[uidx].id === players[0].id ? 1 : 0,
          })),
        },
      },
    });

    // If VENUE_CONFIRMED or PLAYED, create a Booking and link slot
    if (gs.status === 'VENUE_CONFIRMED' || gs.status === 'PLAYED') {
      const bookingCode = `PP-${String(1000 + i * 37)}`;
      const booking = await prisma.booking.create({
        data: {
          venueId: venue.id,
          userId: host.id,
          gameId: game.id,
          squadId: i === 0 ? squads[1].id : i === 4 ? squads[0].id : null,
          date: dateStr,
          startTime: gs.startTime,
          endTime: gs.endTime,
          headcount: gs.participantIdxs.length,
          totalAmount: totalCost,
          commissionAmount: Math.round(totalCost * 0.12),
          status: gs.status === 'PLAYED' ? 'COMPLETED' : 'CONFIRMED',
          paymentMethod: 'WALLET',
          bookingCode,
        },
      });

      const slot = await prisma.venueSlot.findFirst({
        where: { venueId: venue.id, date: dateStr, startTime: gs.startTime, bookingId: null },
      });
      if (slot) {
        await prisma.venueSlot.update({ where: { id: slot.id }, data: { bookingId: booking.id } });
      }
    }

    // Seed messages in Aarav's main game chat (Game 0)
    if (i === 0) {
      await prisma.message.createMany({
        data: [
          {
            conversationId: conv.id,
            senderId: players[1].id,
            content: 'Squad is officially 10/10! Turf Arena slot for 7:00 PM is locked.',
            messageType: 'TEXT',
          },
          {
            conversationId: conv.id,
            senderId: players[2].id,
            content: 'Awesome! Bringing bibs and two match balls. Reach 10 mins early?',
            messageType: 'TEXT',
          },
          {
            conversationId: conv.id,
            senderId: players[3].id,
            content: 'Count me in — parking at Gate 2 is open.',
            messageType: 'TEXT',
          },
        ],
      });
    }
  }

  // Additional realistic bookings across Owner 1's venues for rich Venue Analytics
  for (let d = 0; d < 5; d++) {
    const v = venues[d % 4];
    const dateStr = getLocalDateStr(d);
    const slot = await prisma.venueSlot.findFirst({
      where: { venueId: v.id, date: dateStr, bookingId: null },
      orderBy: { startTime: 'desc' },
    });
    if (slot) {
      const booking = await prisma.booking.create({
        data: {
          venueId: v.id,
          userId: players[(d + 2) % 10].id,
          squadId: squads[d % squads.length].id,
          date: dateStr,
          startTime: slot.startTime,
          endTime: slot.endTime,
          headcount: 8 + (d % 3) * 2,
          totalAmount: v.peakPricePerHour,
          commissionAmount: Math.round(v.peakPricePerHour * 0.12),
          status: d === 0 ? 'CONFIRMED' : 'CONFIRMED',
          paymentMethod: 'UPI',
          bookingCode: `PP-V${900 + d}`,
        },
      });
      await prisma.venueSlot.update({ where: { id: slot.id }, data: { bookingId: booking.id } });
    }
  }

  // 7. Seed 1:1 Direct chats & Squad chat messages for Aarav
  const dmRohan = await prisma.conversation.create({
    data: {
      type: 'DIRECT',
      participants: {
        create: [
          { userId: players[0].id, unreadCount: 1 },
          { userId: players[1].id, unreadCount: 0 },
        ],
      },
      messages: {
        create: [
          {
            senderId: players[0].id,
            content: 'Hey Rohan, playing tonight at Turf Arena?',
            messageType: 'TEXT',
          },
          {
            senderId: players[1].id,
            content: '100%! Also sent you an invite to South Delhi Strikers — check your Squads tab.',
            messageType: 'TEXT',
          },
        ],
      },
    },
  });

  await prisma.conversation.create({
    data: {
      type: 'DIRECT',
      participants: {
        create: [
          { userId: players[0].id, unreadCount: 0 },
          { userId: players[2].id, unreadCount: 0 },
        ],
      },
      messages: {
        create: [
          {
            senderId: players[2].id,
            content: 'We need one more for Badminton Doubles tomorrow at Hauz Khas Smash Court!',
            messageType: 'TEXT',
          },
        ],
      },
    },
  });

  if (squads[0].conversation) {
    await prisma.message.createMany({
      data: [
        {
          conversationId: squads[0].conversation.id,
          senderId: players[3].id,
          content: 'Who is down for Saturday 7 PM recurring turf slot?',
          messageType: 'TEXT',
        },
        {
          conversationId: squads[0].conversation.id,
          senderId: players[0].id,
          content: 'Locked in! Let us fill the last couple spots via Pitch Pals match.',
          messageType: 'TEXT',
        },
      ],
    });
  }

  // 8. Seed Wallet Transactions for Aarav
  await prisma.transaction.createMany({
    data: [
      {
        userId: players[0].id,
        type: 'TOPUP',
        amount: 2000,
        description: 'Initial Pitch Pals wallet top-up via UPI',
      },
      {
        userId: players[0].id,
        type: 'CHARGE',
        amount: 120,
        description: 'Football 5v5 · Turf Arena (Squad Full -> Venue Confirmed)',
        gameId: createdGames[0].game.id,
      },
      {
        userId: players[0].id,
        type: 'REFUND',
        amount: 85,
        description: 'Auto-refund: Early Bird 5v5 · Rainout missed squad deadline',
        gameId: createdGames[5].game.id,
      },
    ],
  });

  // 9. Seed Notifications for Aarav and Venue Owner
  await prisma.notification.createMany({
    data: [
      {
        userId: players[0].id,
        type: 'VENUE_CONFIRMED',
        title: 'Squad full! Football 5v5 · Turf Arena confirmed',
        body: 'Turf Arena is locked for tonight at 19:00. All 10 spots filled!',
        link: `/app/games/${createdGames[0].game.id}`,
      },
      {
        userId: players[0].id,
        type: 'SQUAD_INVITE',
        title: 'Squad invite: South Delhi Strikers',
        body: 'Rohan Sharma invited you to join South Delhi Strikers (Football).',
        link: '/app/squads',
      },
      {
        userId: players[0].id,
        type: 'NEW_MESSAGE',
        title: 'Message from Rohan Sharma',
        body: '100%! Also sent you an invite to South Delhi Strikers — check your Squads tab.',
        link: `/app/chat?c=${dmRohan.id}`,
      },
      {
        userId: owners[0].id,
        type: 'NEW_BOOKING',
        title: 'Squad confirmed at Turf Arena',
        body: 'Football 5v5 · Turf Arena (10 players) locked 19:00-20:00.',
        link: '/venue',
      },
    ],
  });

  console.log('Seed completed cleanly!');
  console.log('Demo credentials:');
  console.log('  Player 1:    aarav@demo.pitchpals.app / Demo@1234');
  console.log('  Player 2:    rohan@demo.pitchpals.app / Demo@1234');
  console.log('  Venue Owner: owner@demo.pitchpals.app / Demo@1234');
}

const isDirectRun =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  seedDatabase()
    .catch((e) => {
      console.error('Seed error:', e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
