import { getDb } from '../db.js';
import bcrypt from 'bcryptjs';

const mockColleges = [
  // ENGINEERING COLLEGES
  {
    name: "Indian Institute of Technology, Bombay (IITB)",
    location_city: "Mumbai",
    location_state: "Maharashtra",
    fees_annual: 220000,
    rating: 4.8,
    placement_avg_package: 23.5,
    placement_highest_package: 160.0,
    student_teacher_ratio: 10,
    stream: "Engineering",
    logo_url: "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    image_url: "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    overview_text: "Established in 1958, IIT Bombay is one of the premier engineering institutes in India. Located in Powai, Mumbai, it is renowned for its world-class research facilities, distinguished faculty, and highly competitive academic atmosphere.",
    courses: [
      { name: "B.Tech Computer Science & Engineering", duration_years: 4, fees_annual: 225000 },
      { name: "B.Tech Electrical Engineering", duration_years: 4, fees_annual: 220000 },
      { name: "B.Tech Mechanical Engineering", duration_years: 4, fees_annual: 215000 },
      { name: "B.Tech Aerospace Engineering", duration_years: 4, fees_annual: 210000 }
    ],
    cutoffs: [
      { exam: "JEE Main", category: "General", closing_rank: 350 },
      { exam: "JEE Main", category: "OBC", closing_rank: 850 },
      { exam: "JEE Main", category: "SC", closing_rank: 1800 },
      { exam: "JEE Main", category: "ST", closing_rank: 3000 }
    ],
    reviews: [
      { username: "rohit_sharma", rating_overall: 5, rating_infra: 5, rating_placement: 5, rating_faculty: 5, comment: "Absolutely incredible experience. Best campus life, world class research, and matching placement opportunities." },
      { username: "sneha_patel", rating_overall: 4, rating_infra: 4, rating_placement: 5, rating_faculty: 4, comment: "Academic workload is very high, but placements and peer group make up for everything. Dynamic labs!" }
    ],
    questions: [
      { username: "rahul_j", question_text: "What rank is required for CS in general category?", answers: ["Usually within top 60-70 ranks in JEE Advanced, though JEE Main rank is used for initial screening."] },
      { username: "priya_m", question_text: "How is the hostel accommodation for first-year students?", answers: ["Hostels are clean and well-equipped with high-speed internet and mess facilities."] }
    ]
  },
  {
    name: "Birla Institute of Technology and Science (BITS), Pilani",
    location_city: "Pilani",
    location_state: "Rajasthan",
    fees_annual: 475000,
    rating: 4.6,
    placement_avg_package: 19.8,
    placement_highest_package: 82.0,
    student_teacher_ratio: 12,
    stream: "Engineering",
    logo_url: "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    image_url: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    overview_text: "BITS Pilani is a leading private deemed university known for its flexible academic structure, 'No Attendance policy, and strong industry interface. The Practice School program provides direct industry exposure.",
    courses: [
      { name: "B.E. Computer Science", duration_years: 4, fees_annual: 490000 },
      { name: "B.E. Electronics & Communication", duration_years: 4, fees_annual: 480000 },
      { name: "B.E. Chemical Engineering", duration_years: 4, fees_annual: 450000 }
    ],
    cutoffs: [
      // For this predictor, we will use general ranks as well (mapped from BITSAT scores)
      { exam: "JEE Main", category: "General", closing_rank: 2500 },
      { exam: "JEE Main", category: "OBC", closing_rank: 4500 },
      { exam: "JEE Main", category: "SC", closing_rank: 8000 },
      { exam: "JEE Main", category: "ST", closing_rank: 12000 }
    ],
    reviews: [
      { username: "aman_verma", rating_overall: 5, rating_infra: 5, rating_placement: 4, rating_faculty: 5, comment: "The freedom BITS gives is unmatched. Zero attendance policy helps in self-growth and startup culture." }
    ],
    questions: [
      { username: "vikram_s", question_text: "Does BITS accept JEE Main ranks directly?", answers: ["No, BITS admissions are based on BITSAT exam scores. However, we show equivalence for comparison purposes."] }
    ]
  },
  {
    name: "National Institute of Technology, Trichy (NITT)",
    location_city: "Tiruchirappalli",
    location_state: "Tamil Nadu",
    fees_annual: 165000,
    rating: 4.5,
    placement_avg_package: 15.6,
    placement_highest_package: 52.8,
    student_teacher_ratio: 14,
    stream: "Engineering",
    logo_url: "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    image_url: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    overview_text: "NIT Trichy is consistently ranked as the number one National Institute of Technology in India. It offers excellent academic programs, a vibrant campus, and stellar placements in tech and core engineering sectors.",
    courses: [
      { name: "B.Tech Computer Science & Engineering", duration_years: 4, fees_annual: 170000 },
      { name: "B.Tech Electrical & Electronics", duration_years: 4, fees_annual: 165000 },
      { name: "B.Tech Civil Engineering", duration_years: 4, fees_annual: 155000 }
    ],
    cutoffs: [
      { exam: "JEE Main", category: "General", closing_rank: 4500 },
      { exam: "JEE Main", category: "OBC", closing_rank: 7500 },
      { exam: "JEE Main", category: "SC", closing_rank: 12000 },
      { exam: "JEE Main", category: "ST", closing_rank: 18000 }
    ],
    reviews: [
      { username: "karthik_r", rating_overall: 4, rating_infra: 4, rating_placement: 5, rating_faculty: 4, comment: "Top tier placement and great coding culture. In Southern India, it's considered equal to many IITs." }
    ],
    questions: [
      { username: "meena_k", question_text: "What is the ratio of home state vs other state students?", answers: ["It is 50-50 as per the Central government norms for NITs."] }
    ]
  },
  {
    name: "Delhi Technological University (DTU)",
    location_city: "New Delhi",
    location_state: "Delhi",
    fees_annual: 190000,
    rating: 4.4,
    placement_avg_package: 16.2,
    placement_highest_package: 64.0,
    student_teacher_ratio: 15,
    stream: "Engineering",
    logo_url: "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    image_url: "https://images.unsplash.com/photo-1517842645767-c639042777db?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    overview_text: "DTU (formerly Delhi College of Engineering) is a premier state university in New Delhi. It is highly valued for its location, extensive alumni network, and massive placement packages.",
    courses: [
      { name: "B.Tech Computer Engineering", duration_years: 4, fees_annual: 200000 },
      { name: "B.Tech Software Engineering", duration_years: 4, fees_annual: 190000 },
      { name: "B.Tech Information Technology", duration_years: 4, fees_annual: 190000 }
    ],
    cutoffs: [
      { exam: "JEE Main", category: "General", closing_rank: 12000 },
      { exam: "JEE Main", category: "OBC", closing_rank: 22000 },
      { exam: "JEE Main", category: "SC", closing_rank: 45000 },
      { exam: "JEE Main", category: "ST", closing_rank: 75000 }
    ],
    reviews: [
      { username: "jatin_d", rating_overall: 4, rating_infra: 4, rating_placement: 5, rating_faculty: 3, comment: "DTU has the best placements in Delhi. Faculty is hit-or-miss but peer group is very talented." }
    ],
    questions: [
      { username: "abhishek_s", question_text: "How is the DTU startup culture?", answers: ["Excellent. Several Unicorn founders are DTU/DCE alumni. We have our own incubation center."] }
    ]
  },
  {
    name: "Vellore Institute of Technology (VIT)",
    location_city: "Vellore",
    location_state: "Tamil Nadu",
    fees_annual: 198000,
    rating: 4.1,
    placement_avg_package: 9.2,
    placement_highest_package: 44.0,
    student_teacher_ratio: 16,
    stream: "Engineering",
    logo_url: "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    image_url: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    overview_text: "VIT Vellore is one of the largest private universities in India. It is known for its modern infrastructure, diverse student community, and high volume of placements.",
    courses: [
      { name: "B.Tech Computer Science & Engineering", duration_years: 4, fees_annual: 201000 },
      { name: "B.Tech Information Technology", duration_years: 4, fees_annual: 198000 },
      { name: "B.Tech Bio-Technology", duration_years: 4, fees_annual: 175000 }
    ],
    cutoffs: [
      { exam: "JEE Main", category: "General", closing_rank: 35000 },
      { exam: "JEE Main", category: "OBC", closing_rank: 55000 },
      { exam: "JEE Main", category: "SC", closing_rank: 90000 },
      { exam: "JEE Main", category: "ST", closing_rank: 130000 }
    ],
    reviews: [
      { username: "neha_sinha", rating_overall: 4, rating_infra: 5, rating_placement: 4, rating_faculty: 4, comment: "State of the art infrastructure, massive campus, strict hostel rules but super global exposure." }
    ],
    questions: [
      { username: "vivek_p", question_text: "Are hostels strictly monitored?", answers: ["Yes, VIT is strict regarding night curfews and leaves, especially for first years."] }
    ]
  },

  // MEDICAL COLLEGES
  {
    name: "All India Institute of Medical Sciences (AIIMS)",
    location_city: "New Delhi",
    location_state: "Delhi",
    fees_annual: 1628, // Yes, AIIMS fee is extremely low!
    rating: 4.9,
    placement_avg_package: 18.0, // Used as salary/stipend indicator
    placement_highest_package: 35.0,
    student_teacher_ratio: 6,
    stream: "Medical",
    logo_url: "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    image_url: "https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    overview_text: "AIIMS New Delhi is the pinnacle of medical education and healthcare in India. Established in 1956, it offers unparalleled clinical exposure, research funding, and learning opportunities.",
    courses: [
      { name: "MBBS (Bachelor of Medicine, Bachelor of Surgery)", duration_years: 5.5, fees_annual: 1628 },
      { name: "B.Sc Nursing", duration_years: 4, fees_annual: 1000 }
    ],
    cutoffs: [
      { exam: "NEET", category: "General", closing_rank: 55 },
      { exam: "NEET", category: "OBC", closing_rank: 250 },
      { exam: "NEET", category: "SC", closing_rank: 1200 },
      { exam: "NEET", category: "ST", closing_rank: 2200 }
    ],
    reviews: [
      { username: "dr_aditya", rating_overall: 5, rating_infra: 5, rating_placement: 5, rating_faculty: 5, comment: "Simply the best. The patient load is humongous, offering clinical experience you cannot buy elsewhere." }
    ],
    questions: [
      { username: "medical_aspirant", question_text: "Is there any service bond after MBBS at AIIMS Delhi?", answers: ["No service bond is required for MBBS graduates at AIIMS Delhi, unlike state colleges."] }
    ]
  },
  {
    name: "Maulana Azad Medical College (MAMC)",
    location_city: "New Delhi",
    location_state: "Delhi",
    fees_annual: 11000,
    rating: 4.7,
    placement_avg_package: 15.0,
    placement_highest_package: 28.0,
    student_teacher_ratio: 8,
    stream: "Medical",
    logo_url: "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    image_url: "https://images.unsplash.com/photo-1579684389782-64d84b5e901f?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    overview_text: "Associated with four major hospitals, MAMC is a premier medical college in Delhi. It is known for its highly competitive cutoffs and legendary clinical training environment.",
    courses: [
      { name: "MBBS", duration_years: 5.5, fees_annual: 11000 }
    ],
    cutoffs: [
      { exam: "NEET", category: "General", closing_rank: 350 },
      { exam: "NEET", category: "OBC", closing_rank: 900 },
      { exam: "NEET", category: "SC", closing_rank: 3500 },
      { exam: "NEET", category: "ST", closing_rank: 5000 }
    ],
    reviews: [
      { username: "riya_sen", rating_overall: 5, rating_infra: 4, rating_placement: 5, rating_faculty: 5, comment: "Top class clinical learning. You will work day and night, but it builds your doctors instincts perfectly." }
    ],
    questions: [
      { username: "nikhil_c", question_text: "How is the PG selection rate?", answers: ["MAMC has one of the highest selection rates in NEET PG/INI-CET in the entire country."] }
    ]
  },
  {
    name: "King George's Medical University (KGMU)",
    location_city: "Lucknow",
    location_state: "Uttar Pradesh",
    fees_annual: 55000,
    rating: 4.6,
    placement_avg_package: 12.5,
    placement_highest_package: 24.0,
    student_teacher_ratio: 9,
    stream: "Medical",
    logo_url: "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    image_url: "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    overview_text: "Established in 1911, KGMU in Lucknow is one of the oldest and most prestigious medical institutions in India, offering world-class research and tertiary healthcare systems.",
    courses: [
      { name: "MBBS", duration_years: 5.5, fees_annual: 54600 },
      { name: "BDS (Bachelor of Dental Surgery)", duration_years: 5, fees_annual: 48000 }
    ],
    cutoffs: [
      { exam: "NEET", category: "General", closing_rank: 1800 },
      { exam: "NEET", category: "OBC", closing_rank: 3200 },
      { exam: "NEET", category: "SC", closing_rank: 18000 },
      { exam: "NEET", category: "ST", closing_rank: 28000 }
    ],
    reviews: [
      { username: "dr_ansari", rating_overall: 4, rating_infra: 4, rating_placement: 5, rating_faculty: 5, comment: "Historic campus, superb teachers. KGMU creates doctors of the highest caliber." }
    ],
    questions: [
      { username: "amit_m", question_text: "Is there a compulsory rural service bond?", answers: ["Yes, UP government requires 2 years of rural service or a bond payout of 10 Lakhs."] }
    ]
  },
  {
    name: "Christian Medical College (CMC), Vellore",
    location_city: "Vellore",
    location_state: "Tamil Nadu",
    fees_annual: 52000,
    rating: 4.7,
    placement_avg_package: 14.0,
    placement_highest_package: 26.0,
    student_teacher_ratio: 5,
    stream: "Medical",
    logo_url: "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    image_url: "https://images.unsplash.com/photo-1581056771107-24ca5f033842?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    overview_text: "CMC Vellore is an internationally acclaimed private Christian minority medical college. It is famous for its pioneering medical feats, including India's first open-heart surgery.",
    courses: [
      { name: "MBBS", duration_years: 5.5, fees_annual: 52000 },
      { name: "B.Sc Nursing", duration_years: 4, fees_annual: 42000 }
    ],
    cutoffs: [
      { exam: "NEET", category: "General", closing_rank: 900 },
      { exam: "NEET", category: "OBC", closing_rank: 2200 },
      { exam: "NEET", category: "SC", closing_rank: 11000 },
      { exam: "NEET", category: "ST", closing_rank: 15000 }
    ],
    reviews: [
      { username: "dr_elizabeth", rating_overall: 5, rating_infra: 4, rating_placement: 5, rating_faculty: 5, comment: "Outstanding clinical ethics. Highly recommended for its patient-centric education model." }
    ],
    questions: [
      { username: "samuel_p", question_text: "Is there a service bond?", answers: ["Yes, CMC Vellore has a service obligation depending on candidate category, usually 1 to 2 years."] }
    ]
  },
  {
    name: "Kasturba Medical College (KMC), Manipal",
    location_city: "Manipal",
    location_state: "Karnataka",
    fees_annual: 1780000,
    rating: 4.3,
    placement_avg_package: 11.0,
    placement_highest_package: 22.0,
    student_teacher_ratio: 7,
    stream: "Medical",
    logo_url: "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    image_url: "https://images.unsplash.com/photo-1631815589968-fdb09a223b1e?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    overview_text: "KMC Manipal is one of India's premier private medical colleges. Featuring top-tier labs, high quality infrastructure, and global clinical tie-ups.",
    courses: [
      { name: "MBBS", duration_years: 5.5, fees_annual: 1780000 }
    ],
    cutoffs: [
      { exam: "NEET", category: "General", closing_rank: 24000 },
      { exam: "NEET", category: "OBC", closing_rank: 38000 },
      { exam: "NEET", category: "SC", closing_rank: 85000 },
      { exam: "NEET", category: "ST", closing_rank: 110000 }
    ],
    reviews: [
      { username: "rahul_medical", rating_overall: 4, rating_infra: 5, rating_placement: 4, rating_faculty: 4, comment: "Very expensive tuition, but infrastructure, labs, and student life in Manipal is top-tier." }
    ],
    questions: [
      { username: "geeta_r", question_text: "Is Manipal campus safe?", answers: ["Extremely safe, the entire town is a university town with student friendly security systems."] }
    ]
  },

  // MANAGEMENT COLLEGES
  {
    name: "Indian Institute of Management, Ahmedabad (IIMA)",
    location_city: "Ahmedabad",
    location_state: "Gujarat",
    fees_annual: 1250000,
    rating: 4.9,
    placement_avg_package: 34.3,
    placement_highest_package: 115.0,
    student_teacher_ratio: 8,
    stream: "Management",
    logo_url: "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    image_url: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    overview_text: "IIM Ahmedabad is widely considered the top management institute in India. Established in 1961, it is famous for its rigorous case-study teaching method, iconic brick architecture, and global executive network.",
    courses: [
      { name: "MBA - Post Graduate Program (PGP)", duration_years: 2, fees_annual: 1250000 },
      { name: "MBA-FABM (Food & Agri-Business)", duration_years: 2, fees_annual: 1100000 }
    ],
    cutoffs: [
      // For CAT, we will use mock ranks (where lower rank is better, e.g. top CAT scores translated to ranks)
      { exam: "CAT", category: "General", closing_rank: 150 },
      { exam: "CAT", category: "OBC", closing_rank: 450 },
      { exam: "CAT", category: "SC", closing_rank: 1200 },
      { exam: "CAT", category: "ST", closing_rank: 2500 }
    ],
    reviews: [
      { username: "witty_manager", rating_overall: 5, rating_infra: 5, rating_placement: 5, rating_faculty: 5, comment: "Toughest curriculum ever but builds extreme capability. The placements are second to none in Asia." }
    ],
    questions: [
      { username: "cat_crack", question_text: "Does graduation background matter in selection?", answers: ["Yes, IIMA values diversity, so non-engineers get profile score advantages during shortlisting."] }
    ]
  },
  {
    name: "Indian Institute of Management, Bangalore (IIMB)",
    location_city: "Bengaluru",
    location_state: "Karnataka",
    fees_annual: 1220000,
    rating: 4.8,
    placement_avg_package: 35.3,
    placement_highest_package: 95.0,
    student_teacher_ratio: 9,
    stream: "Management",
    logo_url: "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    image_url: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    overview_text: "Located in the silicon valley of India, IIM Bangalore is famous for its beautiful stone campus and strong focus on technology, entrepreneurship, and digital transformation.",
    courses: [
      { name: "MBA - Post Graduate Program (PGP)", duration_years: 2, fees_annual: 1225000 }
    ],
    cutoffs: [
      { exam: "CAT", category: "General", closing_rank: 220 },
      { exam: "CAT", category: "OBC", closing_rank: 600 },
      { exam: "CAT", category: "SC", closing_rank: 1500 },
      { exam: "CAT", category: "ST", closing_rank: 3000 }
    ],
    reviews: [
      { username: "tech_mba", rating_overall: 5, rating_infra: 5, rating_placement: 5, rating_faculty: 5, comment: "Stunning stone campus, superb climate of Bangalore, and exceptional corporate tie-ups." }
    ],
    questions: [
      { username: "startup_guy", question_text: "Is there support for student startups?", answers: ["Yes! NSRCEL incubator at IIMB is one of the premier startup incubators in India."] }
    ]
  },
  {
    name: "Indian Institute of Management, Calcutta (IIMC)",
    location_city: "Kolkata",
    location_state: "West Bengal",
    fees_annual: 1150000,
    rating: 4.8,
    placement_avg_package: 35.0,
    placement_highest_package: 120.0,
    student_teacher_ratio: 9,
    stream: "Management",
    logo_url: "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    image_url: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    overview_text: "The first IIM in the country, IIM Calcutta is known as the 'Finance Campus' of India due to its strong mathematical and quantitative curriculum and heavy financial recruitment.",
    courses: [
      { name: "MBA - Post Graduate Program (PGP)", duration_years: 2, fees_annual: 1150000 }
    ],
    cutoffs: [
      { exam: "CAT", category: "General", closing_rank: 280 },
      { exam: "CAT", category: "OBC", closing_rank: 700 },
      { exam: "CAT", category: "SC", closing_rank: 1800 },
      { exam: "CAT", category: "ST", closing_rank: 3200 }
    ],
    reviews: [
      { username: "fin_quant", rating_overall: 5, rating_infra: 4, rating_placement: 5, rating_faculty: 5, comment: "If you love finance and quantitative analytics, this is the mecca of MBA in India." }
    ],
    questions: [
      { username: "kolkata_boy", question_text: "How is the campus lake view?", answers: ["Stunning! The 7 lakes inside Joka campus offer an incredibly serene learning environment."] }
    ]
  },
  {
    name: "XLRI – Xavier School of Management",
    location_city: "Jamshedpur",
    location_state: "Jharkhand",
    fees_annual: 1080000,
    rating: 4.6,
    placement_avg_package: 32.7,
    placement_highest_package: 78.0,
    student_teacher_ratio: 10,
    stream: "Management",
    logo_url: "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    image_url: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    overview_text: "Founded in 1949, XLRI is India's oldest business school. It is widely considered the top school in the Asia-Pacific region for Human Resources Management (HRM).",
    courses: [
      { name: "PGDM - Human Resource Management", duration_years: 2, fees_annual: 1090000 },
      { name: "PGDM - Business Management", duration_years: 2, fees_annual: 1080000 }
    ],
    cutoffs: [
      { exam: "CAT", category: "General", closing_rank: 1200 },
      { exam: "CAT", category: "OBC", closing_rank: 2500 },
      { exam: "CAT", category: "SC", closing_rank: 6000 },
      { exam: "CAT", category: "ST", closing_rank: 10000 }
    ],
    reviews: [
      { username: "hr_enthusiast", rating_overall: 5, rating_infra: 5, rating_placement: 5, rating_faculty: 5, comment: "Best culture, best ethics, and absolutely unbeatable for HR placements in India." }
    ],
    questions: [
      { username: "priya_t", question_text: "Does XLRI take CAT or XAT?", answers: ["XLRI primarily takes XAT scores. However, for comparison we map equivalence to CAT ranks."] }
    ]
  },
  {
    name: "Symbiosis Institute of Business Management (SIBM)",
    location_city: "Pune",
    location_state: "Maharashtra",
    fees_annual: 950000,
    rating: 4.2,
    placement_avg_package: 23.0,
    placement_highest_package: 45.5,
    student_teacher_ratio: 14,
    stream: "Management",
    logo_url: "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=100&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    image_url: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    overview_text: "SIBM Pune is a premier private business school under Symbiosis International University. Perched on a hill in Lavale, Pune, it offers stellar marketing and management programs.",
    courses: [
      { name: "MBA - Marketing", duration_years: 2, fees_annual: 960000 },
      { name: "MBA - Finance", duration_years: 2, fees_annual: 950000 }
    ],
    cutoffs: [
      { exam: "CAT", category: "General", closing_rank: 3000 },
      { exam: "CAT", category: "OBC", closing_rank: 5500 },
      { exam: "CAT", category: "SC", closing_rank: 12000 },
      { exam: "CAT", category: "ST", closing_rank: 18000 }
    ],
    reviews: [
      { username: "lavale_view", rating_overall: 4, rating_infra: 5, rating_placement: 4, rating_faculty: 4, comment: "The Lavale campus is heaven on earth. Corporate exposure is top notch and student councils are highly independent." }
    ],
    questions: [
      { username: "snap_crack", question_text: "Which test score is used for SIBM?", answers: ["SIBM uses the SNAP exam scores, but we match equivalence with CAT ranking in this portal."] }
    ]
  }
];

