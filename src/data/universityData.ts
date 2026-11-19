export interface Faculty {
  id: string;
  name: string;
  dean: string;
  description: string;
  departmentsCount: number;
  programsCount: number;
  iconName: string;
  departments: string[];
}

export interface Department {
  id: string;
  name: string;
  faculty: string;
  head: string;
  description: string;
  established: string;
  programs: string[];
}

export interface ProgramDegree {
  id: string;
  title: string;
  code: string;
  level: 'Undergraduate' | 'Postgraduate' | 'Doctoral';
  faculty: string;
  department: string;
  duration: string;
  creditHours: number;
  feePerSemester: string;
  description: string;
  eligibility: string;
  careers: string[];
}

export interface LeadershipMember {
  id: string;
  name: string;
  title: string;
  office: string;
  qualification: string;
  bio: string;
  email: string;
}

export interface TuitionFeeStructure {
  programLevel: string;
  admissionFee: string;
  tuitionFeePerCredit: string;
  libraryFee: string;
  examinationFee: string;
  laboratoryFee: string;
  securityDeposit: string;
  sampleTotalPerSemester: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  category: 'Academic' | 'Examination' | 'Admission' | 'Holiday' | 'Registration';
  description: string;
}

export interface ResearchCenter {
  id: string;
  title: string;
  director: string;
  focusArea: string;
  description: string;
  publicationsCount: number;
  projectsActive: number;
}

export interface CampusFacility {
  id: string;
  name: string;
  category: 'Academic' | 'Sports' | 'Residential' | 'Healthcare' | 'Recreation';
  location: string;
  timings: string;
  description: string;
  features: string[];
}

export interface UniversityNews {
  id: string;
  title: string;
  date: string;
  category: 'Academics' | 'Research' | 'Campus Life' | 'Admissions';
  summary: string;
  author: string;
  content: string;
}

export interface UniversityEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  category: 'Conference' | 'Workshop' | 'Seminar' | 'Cultural' | 'Sports';
  description: string;
  organizer: string;
}

export interface FaqItem {
  id: string;
  category: 'Admissions' | 'Academics' | 'Fee & Scholarships' | 'Campus Life' | 'International';
  question: string;
  answer: string;
}

export const facultiesData: Faculty[] = [
  {
    id: 'computing-it',
    name: 'Faculty of Computing and Information Technology',
    dean: 'Prof. Dr. Tariq Mahmood',
    description: 'Pioneering cutting-edge education in artificial intelligence, software engineering, cyber security, and data analytics.',
    departmentsCount: 3,
    programsCount: 6,
    iconName: 'Cpu',
    departments: ['Department of Computer Science', 'Department of Software Engineering', 'Department of Information Technology'],
  },
  {
    id: 'engineering',
    name: 'Faculty of Engineering and Technology',
    dean: 'Prof. Dr. Zahid Hussain',
    description: 'Empowering future engineers with rigorous analytical foundations and modern laboratory research experiences.',
    departmentsCount: 4,
    programsCount: 7,
    iconName: 'Wrench',
    departments: ['Electrical Engineering', 'Mechanical Engineering', 'Civil Engineering', 'Computer Engineering'],
  },
  {
    id: 'management-sciences',
    name: 'Faculty of Management and Social Sciences',
    dean: 'Dr. Farhana Siddiqui',
    description: 'Fostering ethical leadership, innovative entrepreneurship, and quantitative market acumen.',
    departmentsCount: 3,
    programsCount: 5,
    iconName: 'Briefcase',
    departments: ['Business Administration', 'Economics and Finance', 'Media and Communications'],
  },
  {
    id: 'basic-applied-sciences',
    name: 'Faculty of Sciences and Mathematics',
    dean: 'Prof. Dr. Aslam Pervez',
    description: 'Advancing foundational scientific discovery across mathematical modeling, materials science, and biotechnology.',
    departmentsCount: 3,
    programsCount: 4,
    iconName: 'Atom',
    departments: ['Department of Mathematics', 'Department of Physics', 'Department of Biotechnology'],
  },
];

