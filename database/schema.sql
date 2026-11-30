-- Student Placement Management System - MySQL Schema
-- Engine: MySQL 8.0+

CREATE DATABASE IF NOT EXISTS student_placement_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE student_placement_db;

-- Drop in reverse dependency order when re-initializing cleanly
DROP TABLE IF EXISTS applications;
DROP TABLE IF EXISTS jobs;
DROP TABLE IF EXISTS companies;
DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS users;

-- 1. Users table (Authentication & Role-Based Access)
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'student') NOT NULL DEFAULT 'student',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Students table
CREATE TABLE students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL UNIQUE,
  roll_number VARCHAR(40) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone VARCHAR(25) NOT NULL,
  department VARCHAR(80) NOT NULL,
  graduation_year YEAR NOT NULL,
  cgpa DECIMAL(4, 2) NOT NULL DEFAULT 0.00,
  active_backlogs INT NOT NULL DEFAULT 0,
  skills TEXT NULL,
  resume_url VARCHAR(500) NULL,
  placement_status ENUM('Unplaced', 'Placed', 'Opted Out') NOT NULL DEFAULT 'Unplaced',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_students_cgpa CHECK (cgpa >= 0.00 AND cgpa <= 10.00),
  CONSTRAINT chk_students_backlogs CHECK (active_backlogs >= 0),
  CONSTRAINT fk_students_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE INDEX idx_students_department ON students(department);
CREATE INDEX idx_students_status ON students(placement_status);

-- 3. Companies table
CREATE TABLE companies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(160) NOT NULL UNIQUE,
  industry VARCHAR(100) NOT NULL,
  location VARCHAR(150) NOT NULL,
  website VARCHAR(300) NULL,
  tier ENUM('Super Dream', 'Dream', 'Core', 'Startup') NOT NULL DEFAULT 'Core',
  hr_name VARCHAR(120) NOT NULL,
  hr_email VARCHAR(160) NOT NULL,
  hr_phone VARCHAR(25) NULL,
  description TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE INDEX idx_companies_industry ON companies(industry);
CREATE INDEX idx_companies_tier ON companies(tier);

-- 4. Job Opportunities table
CREATE TABLE jobs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_id INT NOT NULL,
  title VARCHAR(160) NOT NULL,
  job_type ENUM('Full-Time', 'Internship', 'Internship + PPO') NOT NULL DEFAULT 'Full-Time',
  package_lpa DECIMAL(6, 2) NOT NULL,
  location VARCHAR(150) NOT NULL,
  eligible_departments VARCHAR(255) NOT NULL DEFAULT 'ALL',
  min_cgpa DECIMAL(4, 2) NOT NULL DEFAULT 6.00,
  max_backlogs INT NOT NULL DEFAULT 0,
  openings INT NOT NULL DEFAULT 1,
  deadline DATE NOT NULL,
  status ENUM('Open', 'Closed', 'On Hold') NOT NULL DEFAULT 'Open',
  description TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_jobs_package CHECK (package_lpa >= 0),
  CONSTRAINT chk_jobs_min_cgpa CHECK (min_cgpa >= 0.00 AND min_cgpa <= 10.00),
  CONSTRAINT chk_jobs_openings CHECK (openings >= 1),
  CONSTRAINT fk_jobs_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE INDEX idx_jobs_status ON jobs(status);
CREATE INDEX idx_jobs_deadline ON jobs(deadline);

-- 5. Placement Applications table
CREATE TABLE applications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  job_id INT NOT NULL,
  status ENUM('Applied', 'Shortlisted', 'Interview Scheduled', 'Selected', 'Rejected', 'Withdrawn') NOT NULL DEFAULT 'Applied',
  cover_note TEXT NULL,
  interview_date DATETIME NULL,
  offered_ctc_lpa DECIMAL(6, 2) NULL,
  remarks VARCHAR(500) NULL,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_student_job UNIQUE (student_id, job_id),
  CONSTRAINT fk_applications_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_applications_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE INDEX idx_applications_status ON applications(status);
