/*
 * DEMONSTRATION DATA ONLY.
 * These vacancies are fictional. They do not represent real university openings.
 * Replace this file's contents with data from the recruitment system when it is available.
 */
import type { Vacancy } from '@/types/careers';

export const vacancies: Vacancy[] = [
  {
    id: 'faculty-001',
    slug: 'assistant-professor-computer-science',
    title: 'Assistant Professor',
    department: 'Computer Science',
    positionType: 'Assistant Professor',
    employmentType: 'Full-time',
    location: 'Main Campus',
    deadline: '2027-01-15',
    overview:
      'Demonstration description: the successful candidate will teach undergraduate and graduate courses in software engineering and contribute to a growing research group.',
    responsibilities: [
      'Demonstration item: deliver lectures and practicals in assigned courses',
      'Demonstration item: supervise undergraduate and graduate projects',
      'Demonstration item: pursue a funded research programme',
    ],
    qualifications: [
      'Demonstration item: PhD in Computer Science or a closely related field',
      'Demonstration item: evidence of teaching ability',
    ],
    experience: ['Demonstration item: postdoctoral or industry experience is an advantage'],
    preferredQualifications: ['Demonstration item: experience with distributed systems'],
    applicationInstructions:
      'Demonstration instructions: submit a cover letter, curriculum vitae, teaching statement, and the names of three referees.',
  },
  {
    id: 'faculty-002',
    slug: 'lecturer-business-administration',
    title: 'Lecturer',
    department: 'Business Administration',
    positionType: 'Lecturer',
    employmentType: 'Part-time',
    location: 'City Campus',
    deadline: '2026-12-15',
    overview:
      'Demonstration description: teaching in marketing and organisational behaviour at undergraduate level.',
    responsibilities: [
      'Demonstration item: prepare and deliver course materials',
      'Demonstration item: assess student coursework and examinations',
    ],
    qualifications: ['Demonstration item: master’s degree in business or a related discipline'],
    experience: ['Demonstration item: prior teaching experience preferred'],
    applicationInstructions:
      'Demonstration instructions: submit a curriculum vitae and a short statement of teaching interests.',
  },
  {
    id: 'faculty-003',
    slug: 'associate-professor-electrical-engineering',
    title: 'Associate Professor',
    department: 'Electrical Engineering',
    positionType: 'Associate Professor',
    employmentType: 'Full-time',
    location: 'Engineering Block',
    deadline: '2027-02-28',
    overview:
      'Demonstration description: leadership of a power systems research laboratory and teaching in advanced control.',
    responsibilities: [
      'Demonstration item: lead a research laboratory and its funding applications',
      'Demonstration item: teach advanced courses and supervise doctoral students',
    ],
    qualifications: ['Demonstration item: PhD in Electrical Engineering'],
    experience: ['Demonstration item: at least five years of academic experience'],
    preferredQualifications: ['Demonstration item: record of externally funded research'],
    applicationInstructions:
      'Demonstration instructions: submit a full academic CV, a research statement, and a teaching portfolio.',
  },
  {
    id: 'faculty-004',
    slug: 'visiting-faculty-fine-arts',
    title: 'Visiting Faculty',
    department: 'Fine Arts',
    positionType: 'Visiting Faculty',
    employmentType: 'Visiting',
    location: 'Arts Studio Building',
    deadline: '2027-03-31',
    overview:
      'Demonstration description: a one-semester visiting appointment in studio practice and critical theory.',
    responsibilities: ['Demonstration item: deliver studio workshops and seminars'],
    qualifications: ['Demonstration item: MFA or equivalent professional practice'],
    experience: ['Demonstration item: exhibition or professional practice record'],
    applicationInstructions:
      'Demonstration instructions: submit a portfolio link, a CV, and a one-page teaching proposal.',
  },
  {
    id: 'faculty-005',
    slug: 'contract-lecturer-mathematics',
    title: 'Contract Lecturer',
    department: 'Mathematics',
    positionType: 'Lecturer',
    employmentType: 'Contract',
    location: 'Main Campus',
    deadline: '2027-01-31',
    overview:
      'Demonstration description: a one-year contract to teach foundation mathematics and statistics.',
    responsibilities: [
      'Demonstration item: teach first-year mathematics and statistics courses',
      'Demonstration item: hold regular office hours for students',
    ],
    qualifications: ['Demonstration item: master’s degree in Mathematics or Statistics'],
    experience: ['Demonstration item: teaching experience at undergraduate level'],
    applicationInstructions:
      'Demonstration instructions: submit a curriculum vitae and the names of two referees.',
  },
  {
    id: 'faculty-006',
    slug: 'lecturer-chemistry-closed-demo',
    title: 'Lecturer',
    department: 'Chemistry',
    positionType: 'Lecturer',
    employmentType: 'Full-time',
    location: 'Science Block',
    deadline: '2026-09-30',
    overview:
      'Demonstration description: this vacancy has closed and is included to demonstrate the closed-vacancy state.',
    responsibilities: ['Demonstration item: teach undergraduate chemistry laboratories'],
    qualifications: ['Demonstration item: PhD in Chemistry'],
    experience: ['Demonstration item: laboratory teaching experience'],
    applicationInstructions: 'Demonstration instructions: this vacancy is closed.',
  },
];