export const departmentsData: Department[] = [
  {
    id: 'cs',
    name: 'Department of Computer Science',
    faculty: 'Faculty of Computing and Information Technology',
    head: 'Dr. Imran Khan',
    established: '2005',
    description: 'Dedicated to excellence in foundational computer science, machine learning, systems architecture, and distributed computing.',
    programs: ['BS Computer Science', 'MS Computer Science', 'PhD Computer Science'],
  },
  {
    id: 'se',
    name: 'Department of Software Engineering',
    faculty: 'Faculty of Computing and Information Technology',
    head: 'Dr. Hina Fatima',
    established: '2010',
    description: 'Specializing in enterprise systems, agile methodologies, software architecture, DevOps, and quality assurance engineering.',
    programs: ['BS Software Engineering', 'MS Software Engineering'],
  },
  {
    id: 'ee',
    name: 'Department of Electrical Engineering',
    faculty: 'Faculty of Engineering and Technology',
    head: 'Dr. Shahzad Afzal',
    established: '2007',
    description: 'Focusing on telecommunications, power systems, signal processing, embedded IoT, and renewable energy grids.',
    programs: ['BS Electrical Engineering', 'MS Electrical Engineering'],
  },
  {
    id: 'bba',
    name: 'Department of Business Administration',
    faculty: 'Faculty of Management and Social Sciences',
    head: 'Dr. Bilal Ahmed',
    established: '2006',
    description: 'Preparing analytical business managers, startup founders, and financial analysts for global corporate challenges.',
    programs: ['BBA Honors', 'MBA Executive', 'MS Management Sciences'],
  },
];

export const degreeProgrammesData: ProgramDegree[] = [
  {
    id: 'bscs',
    title: 'Bachelor of Science in Computer Science',
    code: 'BS-CS',
    level: 'Undergraduate',
    faculty: 'Faculty of Computing and Information Technology',
    department: 'Department of Computer Science',
    duration: '4 Years (8 Semesters)',
    creditHours: 134,
    feePerSemester: 'PKR 85,000',
    description: 'A comprehensive curriculum covering computational theory, algorithms, software design, artificial intelligence, and operating systems.',
    eligibility: 'Higher Secondary Certificate (HSC) Pre-Engineering or ICS with minimum 60% marks or equivalent qualification.',
    careers: ['Software Engineer', 'AI Specialist', 'Data Scientist', 'Systems Architect', 'Cloud Solutions Engineer'],
  },
  {
    id: 'bsse',
    title: 'Bachelor of Science in Software Engineering',
    code: 'BS-SE',
    level: 'Undergraduate',
    faculty: 'Faculty of Computing and Information Technology',
    department: 'Department of Software Engineering',
    duration: '4 Years (8 Semesters)',
    creditHours: 136,
    feePerSemester: 'PKR 85,000',
    description: 'Focuses on the engineering principles of software creation, lifecycle design, test automation, and enterprise deployment.',
    eligibility: 'HSC Pre-Engineering / ICS with minimum 60% marks or mathematics background.',
    careers: ['Full-Stack Developer', 'QA Lead', 'DevOps Specialist', 'Product Manager', 'Solutions Architect'],
  },
  {
    id: 'bsee',
    title: 'Bachelor of Science in Electrical Engineering',
    code: 'BS-EE',
    level: 'Undergraduate',
    faculty: 'Faculty of Engineering and Technology',
    department: 'Department of Electrical Engineering',
    duration: '4 Years (8 Semesters)',
    creditHours: 138,
    feePerSemester: 'PKR 92,000',
    description: 'Accredited program emphasizing circuit analysis, power systems, digital hardware design, and telecommunications.',
    eligibility: 'HSC Pre-Engineering with minimum 60% marks.',
    careers: ['Power Systems Engineer', 'Embedded Hardware Developer', 'RF Engineer', 'Automation Consultant'],
  },
  {
    id: 'bba',
    title: 'Bachelor of Business Administration',
    code: 'BBA',
    level: 'Undergraduate',
    faculty: 'Faculty of Management and Social Sciences',
    department: 'Department of Business Administration',
    duration: '4 Years (8 Semesters)',
    creditHours: 132,
    feePerSemester: 'PKR 78,000',
    description: 'Equips students with modern organizational leadership, financial strategy, brand marketing, and data-driven decision-making.',
    eligibility: 'Intermediate or equivalent 12 years education with minimum 50% marks in any stream.',
    careers: ['Business Consultant', 'Marketing Manager', 'Financial Analyst', 'Operations Lead', 'Entrepreneur'],
  },
  {
    id: 'mscs',
    title: 'Master of Science in Computer Science',
    code: 'MS-CS',
    level: 'Postgraduate',
    faculty: 'Faculty of Computing and Information Technology',
    department: 'Department of Computer Science',
    duration: '2 Years (4 Semesters)',
    creditHours: 30,
    feePerSemester: 'PKR 65,000',
    description: 'Research-focused degree tackling neural networks, quantum computing models, distributed databases, and high-performance computing.',
    eligibility: '16-year degree in Computer Science, Software Engineering or related discipline with minimum 2.5/4.0 CGPA.',
    careers: ['Senior ML Researcher', 'Principal Architect', 'Data Science Director', 'Academic Faculty'],
  },
];

