import type { NavItem } from '@/types/university';
import { paths } from '@/routes/paths';

const confirmationNotice = 'Illustrative demonstration content for the NorthBridge University Campus Management System.';

export const university = {
  name: 'Northbridge University',
  shortName: 'NU',
  tagline: confirmationNotice,
  logo: {
    text: 'U',
    alt: 'University mark',
  },
  address: {
    line1: '1 University Avenue',
    line2: 'Northbridge, Demonstration Region',
    country: 'Pakistan',
  },
  contact: {
    phone: '+92 21 0000 0000',
    email: 'admissions@example.com',
    generalEmail: 'info@example.com',
    hours: 'Monday–Friday, 9:00–17:00',
  },
  social: [] as Array<{ label: string; href: string }>,
  mapEmbedNote: confirmationNotice,
};

/** Temporary, clearly illustrative photography used only by public marketing pages. */
export const universityImages = {
  campus: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=1800&h=1000&fit=crop&q=82',
  students: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=900&h=650&fit=crop&q=82',
  laboratory: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=900&h=650&fit=crop&q=82',
  library: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=900&h=650&fit=crop&q=82',
  fallback: 'https://images.unsplash.com/photo-1562774053-701939374585?w=1200&h=800&fit=crop&q=78',
} as const;

export const navigation: NavItem[] = [
  { label: 'Home', path: paths.home },
  { label: 'About Us', path: paths.about },
  { label: 'Programs', path: paths.programs },
  { label: 'Admissions', path: paths.admissions },
  { label: 'Online Admission Form', path: paths.student.register },
  { label: 'International Students', path: paths.internationalStudents },
  { label: 'Scholarships', path: paths.scholarships },
  { label: 'Contact Us', path: paths.contact },
];

export const aboutContent = {
  introduction: 'Northbridge University is an illustrative, student-centred institution created for demonstrating a connected university CMS.',
  history: ['Founded in this demonstration scenario to model a modern university with computing, engineering, business, science, and social science communities.', 'The sample campus combines teaching spaces, research laboratories, student services, and community programmes.'],
  mission: 'To create accessible learning and research experiences that prepare students to solve meaningful problems with integrity.',
  vision: 'To be a connected university where knowledge, innovation, and community service shape a better future.',
  values: [{ title: 'Curiosity', description: 'We ask thoughtful questions and keep learning.' }, { title: 'Integrity', description: 'We act responsibly and communicate honestly.' }, { title: 'Belonging', description: 'We build an inclusive campus where people can thrive.' }],
  leadership: [{ name: 'Dr. Amina Rahman', role: 'Vice-Chancellor (illustrative)' }, { name: 'Prof. Daniel Okafor', role: 'Dean of Computing (illustrative)' }, { name: 'Dr. Sara Malik', role: 'Dean of Student Experience (illustrative)' }],
  facilities: [{ title: 'Innovation Lab', description: 'Flexible spaces for prototyping, collaboration, and applied research.' }, { title: 'Learning Commons', description: 'A demonstration library and study centre with individual and group spaces.' }, { title: 'Student Centre', description: 'Clubs, advising, wellbeing, and student life services in one place.' }],
};

export const homeContent = {
  heroHeadline: 'Learn boldly. Build what matters.',
  heroDescription: 'Northbridge University is an illustrative campus where ambitious learners connect ideas, people, and purpose.',
  introduction: 'Explore a demonstration university experience spanning computing, engineering, business, natural sciences, and social sciences.',
  whyChoose: [{ title: 'Applied learning', description: 'Projects and practical experiences connect classroom ideas to real challenges.' }, { title: 'Supportive community', description: 'Advising, clubs, and peer communities help students find their path.' }, { title: 'Future-ready skills', description: 'Interdisciplinary learning prepares graduates for a changing world.' }],
  campusLife: 'From student societies and sports to research groups and community projects, campus life is designed around connection and discovery.',
  announcements: [{ date: '2026-09-01', title: 'Illustrative Fall 2026 orientation calendar published', href: '/admissions' }, { date: '2026-08-15', title: 'Demonstration research showcase opens to visitors', href: '/about' }],
};
