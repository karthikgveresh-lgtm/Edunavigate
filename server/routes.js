import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getDb } from './db.js';

const router = express.Router();
const JWT_SECRET = 'edunavigate-super-secret-key-12345';

// Authentication Middleware
export async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: "Access token missing" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ error: "Invalid or expired token" });
  }
}

// Optional Auth Middleware (for pages that show bookmark states if logged in, but don't restrict access)
export async function optionalAuthenticate(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
  } catch (err) {
    // Ignore invalid tokens for optional endpoints
  }
  next();
}

// AUTH ENDPOINTS

// Register
router.post('/auth/register', async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: "All fields are required" });
  }

  try {
    const db = await getDb();
    
    // Check if user exists
    const existingUser = await db.get("SELECT id FROM users WHERE username = ? OR email = ?", [username, email]);
    if (existingUser) {
      return res.status(409).json({ error: "Username or Email already registered" });
    }

    // Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Insert user
    const result = await db.run(
      "INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)",
      [username, email, passwordHash]
    );

    const userId = result.lastID;
    const token = jwt.sign({ id: userId, username, email }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      message: "Registration successful",
      token,
      user: { id: userId, username, email }
    });
  } catch (error) {
    console.error("Register Error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Login
router.post('/auth/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: "Username/Email and password are required" });
  }

  try {
    const db = await getDb();
    
    // Find user by username or email
    const user = await db.get(
      "SELECT id, username, email, password_hash FROM users WHERE username = ? OR email = ?",
      [username, username]
    );

    if (!user) {
      return res.status(401).json({ error: "Invalid username/email or password" });
    }

    // Verify password
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: "Invalid username/email or password" });
    }

    const token = jwt.sign({ id: user.id, username: user.username, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      message: "Login successful",
      token,
      user: { id: user.id, username: user.username, email: user.email }
    });
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get Current User Profile
router.get('/auth/me', authenticateToken, async (req, res) => {
  try {
    const db = await getDb();
    const user = await db.get("SELECT id, username, email, created_at FROM users WHERE id = ?", [req.user.id]);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json({ user });
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
});


// COLLEGE ENDPOINTS

// 1. College Listing + Search + Filtering + Sorting + Pagination
router.get('/colleges', optionalAuthenticate, async (req, res) => {
  try {
    const db = await getDb();
    const {
      search,
      stream,
      state,
      minFees,
      maxFees,
      minRating,
      sort,
      page = 1,
      limit = 6
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    let queryConditions = [];
    let queryParams = [];

    // Search filter (name, city, state)
    if (search) {
      queryConditions.push("(name LIKE ? OR location_city LIKE ? OR location_state LIKE ?)");
      const searchParam = `%${search}%`;
      queryParams.push(searchParam, searchParam, searchParam);
    }

    // Stream filter
    if (stream) {
      queryConditions.push("stream = ?");
      queryParams.push(stream);
    }

    // State filter
    if (state) {
      queryConditions.push("location_state = ?");
      queryParams.push(state);
    }

    // Fees filter
    if (minFees) {
      queryConditions.push("fees_annual >= ?");
      queryParams.push(parseInt(minFees));
    }
    if (maxFees) {
      queryConditions.push("fees_annual <= ?");
      queryParams.push(parseInt(maxFees));
    }

    // Rating filter
    if (minRating) {
      queryConditions.push("rating >= ?");
      queryParams.push(parseFloat(minRating));
    }

    // Build the query
    let whereClause = queryConditions.length > 0 ? "WHERE " + queryConditions.join(" AND ") : "";

    // Count total matches for pagination
    const countQuery = `SELECT COUNT(*) as count FROM colleges ${whereClause}`;
    const totalRow = await db.get(countQuery, queryParams);
    const totalColleges = totalRow ? totalRow.count : 0;

    // Sorting
    let orderBy = "ORDER BY rating DESC"; // default sort
    if (sort) {
      switch (sort) {
        case 'rating_desc':
          orderBy = "ORDER BY rating DESC";
          break;
        case 'fees_asc':
          orderBy = "ORDER BY fees_annual ASC";
          break;
        case 'fees_desc':
          orderBy = "ORDER BY fees_annual DESC";
          break;
        case 'placement_desc':
          orderBy = "ORDER BY placement_avg_package DESC";
          break;
      }
    }

    // Fetch colleges
    const collegesQuery = `
      SELECT id, name, location_city, location_state, fees_annual, rating, 
             placement_avg_package, placement_highest_package, student_teacher_ratio, 
             stream, logo_url, image_url
      FROM colleges 
      ${whereClause} 
      ${orderBy} 
      LIMIT ? OFFSET ?
    `;
    const fetchParams = [...queryParams, parseInt(limit), offset];
    const colleges = await db.all(collegesQuery, fetchParams);

    // If user is logged in, attach bookmark statuses
    if (req.user) {
      const savedColleges = await db.all("SELECT college_id FROM saved_colleges WHERE user_id = ?", [req.user.id]);
      const savedIds = new Set(savedColleges.map(c => c.college_id));
      colleges.forEach(col => {
        col.is_bookmarked = savedIds.has(col.id);
      });
    } else {
      colleges.forEach(col => {
        col.is_bookmarked = false;
      });
    }

    // Get list of unique states for dropdown filter options
    const states = await db.all("SELECT DISTINCT location_state FROM colleges ORDER BY location_state ASC");

    res.json({
      colleges,
      total: totalColleges,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(totalColleges / parseInt(limit)),
      availableStates: states.map(s => s.location_state)
    });

  } catch (error) {
    console.error("Fetch Colleges Error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// 2. College Detail Page
router.get('/colleges/:id', optionalAuthenticate, async (req, res) => {
  const collegeId = parseInt(req.params.id);

  try {
    const db = await getDb();

    // Get basic college details
    const college = await db.get("SELECT * FROM colleges WHERE id = ?", [collegeId]);
    if (!college) {
      return res.status(404).json({ error: "College not found" });
    }

    // Get courses
    const courses = await db.all("SELECT id, name, duration_years, fees_annual FROM courses WHERE college_id = ?", [collegeId]);

    // Get reviews
    const reviews = await db.all("SELECT id, username, rating_overall, rating_infra, rating_placement, rating_faculty, comment, created_at FROM reviews WHERE college_id = ? ORDER BY created_at DESC", [collegeId]);

    // Get Q&A
    const questions = await db.all("SELECT id, username, question_text, created_at FROM questions WHERE college_id = ? ORDER BY created_at DESC", [collegeId]);

    // Populate answers for each question
    for (const q of questions) {
      q.answers = await db.all("SELECT id, username, answer_text, created_at FROM answers WHERE question_id = ? ORDER BY created_at ASC", [q.id]);
    }

    // Check bookmark status
    let isBookmarked = false;
    if (req.user) {
      const saved = await db.get("SELECT 1 FROM saved_colleges WHERE user_id = ? AND college_id = ?", [req.user.id, collegeId]);
      isBookmarked = !!saved;
    }

    res.json({
      ...college,
      is_bookmarked: isBookmarked,
      courses,
      reviews,
      questions
    });

  } catch (error) {
    console.error("Get College Detail Error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});


// 3. Post Review
router.post('/colleges/:id/reviews', authenticateToken, async (req, res) => {
  const collegeId = parseInt(req.params.id);
  const { rating_overall, rating_infra, rating_placement, rating_faculty, comment } = req.body;

  if (!rating_overall || !comment) {
    return res.status(400).json({ error: "Rating and comment content are required" });
  }

  try {
    const db = await getDb();

    // Check if user already reviewed
    const existing = await db.get("SELECT id FROM reviews WHERE college_id = ? AND user_id = ?", [collegeId, req.user.id]);
    if (existing) {
      return res.status(409).json({ error: "You have already reviewed this college. Edit review feature is not implemented." });
    }

    // Insert review
    await db.run(
      `INSERT INTO reviews (college_id, user_id, username, rating_overall, rating_infra, rating_placement, rating_faculty, comment)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        collegeId,
        req.user.id,
        req.user.username,
        parseInt(rating_overall),
        parseInt(rating_infra || rating_overall),
        parseInt(rating_placement || rating_overall),
        parseInt(rating_faculty || rating_overall),
        comment
      ]
    );

    // Recalculate average rating of the college
    const ratings = await db.all("SELECT rating_overall FROM reviews WHERE college_id = ?", [collegeId]);
    const totalRating = ratings.reduce((sum, r) => sum + r.rating_overall, 0);
    const newAvgRating = parseFloat((totalRating / ratings.length).toFixed(1));

    await db.run("UPDATE colleges SET rating = ? WHERE id = ?", [newAvgRating, collegeId]);

    res.status(201).json({ message: "Review posted successfully", newRating: newAvgRating });
  } catch (error) {
    console.error("Post Review Error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});


// 4. Post Q&A Question
router.post('/colleges/:id/questions', authenticateToken, async (req, res) => {
  const collegeId = parseInt(req.params.id);
  const { question_text } = req.body;

  if (!question_text || question_text.trim() === "") {
    return res.status(400).json({ error: "Question text cannot be empty" });
  }

  try {
    const db = await getDb();
    const result = await db.run(
      "INSERT INTO questions (college_id, user_id, username, question_text) VALUES (?, ?, ?, ?)",
      [collegeId, req.user.id, req.user.username, question_text]
    );

    res.status(201).json({
      message: "Question posted successfully",
      question: {
        id: result.lastID,
        username: req.user.username,
        question_text,
        created_at: new Date().toISOString(),
        answers: []
      }
    });
  } catch (error) {
    console.error("Post Question Error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});


// 5. Post Q&A Answer
router.post('/questions/:id/answers', authenticateToken, async (req, res) => {
  const questionId = parseInt(req.params.id);
  const { answer_text } = req.body;

  if (!answer_text || answer_text.trim() === "") {
    return res.status(400).json({ error: "Answer text cannot be empty" });
  }

  try {
    const db = await getDb();

    // Verify question exists
    const question = await db.get("SELECT id FROM questions WHERE id = ?", [questionId]);
    if (!question) {
      return res.status(404).json({ error: "Question not found" });
    }

    const result = await db.run(
      "INSERT INTO answers (question_id, user_id, username, answer_text) VALUES (?, ?, ?, ?)",
      [questionId, req.user.id, req.user.username, answer_text]
    );

    res.status(201).json({
      message: "Answer posted successfully",
      answer: {
        id: result.lastID,
        username: req.user.username,
        answer_text,
        created_at: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error("Post Answer Error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});


// COMPARE COLLEGES ENDPOINT

router.get('/compare', async (req, res) => {
  const { ids } = req.query; // Expects comma-separated list of IDs, e.g. "1,2,3"

  if (!ids) {
    return res.status(400).json({ error: "Provide a list of college IDs via 'ids' query parameter (e.g. ids=1,2)" });
  }

  const collegeIds = ids.split(',').map(id => parseInt(id)).filter(id => !isNaN(id));
  if (collegeIds.length === 0) {
    return res.status(400).json({ error: "Invalid college IDs" });
  }

  try {
    const db = await getDb();
    
    // Retrieve colleges matching the list
    const placeholders = collegeIds.map(() => '?').join(',');
    const collegesQuery = `SELECT * FROM colleges WHERE id IN (${placeholders})`;
    const colleges = await db.all(collegesQuery, collegeIds);

    // Retrieve courses for all these colleges
    const coursesQuery = `SELECT * FROM courses WHERE college_id IN (${placeholders})`;
    const courses = await db.all(coursesQuery, collegeIds);

    // Group courses by college ID
    const collegeCoursesMap = {};
    courses.forEach(course => {
      if (!collegeCoursesMap[course.college_id]) {
        collegeCoursesMap[course.college_id] = [];
      }
      collegeCoursesMap[course.college_id].push(course);
    });

    // Attach courses to each college
    const result = colleges.map(col => ({
      ...col,
      courses: collegeCoursesMap[col.id] || []
    }));

    res.json({ colleges: result });
  } catch (error) {
    console.error("Compare Error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});


// PREDICTOR TOOL ENDPOINT

router.get('/predictor', async (req, res) => {
  const { exam, rank, category, stream } = req.query;

  if (!exam || !rank || !category) {
    return res.status(400).json({ error: "Exam name, rank, and category are required parameters" });
  }

  const userRank = parseInt(rank);
  if (isNaN(userRank) || userRank <= 0) {
    return res.status(400).json({ error: "Rank must be a positive integer" });
  }

  try {
    const db = await getDb();

    // Query cutoffs matching the exam and category
    let cutoffQuery = `
      SELECT c.closing_rank, col.id, col.name, col.location_city, col.location_state, 
             col.fees_annual, col.rating, col.placement_avg_package, col.placement_highest_package,
             col.stream, col.logo_url, col.image_url
      FROM cutoffs c
      INNER JOIN colleges col ON c.college_id = col.id
      WHERE c.exam = ? AND c.category = ?
    `;
    const params = [exam, category];

    if (stream) {
      cutoffQuery += " AND col.stream = ?";
      params.push(stream);
    }

    const cutoffs = await db.all(cutoffQuery, params);

    // Calculate prediction probabilities:
    // Safe: userRank <= closing_rank * 0.8  (very high chance, rank is 20%+ lower than cutoff)
    // Match: userRank > closing_rank * 0.8 AND userRank <= closing_rank (moderate chance, close to cutoff)
    // Reach: userRank > closing_rank AND userRank <= closing_rank * 1.3 (stretch chance, spot round/counseling)
    const predictions = cutoffs.map(item => {
      let probability = "Unlikely";
      let badgeColor = "red";

      if (userRank <= item.closing_rank * 0.8) {
        probability = "Safe";
        badgeColor = "green";
      } else if (userRank <= item.closing_rank) {
        probability = "Match";
        badgeColor = "yellow";
      } else if (userRank <= item.closing_rank * 1.3) {
        probability = "Reach";
        badgeColor = "orange";
      }

      return {
        college: {
          id: item.id,
          name: item.name,
          location_city: item.location_city,
          location_state: item.location_state,
          fees_annual: item.fees_annual,
          rating: item.rating,
          placement_avg_package: item.placement_avg_package,
          placement_highest_package: item.placement_highest_package,
          stream: item.stream,
          logo_url: item.logo_url,
          image_url: item.image_url
        },
        cutoff_closing_rank: item.closing_rank,
        user_rank: userRank,
        probability,
        badgeColor
      };
    }).filter(pred => pred.probability !== "Unlikely"); // Hide unlikely matches to keep output focused

    // Sort predictions: Safe first, then Match, then Reach. Within groups, sort by college rating desc.
    predictions.sort((a, b) => {
      const probOrder = { "Safe": 1, "Match": 2, "Reach": 3 };
      if (probOrder[a.probability] !== probOrder[b.probability]) {
        return probOrder[a.probability] - probOrder[b.probability];
      }
      return b.college.rating - a.college.rating;
    });

    res.json({
      exam,
      rank: userRank,
      category,
      stream: stream || "All",
      results: predictions
    });

  } catch (error) {
    console.error("Predictor Error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});


// SAVED ITEMS ENDPOINTS

// 1. Bookmark a college
router.post('/saved/colleges', authenticateToken, async (req, res) => {
  const { college_id } = req.body;

  if (!college_id) {
    return res.status(400).json({ error: "college_id is required" });
  }

  try {
    const db = await getDb();
    
    // Verify college exists
    const college = await db.get("SELECT id FROM colleges WHERE id = ?", [parseInt(college_id)]);
    if (!college) {
      return res.status(404).json({ error: "College not found" });
    }

    // Insert bookmark
    await db.run(
      "INSERT OR IGNORE INTO saved_colleges (user_id, college_id) VALUES (?, ?)",
      [req.user.id, parseInt(college_id)]
    );

    res.status(201).json({ message: "College saved successfully", collegeId: parseInt(college_id) });
  } catch (error) {
    console.error("Bookmark College Error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// 2. Remove bookmark
router.delete('/saved/colleges/:id', authenticateToken, async (req, res) => {
  const collegeId = parseInt(req.params.id);

  try {
    const db = await getDb();
    await db.run(
      "DELETE FROM saved_colleges WHERE user_id = ? AND college_id = ?",
      [req.user.id, collegeId]
    );

    res.json({ message: "College removed from bookmarks", collegeId });
  } catch (error) {
    console.error("Delete Bookmark Error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// 3. Get bookmarked colleges
router.get('/saved/colleges', authenticateToken, async (req, res) => {
  try {
    const db = await getDb();
    const colleges = await db.all(`
      SELECT c.id, c.name, c.location_city, c.location_state, c.fees_annual, c.rating, 
             c.placement_avg_package, c.placement_highest_package, c.stream, c.logo_url, c.image_url
      FROM saved_colleges s
      INNER JOIN colleges c ON s.college_id = c.id
      WHERE s.user_id = ?
      ORDER BY s.created_at DESC
    `, [req.user.id]);

    colleges.forEach(col => {
      col.is_bookmarked = true;
    });

    res.json({ colleges });
  } catch (error) {
    console.error("Get Bookmarked Error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// 4. Save custom comparison
router.post('/saved/comparisons', authenticateToken, async (req, res) => {
  const { name, college_ids } = req.body; // college_ids should be an array of IDs e.g. [1, 2]

  if (!name || !college_ids || !Array.isArray(college_ids) || college_ids.length === 0) {
    return res.status(400).json({ error: "Comparison name and non-empty college_ids array are required" });
  }

  const idsStr = college_ids.join(',');

  try {
    const db = await getDb();
    const result = await db.run(
      "INSERT INTO saved_comparisons (user_id, name, college_ids) VALUES (?, ?, ?)",
      [req.user.id, name, idsStr]
    );

    res.status(201).json({
      message: "Comparison saved successfully",
      comparison: {
        id: result.lastID,
        name,
        college_ids: idsStr,
        created_at: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error("Save Comparison Error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// 5. Get saved comparisons
router.get('/saved/comparisons', authenticateToken, async (req, res) => {
  try {
    const db = await getDb();
    const comparisons = await db.all(
      "SELECT id, name, college_ids, created_at FROM saved_comparisons WHERE user_id = ? ORDER BY created_at DESC",
      [req.user.id]
    );

    // Resolve college details for each saved comparison
    for (const comp of comparisons) {
      const ids = comp.college_ids.split(',').map(id => parseInt(id));
      const placeholders = ids.map(() => '?').join(',');
      const colleges = await db.all(
        `SELECT id, name, location_city, stream, rating, logo_url FROM colleges WHERE id IN (${placeholders})`,
        ids
      );
      comp.colleges = colleges;
    }

    res.json({ comparisons });
  } catch (error) {
    console.error("Get Saved Comparisons Error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