async function seed() {
  console.log("Starting database seeding...");
  const db = await getDb();

  // Clear existing data (in order of dependencies)
  await db.run("DELETE FROM saved_comparisons;");
  await db.run("DELETE FROM saved_colleges;");
  await db.run("DELETE FROM answers;");
  await db.run("DELETE FROM questions;");
  await db.run("DELETE FROM reviews;");
  await db.run("DELETE FROM cutoffs;");
  await db.run("DELETE FROM courses;");
  await db.run("DELETE FROM colleges;");
  await db.run("DELETE FROM users;");
  
  // Reset autoincrement keys
  await db.run("DELETE FROM sqlite_sequence WHERE name IN ('colleges', 'courses', 'cutoffs', 'reviews', 'questions', 'answers', 'users', 'saved_comparisons');");

  console.log("Cleared existing data.");

  // 1. Create a default user
  const passwordHash = await bcrypt.hash("password123", 10);
  const userResult = await db.run(
    "INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)",
    ["admin", "admin@edunavigate.com", passwordHash]
  );
  const defaultUserId = userResult.lastID;
  console.log(`Created default user 'admin' (ID: ${defaultUserId})`);

  // Create another user for comments
  const rohitHash = await bcrypt.hash("password123", 10);
  await db.run("INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)", ["rohit_sharma", "rohit@gmail.com", rohitHash]);
  const snehaHash = await bcrypt.hash("password123", 10);
  await db.run("INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)", ["sneha_patel", "sneha@gmail.com", snehaHash]);
  const userCommentId = defaultUserId; // fallback if needed

  // 2. Loop through and insert colleges, courses, cutoffs, reviews, and Q&A
  for (const col of mockColleges) {
    const colResult = await db.run(
      `INSERT INTO colleges (name, location_city, location_state, fees_annual, rating, placement_avg_package, placement_highest_package, student_teacher_ratio, stream, logo_url, image_url, overview_text)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        col.name,
        col.location_city,
        col.location_state,
        col.fees_annual,
        col.rating,
        col.placement_avg_package,
        col.placement_highest_package,
        col.student_teacher_ratio,
        col.stream,
        col.logo_url,
        col.image_url,
        col.overview_text
      ]
    );

    const collegeId = colResult.lastID;

    // Insert courses
    for (const crs of col.courses) {
      await db.run(
        "INSERT INTO courses (college_id, name, duration_years, fees_annual) VALUES (?, ?, ?, ?)",
        [collegeId, crs.name, crs.duration_years, crs.fees_annual]
      );
    }

    // Insert cutoffs
    for (const cut of col.cutoffs) {
      await db.run(
        "INSERT INTO cutoffs (college_id, exam, category, stream, closing_rank) VALUES (?, ?, ?, ?, ?)",
        [collegeId, cut.exam, cut.category, col.stream, cut.closing_rank]
      );
    }

    // Insert reviews
    for (const rev of col.reviews) {
      // Find or default user ID
      const userRow = await db.get("SELECT id FROM users WHERE username = ?", [rev.username]);
      const userId = userRow ? userRow.id : defaultUserId;
      await db.run(
        `INSERT INTO reviews (college_id, user_id, username, rating_overall, rating_infra, rating_placement, rating_faculty, comment)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [collegeId, userId, rev.username, rev.rating_overall, rev.rating_infra, rev.rating_placement, rev.rating_faculty, rev.comment]
      );
    }

    // Insert questions and answers
    for (const q of col.questions) {
      const qResult = await db.run(
        "INSERT INTO questions (college_id, user_id, username, question_text) VALUES (?, ?, ?, ?)",
        [collegeId, defaultUserId, q.username, q.question_text]
      );
      const questionId = qResult.lastID;

      for (const ans of q.answers) {
        await db.run(
          "INSERT INTO answers (question_id, user_id, username, answer_text) VALUES (?, ?, ?, ?)",
          [questionId, defaultUserId, "edu_moderator", ans]
        );
      }
    }
  }

  console.log("Database seeded successfully with 15 detailed colleges!");
  process.exit(0);
}

seed().catch(err => {
  console.error("Seeding failed:", err);
  process.exit(1);
});
