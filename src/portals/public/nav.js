/** Public website navigation — docs/10 §7.2 and docs/12. One config drives desktop, mobile and footer. */
export const mainNav = [
  {
    label: 'About',
    to: '/about',
    children: [
      { label: 'About Northbridge', to: '/about', description: 'Vision, mission and our story' },
      { label: 'Leadership', to: '/about/leadership', description: 'Vice-Chancellor and university officers' },
      { label: 'Campus facilities', to: '/campus/facilities', description: 'Buildings, labs and spaces' },
      { label: 'Contact us', to: '/contact', description: 'Offices, phone and directions' },
    ],
  },
  { label: 'Academics', to: '/academics/programs', mega: 'academics' },
  {
    label: 'Admissions',
    to: '/admissions',
    children: [
      { label: 'How to apply', to: '/admissions', description: 'Dates, steps and requirements' },
      { label: 'Eligibility criteria', to: '/admissions/eligibility', description: 'Minimum qualifications by programme' },
      { label: 'Fee structure', to: '/admissions/fee-structure', description: 'Semester-wise fees for every programme' },
      { label: 'Scholarships', to: '/admissions/scholarships', description: 'Merit, need-based and external aid' },
      { label: 'International students', to: '/admissions/international', description: 'Requirements and support' },
      { label: 'Ask admissions', to: '/admissions/inquiry', description: 'Send us your question' },
    ],
  },
  {
    label: 'Campus Life',
    to: '/campus/life',
    children: [
      { label: 'Campus life', to: '/campus/life', description: 'Societies, sport and culture' },
      { label: 'Facilities', to: '/campus/facilities', description: 'Every building on campus' },
      { label: 'Hostels', to: '/campus/hostel', description: 'On-campus accommodation' },
      { label: 'Transport', to: '/campus/transport', description: 'University bus routes' },
      { label: 'Library', to: '/library', description: 'Search the catalogue' },
    ],
  },
  { label: 'Research', to: '/research' },
  {
    label: 'News & Events',
    to: '/news',
    children: [
      { label: 'News', to: '/news', description: 'Stories from campus' },
      { label: 'Events', to: '/events', description: 'What’s coming up' },
      { label: 'Academic calendar', to: '/academics/calendar', description: 'Term dates and holidays' },
    ],
  },
  { label: 'Careers', to: '/careers' },
];

/** Utility bar quick links. Portals (admin, student, teacher) are never linked from the public site — they live at their own URLs. */
export const utilityLinks = [
  { label: 'Admissions', to: '/admissions' },
  { label: 'Careers', to: '/careers' },
  { label: 'Library', to: '/library' },
  { label: 'FAQs', to: '/faqs' },
];

export const footerColumns = [
  { title: 'University', links: [['About', '/about'], ['Leadership', '/about/leadership'], ['Research', '/research'], ['Careers', '/careers'], ['News', '/news']] },
  { title: 'Academics', links: [['Programmes', '/academics/programs'], ['Faculties', '/academics/faculties'], ['Departments', '/academics/departments'], ['Academic calendar', '/academics/calendar'], ['Library', '/library']] },
  { title: 'Admissions', links: [['How to apply', '/admissions'], ['Eligibility', '/admissions/eligibility'], ['Fee structure', '/admissions/fee-structure'], ['Scholarships', '/admissions/scholarships'], ['FAQs', '/faqs']] },
];
