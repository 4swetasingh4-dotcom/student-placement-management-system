import { query } from '../config/db.js';

export async function getDashboardStats(req, res) {
  const [studentCounts] = await query(`
    SELECT
      COUNT(*) AS total_students,
      SUM(CASE WHEN placement_status = 'Placed' THEN 1 ELSE 0 END) AS placed_students,
      SUM(CASE WHEN placement_status = 'Unplaced' THEN 1 ELSE 0 END) AS unplaced_students,
      ROUND(AVG(cgpa), 2) AS average_cgpa
    FROM students
  `);

  const [companyCounts] = await query(`
    SELECT COUNT(*) AS total_companies FROM companies
  `);

  const [jobCounts] = await query(`
    SELECT
      COUNT(*) AS total_jobs,
      SUM(CASE WHEN status = 'Open' THEN 1 ELSE 0 END) AS open_jobs,
      COALESCE(SUM(CASE WHEN status = 'Open' THEN openings ELSE 0 END), 0) AS total_openings,
      COALESCE(MAX(package_lpa), 0) AS highest_package_lpa
    FROM jobs
  `);

  const [appCounts] = await query(`
    SELECT
      COUNT(*) AS total_applications,
      SUM(CASE WHEN status = 'Selected' THEN 1 ELSE 0 END) AS selected_count,
      SUM(CASE WHEN status = 'Interview Scheduled' THEN 1 ELSE 0 END) AS interview_count,
      SUM(CASE WHEN status = 'Shortlisted' THEN 1 ELSE 0 END) AS shortlisted_count,
      ROUND(AVG(CASE WHEN status = 'Selected' THEN offered_ctc_lpa END), 2) AS avg_offered_ctc
    FROM applications
  `);

  const departmentBreakdown = await query(`
    SELECT
      department,
      COUNT(*) AS total,
      SUM(CASE WHEN placement_status = 'Placed' THEN 1 ELSE 0 END) AS placed
    FROM students
    GROUP BY department
    ORDER BY total DESC
  `);

  const recentApplications = await query(`
    SELECT
      a.id,
      a.status,
      a.applied_at,
      a.offered_ctc_lpa,
      s.full_name AS student_name,
      s.roll_number,
      j.title AS job_title,
      c.name AS company_name
    FROM applications a
    JOIN students s ON a.student_id = s.id
    JOIN jobs j ON a.job_id = j.id
    JOIN companies c ON j.company_id = c.id
    ORDER BY a.applied_at DESC
    LIMIT 6
  `);

  const openDrives = await query(`
    SELECT
      j.id,
      j.title,
      j.job_type,
      j.package_lpa,
      j.deadline,
      j.openings,
      c.name AS company_name,
      c.tier
    FROM jobs j
    JOIN companies c ON j.company_id = c.id
    WHERE j.status = 'Open'
    ORDER BY j.deadline ASC
    LIMIT 5
  `);

  const totalStudents = Number(studentCounts?.total_students || 0);
  const placedStudents = Number(studentCounts?.placed_students || 0);
  const placementRate = totalStudents > 0 ? Number(((placedStudents / totalStudents) * 100).toFixed(1)) : 0;

  res.json({
    success: true,
    data: {
      summary: {
        total_students: totalStudents,
        placed_students: placedStudents,
        unplaced_students: Number(studentCounts?.unplaced_students || 0),
        placement_rate: placementRate,
        average_cgpa: Number(studentCounts?.average_cgpa || 0),
        total_companies: Number(companyCounts?.total_companies || 0),
        total_jobs: Number(jobCounts?.total_jobs || 0),
        open_jobs: Number(jobCounts?.open_jobs || 0),
        total_openings: Number(jobCounts?.total_openings || 0),
        highest_package_lpa: Number(jobCounts?.highest_package_lpa || 0),
        total_applications: Number(appCounts?.total_applications || 0),
        selected_count: Number(appCounts?.selected_count || 0),
        interview_count: Number(appCounts?.interview_count || 0),
        shortlisted_count: Number(appCounts?.shortlisted_count || 0),
        avg_offered_ctc: Number(appCounts?.avg_offered_ctc || 0)
      },
      departmentBreakdown,
      recentApplications,
      openDrives
    }
  });
}