export const leadershipData: LeadershipMember[] = [
  {
    id: 'vc',
    name: 'Prof. Dr. Amina Rahman',
    title: 'Vice-Chancellor',
    office: 'Office of the Vice-Chancellor',
    qualification: 'PhD in Computer Systems (Cambridge), Post-Doc (MIT)',
    bio: 'Prof. Rahman has served the university leadership for over two decades, spearheading academic digitisation, university-industry linkages, and international research consortiums.',
    email: 'vc@example.com',
  },
  {
    id: 'pro-vc',
    name: 'Prof. Dr. Zahid Hussain',
    title: 'Pro Vice-Chancellor (Academic & Research)',
    office: 'Academic Affairs Directorate',
    qualification: 'PhD in Electrical Engineering (Imperial College London)',
    bio: 'Oversees faculty development, curriculum standardisation, quality assurance councils, and interdisciplinary doctoral grants.',
    email: 'academic.provc@example.com',
  },
  {
    id: 'registrar',
    name: 'Dr. Malik Daniyal',
    title: 'Registrar',
    office: 'Office of the Registrar',
    qualification: 'PhD in Educational Administration',
    bio: 'Responsible for statutory governance, university records, student enrolment compliance, convocation proceedings, and university policy execution.',
    email: 'registrar@example.com',
  },
  {
    id: 'controller',
    name: 'Syed Tanveer Kazmi',
    title: 'Controller of Examinations',
    office: 'Examinations Department',
    qualification: 'MPhil in Quantitative Methods',
    bio: 'Maintains examination integrity, results verification, official transcript processing, and merit ranking verification.',
    email: 'controller.exam@example.com',
  },
];

export const tuitionFeeData: TuitionFeeStructure[] = [
  {
    programLevel: 'Undergraduate (BS Programs)',
    admissionFee: 'PKR 15,000 (One-Time)',
    tuitionFeePerCredit: 'PKR 4,500',
    libraryFee: 'PKR 2,500 / Semester',
    examinationFee: 'PKR 4,000 / Semester',
    laboratoryFee: 'PKR 6,000 / Semester',
    securityDeposit: 'PKR 10,000 (Refundable)',
    sampleTotalPerSemester: 'PKR 85,000 – 92,000',
  },
  {
    programLevel: 'Postgraduate (MS / MPhil Programs)',
    admissionFee: 'PKR 20,000 (One-Time)',
    tuitionFeePerCredit: 'PKR 6,000',
    libraryFee: 'PKR 3,000 / Semester',
    examinationFee: 'PKR 5,000 / Semester',
    laboratoryFee: 'PKR 5,000 / Semester',
    securityDeposit: 'PKR 10,000 (Refundable)',
    sampleTotalPerSemester: 'PKR 65,000 – 72,000',
  },
  {
    programLevel: 'Doctoral (PhD Programs)',
    admissionFee: 'PKR 25,000 (One-Time)',
    tuitionFeePerCredit: 'PKR 5,000',
    libraryFee: 'PKR 4,000 / Semester',
    examinationFee: 'PKR 8,000 / Semester',
    laboratoryFee: 'PKR 7,500 / Semester',
    securityDeposit: 'PKR 15,000 (Refundable)',
    sampleTotalPerSemester: 'PKR 58,000 – 68,000',
  },
];

