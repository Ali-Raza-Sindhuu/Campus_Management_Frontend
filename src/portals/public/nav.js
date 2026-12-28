/** Public website navigation — docs/10 §7.2 and docs/12. One config drives desktop, mobile and footer. */
export const mainNav = [
  {
    label: 'About',
    to: '/about',
    children: [
      { label: 'About Northbridge', to: '/about' },
      { label: 'Leadership', to: '/about/leadership' },
      { label: 'Campus facilities', to: '/campus/facilities' },
      { label: 'Contact us', to: '/contact' },
    ],
  },
  { label: 'Academics', to: '/academics/programs', mega: 'academics' },
  {
    label: 'Admissions',
    to: '/admissions',
    children: [
      { label: 'How to apply', to: '/admissions' },
      { label: 'Eligibility criteria', to: '/admissions/eligibility' },
      { label: 'Fee structure', to: '/admissions/fee-structure' },
      { label: 'Scholarships', to: '/admissions/scholarships' },
      { label: 'Entry test results', to: '/admissions/results' },
      { label: 'International students', to: '/admissions/international' },
      { label: 'Ask admissions', to: '/admissions/inquiry' },
    ],
  },
  {
    label: 'Campus Life',
    to: '/campus/life',
    children: [
      { label: 'Campus life', to: '/campus/life' },
      { label: 'Facilities', to: '/campus/facilities' },
      { label: 'Campus map', to: '/campus/map' },
      { label: 'Hostels', to: '/campus/hostel' },
      { label: 'Transport', to: '/campus/transport' },
      { label: 'Library', to: '/library' },
    ],
  },
  { label: 'Research', to: '/research' },
  {
    label: 'News & Events',
    to: '/news',
    children: [
      { label: 'News', to: '/news' },
      { label: 'Events', to: '/events' },
      { label: 'Academic calendar', to: '/academics/calendar' },
    ],
  },
  { label: 'Careers', to: '/careers' },
];

/** Portals (admin, student, teacher) are never linked from the public site: they live at their own URLs. The applicant account belongs to the site. */
export const footerColumns = [
  { title: 'University', links: [['About', '/about'], ['Leadership', '/about/leadership'], ['Research', '/research'], ['Careers', '/careers'], ['News', '/news']] },
  { title: 'Academics', links: [['Programmes', '/academics/programs'], ['Faculties', '/academics/faculties'], ['Departments', '/academics/departments'], ['Academic calendar', '/academics/calendar'], ['Library', '/library']] },
  { title: 'Admissions', links: [['How to apply', '/admissions'], ['Eligibility', '/admissions/eligibility'], ['Fee structure', '/admissions/fee-structure'], ['Scholarships', '/admissions/scholarships'], ['Test results', '/admissions/results'], ['FAQs', '/faqs']] },
];
