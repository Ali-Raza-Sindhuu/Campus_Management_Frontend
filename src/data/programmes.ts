import type { Programme } from '@/types/university';

// Illustrative demo catalogue. Replace with approved institutional content when the frontend is connected to its shared data service.
export const programmes: Programme[] = [
  { id: 'bs-cs', name: 'BS Computer Science', level: 'undergraduate', faculty: 'Faculty of Computing', duration: '4 years', summary: 'Illustrative programme covering algorithms, software systems, databases, and applied computing.' },
  { id: 'bs-se', name: 'BS Software Engineering', level: 'undergraduate', faculty: 'Faculty of Computing', duration: '4 years', summary: 'Illustrative programme focused on requirements, architecture, testing, and reliable software delivery.' },
  { id: 'bs-ai', name: 'BS Artificial Intelligence', level: 'undergraduate', faculty: 'Faculty of Computing', duration: '4 years', summary: 'Illustrative programme covering machine learning, intelligent systems, and responsible AI.' },
  { id: 'bs-it', name: 'BS Information Technology', level: 'undergraduate', faculty: 'Faculty of Computing', duration: '4 years', summary: 'Illustrative programme focused on networks, cloud services, information systems, and support.' },
  { id: 'bba', name: 'Bachelor of Business Administration', level: 'undergraduate', faculty: 'Faculty of Business Administration', duration: '4 years', summary: 'Illustrative business programme covering management, finance, marketing, and entrepreneurship.' },
  { id: 'bs-ee', name: 'BS Electrical Engineering', level: 'undergraduate', faculty: 'Faculty of Engineering', duration: '4 years', summary: 'Illustrative engineering programme covering electronics, power, control, and embedded systems.' },
  { id: 'ms-cs', name: 'MS Computer Science', level: 'graduate', faculty: 'Faculty of Computing', duration: '2 years', summary: 'Illustrative graduate programme for advanced computing research and professional practice.' },
  { id: 'ms-ai', name: 'MS Artificial Intelligence', level: 'graduate', faculty: 'Faculty of Computing', duration: '2 years', summary: 'Illustrative graduate programme in machine learning, computer vision, and language technologies.' },
  { id: 'mba', name: 'Master of Business Administration', level: 'graduate', faculty: 'Faculty of Business Administration', duration: '2 years', summary: 'Illustrative graduate business programme for leadership, strategy, and innovation.' },
  { id: 'ms-se', name: 'MS Software Engineering', level: 'graduate', faculty: 'Faculty of Computing', duration: '2 years', summary: 'Illustrative graduate programme in software architecture, quality, and engineering management.' },
];