export const calendarEventsData: CalendarEvent[] = [
  {
    id: 'cal-1',
    title: 'Commencement of Fall 2026 Semester Classes',
    date: 'September 1, 2026',
    category: 'Academic',
    description: 'Classes begin for all undergraduate and postgraduate cohorts across all campuses.',
  },
  {
    id: 'cal-2',
    title: 'Last Date for Course Add / Drop',
    date: 'September 15, 2026',
    category: 'Registration',
    description: 'Students may modify their semester course registration through the student portal.',
  },
  {
    id: 'cal-3',
    title: 'Mid-Term Examinations',
    date: 'October 26 – November 2, 2026',
    category: 'Examination',
    description: 'Centrally scheduled mid-semester evaluations.',
  },
  {
    id: 'cal-4',
    title: 'Spring 2027 Admission Applications Open',
    date: 'November 10, 2026',
    category: 'Admission',
    description: 'Online application portal opens for the upcoming Spring intake.',
  },
  {
    id: 'cal-5',
    title: 'Final Examination Session',
    date: 'January 4 – January 16, 2027',
    category: 'Examination',
    description: 'End-semester examinations and final project presentations.',
  },
];

export const researchCentersData: ResearchCenter[] = [
  {
    id: 'ai-lab',
    title: 'Center for Artificial Intelligence & Robotics',
    director: 'Dr. Farooq Tariq',
    focusArea: 'Machine Learning, Computer Vision, Autonomous Robotics, NLP',
    description: 'Conducting high-impact research into industrial computer vision, generative models, and precision agricultural robotics.',
    publicationsCount: 68,
    projectsActive: 12,
  },
  {
    id: 'cyber-lab',
    title: 'Information Security & Cryptography Laboratory',
    director: 'Dr. Sumera Naz',
    focusArea: 'Zero-Trust Networks, Cryptographic Hardware, Threat Intelligence',
    description: 'Partnering with national cyber infrastructure initiatives to build secure distributed ledgers and resilient edge protocols.',
    publicationsCount: 42,
    projectsActive: 8,
  },
  {
    id: 'energy-lab',
    title: 'Renewable Energy & Microgrid Technology Center',
    director: 'Dr. Shahzad Afzal',
    focusArea: 'Solar Photovoltaic Grid Integration, Smart Batteries, Energy Informatics',
    description: 'Developing next-generation smart metering hardware and distributed microgrid optimization software.',
    publicationsCount: 54,
    projectsActive: 9,
  },
];

export const campusFacilitiesData: CampusFacility[] = [
  {
    id: 'library-commons',
    name: 'Central Library & Digital Commons',
    category: 'Academic',
    location: 'Academic Block B, Floors 1–3',
    timings: '08:00 AM – 10:00 PM (Daily)',
    description: 'Houses over 75,000 physical volumes, subscriptions to IEEE/ACM/ScienceDirect digital repositories, quiet pods, and 200 workstation seats.',
    features: ['High-speed Wi-Fi', 'Discussion Rooms', 'Research Databases', 'Book Borrowing Station'],
  },
  {
    id: 'sports-complex',
    name: 'Multipurpose Sports Complex',
    category: 'Sports',
    location: 'South Campus Grounds',
    timings: '06:00 AM – 09:00 PM',
    description: 'Equipped with an indoor basketball court, badminton arenas, Olympic-size swimming pool, and dedicated fitness gymnasium.',
    features: ['Gymnasium', 'Indoor Courts', 'Swimming Pool', 'Locker Facilities'],
  },
  {
    id: 'hostel-residence',
    name: 'University Student Hostels',
    category: 'Residential',
    location: 'Residential Sector, Blocks H1–H4',
    timings: '24/7 Security and Access Controls',
    description: 'Separate well-maintained residential wings for male and female students with dining halls, study lounges, and Wi-Fi.',
    features: ['Furnished Rooms', 'Mess and Dining', '24/7 Power Backup', 'Resident Wardens'],
  },
  {
    id: 'health-center',
    name: 'Campus Medical & Counseling Center',
    category: 'Healthcare',
    location: 'Student Services Center, Ground Floor',
    timings: '24/7 Emergency Care, Consultations 09:00 AM – 05:00 PM',
    description: 'Staffed by qualified medical officers and counseling psychologists providing primary care, pharmacy, and mental wellbeing support.',
    features: ['Qualified Doctors', 'First Aid & Emergency', 'Pharmacy', 'Mental Wellbeing Counseling'],
  },
];

