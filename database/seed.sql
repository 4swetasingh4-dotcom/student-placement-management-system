-- Student Placement Management System - Seed Data
-- Demo credentials (passwords hashed with bcryptjs for "Admin@123" and "Student@123")
-- Note: Running `npm run db:init` generates fresh hashes via server/scripts/initDb.js as well.

USE student_placement_db;

INSERT INTO users (id, name, email, password_hash, role) VALUES
  (1, 'Dr. Ananya Sharma (TPO)', 'admin@college.edu', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'admin'),
  (2, 'Aarav Patel', 'aarav.patel@college.edu', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'student'),
  (3, 'Priya Nair', 'priya.nair@college.edu', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'student'),
  (4, 'Rohan Verma', 'rohan.verma@college.edu', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'student');

INSERT INTO students (id, user_id, roll_number, full_name, email, phone, department, graduation_year, cgpa, active_backlogs, skills, resume_url, placement_status) VALUES
  (1, 2, 'CS2023001', 'Aarav Patel', 'aarav.patel@college.edu', '+91-9876543210', 'Computer Science', 2027, 8.95, 0, 'React.js, Node.js, MySQL, JavaScript, REST APIs, Git', 'https://drive.google.com/example-aarav-resume', 'Placed'),
  (2, 3, 'CS2023014', 'Priya Nair', 'priya.nair@college.edu', '+91-9876543211', 'Computer Science', 2027, 9.20, 0, 'Java, Spring Boot, React, SQL, Docker, System Design', 'https://drive.google.com/example-priya-resume', 'Unplaced'),
  (3, 4, 'IT2023008', 'Rohan Verma', 'rohan.verma@college.edu', '+91-9876543212', 'Information Technology', 2027, 7.85, 0, 'Python, Django, MySQL, HTML, CSS, Postman', 'https://drive.google.com/example-rohan-resume', 'Unplaced'),
  (4, NULL, 'EC2023022', 'Sneha Iyer', 'sneha.iyer@college.edu', '+91-9876543213', 'Electronics & Comm', 2027, 8.40, 0, 'Embedded C, VLSI, Python, MATLAB, IoT', 'https://drive.google.com/example-sneha-resume', 'Placed'),
  (5, NULL, 'ME2023019', 'Vikram Rao', 'vikram.rao@college.edu', '+91-9876543214', 'Mechanical', 2027, 7.20, 1, 'AutoCAD, SolidWorks, ANSYS, Python', NULL, 'Unplaced'),
  (6, NULL, 'CS2023045', 'Meera Krishnan', 'meera.k@college.edu', '+91-9876543215', 'Computer Science', 2027, 8.65, 0, 'TypeScript, React, Express, PostgreSQL, AWS', 'https://drive.google.com/example-meera-resume', 'Unplaced');

INSERT INTO companies (id, name, industry, location, website, tier, hr_name, hr_email, hr_phone, description) VALUES
  (1, 'Apex Cloud Technologies', 'Cloud & SaaS', 'Bengaluru', 'https://apexcloud.example.com', 'Super Dream', 'Kiran Deshmukh', 'kiran.d@apexcloud.example.com', '+91-80-44556677', 'Enterprise cloud infrastructure and distributed developer tooling company.'),
  (2, 'FinPulse Analytics', 'FinTech', 'Hyderabad', 'https://finpulse.example.com', 'Dream', 'Neha Kulkarni', 'careers@finpulse.example.com', '+91-40-22334455', 'Real-time payment intelligence and risk analytics platform.'),
  (3, 'Vanguard Semiconductors', 'Semiconductors & IoT', 'Pune', 'https://vanguardsemi.example.com', 'Core', 'Siddharth Menon', 'talent@vanguardsemi.example.com', '+91-20-66778899', 'Edge AI silicon and automotive microcontroller engineering firm.'),
  (4, 'LaunchPad Labs', 'Product Startup', 'Chennai', 'https://launchpadlabs.example.com', 'Startup', 'Divya Subramanian', 'hiring@launchpadlabs.example.com', '+91-44-33445566', 'Fast-growing B2B workflow automation startup.');

INSERT INTO jobs (id, company_id, title, job_type, package_lpa, location, eligible_departments, min_cgpa, max_backlogs, openings, deadline, status, description) VALUES
  (1, 1, 'Software Development Engineer - I', 'Full-Time', 18.50, 'Bengaluru', 'Computer Science, Information Technology', 8.00, 0, 5, '2027-02-28', 'Open', 'Build scalable REST microservices and React dashboards for enterprise cloud customers.'),
  (2, 2, 'Full Stack Developer', 'Internship + PPO', 12.00, 'Hyderabad', 'Computer Science, Information Technology, Electronics & Comm', 7.50, 0, 8, '2027-02-15', 'Open', '6-month paid internship with guaranteed PPO evaluation working with React, Node.js, and MySQL.'),
  (3, 3, 'Embedded Systems Engineer', 'Full-Time', 9.50, 'Pune', 'Electronics & Comm, Computer Science', 7.00, 0, 4, '2027-03-10', 'Open', 'Firmware and hardware-software co-design for next-gen automotive controllers.'),
  (4, 4, 'Associate Product Engineer', 'Full-Time', 8.25, 'Chennai (Hybrid)', 'ALL', 6.50, 1, 6, '2027-03-20', 'Open', 'End-to-end feature ownership across React frontend and Node.js backend APIs.'),
  (5, 1, 'Cloud Reliability Intern', 'Internship', 7.20, 'Bengaluru', 'Computer Science, Information Technology', 7.50, 0, 3, '2026-12-20', 'Closed', 'Site reliability automation and observability tooling.');

INSERT INTO applications (id, student_id, job_id, status, cover_note, interview_date, offered_ctc_lpa, remarks) VALUES
  (1, 1, 1, 'Selected', 'Experienced in building full-stack React + Node.js + MySQL applications.', '2026-11-18 10:30:00', 18.50, 'Strong system design and SQL optimization round.'),
  (2, 2, 1, 'Interview Scheduled', 'Passionate about backend architecture and distributed systems.', '2026-12-05 14:00:00', NULL, 'Cleared coding round with 95% score.'),
  (3, 3, 2, 'Shortlisted', 'Built multiple REST APIs and tested workflows in Postman.', NULL, NULL, 'Shortlisted for technical interview.'),
  (4, 4, 3, 'Selected', 'Strong foundation in Embedded C and VLSI projects.', '2026-11-20 11:00:00', 9.50, 'Offer letter issued.'),
  (5, 6, 2, 'Applied', 'Full-stack TypeScript & React projects in portfolio.', NULL, NULL, 'Application received.');