export const newsArticlesData: UniversityNews[] = [
  {
    id: 'news-1',
    title: 'Admissions Open for Undergraduate and Graduate Cohorts 2026–2027',
    date: 'October 28, 2026',
    category: 'Admissions',
    summary: 'The university invites applications across faculties of Computing, Engineering, Business, and Natural Sciences.',
    author: 'Directorate of Admissions',
    content: 'Prospective candidates can apply seamlessly through the 7-step online application portal. Merit scholarships and need-based financial assistance are available for eligible students.',
  },
  {
    id: 'news-2',
    title: 'Faculty of Computing Researchers Secure National Research Innovation Grant',
    date: 'October 15, 2026',
    category: 'Research',
    summary: 'A team led by Dr. Farooq Tariq has been awarded PKR 18 Million for agricultural autonomous drone development.',
    author: 'Research & Development Cell',
    content: 'The two-year project integrates deep learning models with edge IoT sensors to detect crop diseases early and optimize water irrigation across arid agricultural land.',
  },
  {
    id: 'news-3',
    title: 'Annual TechFest & Hackathon Announced for November 2026',
    date: 'September 30, 2026',
    category: 'Campus Life',
    summary: 'Over 40 universities expected to participate in 48-hour coding, robotics, and startup pitching competitions.',
    author: 'Student Affairs Directorate',
    content: 'The flagship annual festival features prizes worth PKR 1,000,000, industry mentors from top tech employers, and networking showcases.',
  },
];

export const eventsData: UniversityEvent[] = [
  {
    id: 'event-1',
    title: 'International Conference on Sustainable Computing & AI (ICSCAI 2026)',
    date: 'November 22–24, 2026',
    time: '09:00 AM – 05:00 PM',
    location: 'Main University Auditorium',
    category: 'Conference',
    description: 'Gathering world-renowned scholars and researchers to share the latest breakthroughs in energy-efficient algorithms, neuromorphic architectures, and responsible AI.',
    organizer: 'Faculty of Computing & Information Technology',
  },
  {
    id: 'event-2',
    title: 'Campus Career Fair & Employer Networking Day',
    date: 'December 5, 2026',
    time: '10:00 AM – 04:00 PM',
    location: 'University Exhibition Hall',
    category: 'Workshop',
    description: 'Over 80 leading national and international corporate organizations interviewing graduating seniors for software, engineering, and finance roles.',
    organizer: 'Career Development & Placement Center',
  },
  {
    id: 'event-3',
    title: 'Annual Cultural Evening & Dramatic Society Showcase',
    date: 'December 18, 2026',
    time: '06:00 PM – 10:00 PM',
    location: 'Open Air Amphitheatre',
    category: 'Cultural',
    description: 'A vibrant evening celebrating campus heritage, theater performances, musical ensembles, and culinary stalls organized by student societies.',
    organizer: 'Student Affairs Society Council',
  },
];

export const faqsData: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'Admissions',
    question: 'How do I apply for admission?',
    answer: 'You can create an admission account on our website, fill out the seven-step application form, upload your academic documents, generate your application processing fee voucher, and track your progress in real time.',
  },
  {
    id: 'faq-2',
    category: 'Admissions',
    question: 'Can I apply for more than one program with a single account?',
    answer: 'Yes. Once registered, your admission dashboard lets you manage and track multiple program applications across available sessions.',
  },
  {
    id: 'faq-3',
    category: 'Fee & Scholarships',
    question: 'What types of scholarships are available?',
    answer: 'We provide Merit Scholarships covering up to 100% of tuition for top academic achievers, Need-Based Financial Assistance for deserving students, and Kinship Concessions for siblings studying concurrently.',
  },
  {
    id: 'faq-4',
    category: 'Academics',
    question: 'What is the minimum attendance requirement to appear in final exams?',
    answer: 'Students must maintain a minimum of 75% attendance in each registered course to be eligible for end-semester final examinations.',
  },
  {
    id: 'faq-5',
    category: 'Campus Life',
    question: 'Are hostel facilities available for outstation students?',
    answer: 'Yes, secure hostel accommodation with Wi-Fi, 24/7 security, mess facilities, and study spaces is available on a first-come, first-served basis upon admission.',
  },
  {
    id: 'faq-6',
    category: 'International',
    question: 'What are the document requirements for international applicants?',
    answer: 'International applicants must submit verified high school transcripts, passport copy, English language proficiency proof (or certificate of English medium of instruction), and IBCC/HEC equivalence verification.',
  },
];
