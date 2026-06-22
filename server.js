/* server.js - Full-Stack Express Server & SQLite Database */

require('dotenv').config();
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_key_123';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

// Ensure database file directory exists
const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

// --- Database Initialization ---
db.serialize(() => {
  // Create Users table
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create Projects table
  db.run(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      root_node_id TEXT NOT NULL,
      nodes_json TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
  console.log('✓ SQLite database initialized successfully.');
});

// --- Middleware ---
app.use(express.json());
app.use(express.static(__dirname));

// --- JWT Verification Middleware ---
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Access token missing.' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token.' });
    }
    req.user = decoded; // Contains id and username
    next();
  });
}

// --- Auth Routes ---

// Register User
app.post('/api/auth/register', (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password || username.trim().length < 3 || password.length < 5) {
    return res.status(400).json({ error: 'Username must be >= 3 chars, password >= 5 chars.' });
  }

  const saltRounds = 10;
  bcrypt.hash(password, saltRounds, (err, hash) => {
    if (err) {
      return res.status(500).json({ error: 'Password processing error.' });
    }

    db.run(
      `INSERT INTO users (username, password_hash) VALUES (?, ?)`,
      [username.trim(), hash],
      function (dbErr) {
        if (dbErr) {
          if (dbErr.message.includes('UNIQUE constraint failed')) {
            return res.status(400).json({ error: 'Username already taken.' });
          }
          return res.status(500).json({ error: 'Database registry error.' });
        }
        
        const userId = this.lastID;
        const token = jwt.sign({ id: userId, username: username.trim() }, JWT_SECRET, { expiresIn: '7d' });
        
        res.status(201).json({
          message: 'Registration successful!',
          user: { id: userId, username: username.trim() },
          token
        });
      }
    );
  });
});

// Login User
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required.' });
  }

  db.get(
    `SELECT * FROM users WHERE username = ?`,
    [username.trim()],
    (err, user) => {
      if (err) {
        return res.status(500).json({ error: 'Database lookup error.' });
      }
      if (!user) {
        return res.status(400).json({ error: 'Invalid username or password.' });
      }

      bcrypt.compare(password, user.password_hash, (bcryptErr, isMatch) => {
        if (bcryptErr) {
          return res.status(500).json({ error: 'Password authentication error.' });
        }
        if (!isMatch) {
          return res.status(400).json({ error: 'Invalid username or password.' });
        }

        const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });

        res.json({
          message: 'Login successful!',
          user: { id: user.id, username: user.username },
          token
        });
      });
    }
  );
});

// --- Projects CRUD Routes (Protected) ---

// Get all projects for logged-in user
app.get('/api/projects', authenticateToken, (req, res) => {
  db.all(
    `SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC`,
    [req.user.id],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: 'Database loading error.' });
      }
      
      const projects = rows.map(row => ({
        id: row.id,
        title: row.title,
        rootNode: row.root_node_id,
        nodes: JSON.parse(row.nodes_json),
        createdAt: row.created_at,
        updatedAt: row.updated_at
      }));
      
      res.json(projects);
    }
  );
});

// Save or Update project
app.post('/api/projects', authenticateToken, (req, res) => {
  const { id, title, rootNode, nodes } = req.body;

  if (!id || !title || !rootNode || !nodes) {
    return res.status(400).json({ error: 'Invalid project payload.' });
  }

  const nodesJson = JSON.stringify(nodes);
  const now = new Date().toISOString();

  // Security Check: Verify project ownership if it exists
  db.get(`SELECT user_id FROM projects WHERE id = ?`, [id], (err, existing) => {
    if (err) {
      return res.status(500).json({ error: 'Database validation error.' });
    }

    if (existing && existing.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized update of this mindmap.' });
    }

    // Insert or replace
    db.run(
      `INSERT INTO projects (id, user_id, title, root_node_id, nodes_json, updated_at) 
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET 
         title = excluded.title, 
         nodes_json = excluded.nodes_json, 
         updated_at = excluded.updated_at`,
      [id, req.user.id, title, rootNode, nodesJson, now],
      function (saveErr) {
        if (saveErr) {
          console.error(saveErr);
          return res.status(500).json({ error: 'Database save error.' });
        }
        res.json({ message: 'Brainstorm saved successfully!', id, updatedAt: now });
      }
    );
  });
});

// Delete project
app.delete('/api/projects/:id', authenticateToken, (req, res) => {
  const projectId = req.params.id;

  // Validate owner
  db.get(`SELECT user_id FROM projects WHERE id = ?`, [projectId], (err, row) => {
    if (err) {
      return res.status(500).json({ error: 'Database checking error.' });
    }
    if (!row) {
      return res.status(444).json({ error: 'Project not found.' });
    }
    if (row.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized deletion of this mindmap.' });
    }

    db.run(`DELETE FROM projects WHERE id = ?`, [projectId], (delErr) => {
      if (delErr) {
        return res.status(500).json({ error: 'Database deletion error.' });
      }
      res.json({ message: 'Brainstorm deleted.' });
    });
  });
});

// --- Gemini Proxy Routes (Protected) ---

// AI Proxy for Node Expansion
app.post('/api/ai/expand', authenticateToken, async (req, res) => {
  const { nodePath, existingSubtopics } = req.body;

  if (!GEMINI_API_KEY) {
    return res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
  }

  if (!nodePath || !Array.isArray(nodePath)) {
    return res.status(400).json({ error: 'Node path is required.' });
  }

  const currentNode = nodePath[nodePath.length - 1];
  const pathString = nodePath.join(' -> ');
  
  let prompt = `Analyze the topic "${currentNode}" in the context of the conceptual path: "${pathString}".\n`;
  prompt += `Generate exactly 3 to 5 highly relevant, educational, or creative subtopics to expand this concept.\n`;
  
  if (existingSubtopics && existingSubtopics.length > 0) {
    prompt += `Avoid generating the following subtopics, as they already exist: ${existingSubtopics.join(', ')}.\n`;
  }
  
  prompt += `Ensure the descriptions are descriptive but brief (under 15 words).`;

  const responseSchema = {
    type: "OBJECT",
    properties: {
      subtopics: {
        type: "ARRAY",
        description: "List of exactly 3 to 5 subtopics that further break down or expand the node topic.",
        items: {
          type: "OBJECT",
          properties: {
            title: {
              type: "STRING",
              description: "Short, punchy title for the subtopic. Usually 1 to 3 words."
            },
            description: {
              type: "STRING",
              description: "A summary explaining this subtopic in 10-15 words."
            }
          },
          required: ["title", "description"]
        }
      }
    },
    required: ["subtopics"]
  };

  const requestBody = {
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }]
      }
    ],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: responseSchema,
      temperature: 0.7
    }
  };

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorData = await response.json();
      return res.status(response.status).json({ error: errorData.error?.message || 'Gemini API call failed.' });
    }

    const responseData = await response.json();
    const rawText = responseData.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!rawText) {
      return res.status(500).json({ error: 'Empty response received from AI Studio.' });
    }

    res.json(JSON.parse(rawText));
  } catch (error) {
    console.error("Gemini API expansion proxy error:", error);
    res.status(500).json({ error: error.message });
  }
});

// AI Proxy for Writing Assistant
app.post('/api/ai/write', authenticateToken, async (req, res) => {
  const { nodePath, instruction } = req.body;

  if (!GEMINI_API_KEY) {
    return res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
  }

  if (!nodePath || !instruction) {
    return res.status(400).json({ error: 'Node path and instruction parameters are required.' });
  }

  const currentNode = nodePath[nodePath.length - 1];
  const pathString = nodePath.join(' > ');

  const systemInstruction = "You are a professional research and content writer. Your task is to write detailed, engaging, and structured articles or sections based on mind map nodes. You use Markdown syntax (headers, lists, bold text) for structure.";

  const userPrompt = `
Context Path: ${pathString}
Target Topic: ${currentNode}

Writing Task:
${instruction}

Please write a comprehensive response in clean Markdown. Keep it informative, logically structured, and flow naturally from the context path.
`;

  const requestBody = {
    contents: [
      {
        role: "user",
        parts: [{ text: userPrompt }]
      }
    ],
    systemInstruction: {
      parts: [{ text: systemInstruction }]
    },
    generationConfig: {
      temperature: 0.8
    }
  };

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorData = await response.json();
      return res.status(response.status).json({ error: errorData.error?.message || 'Gemini API call failed.' });
    }

    const responseData = await response.json();
    const text = responseData.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!text) {
      return res.status(500).json({ error: 'Empty text content from Gemini.' });
    }

    res.json({ text });
  } catch (error) {
    console.error("Gemini API writing proxy error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Wildcard fallback: Serve index.html
app.get(/.*/, (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Launch server
app.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`🚀 Production-ready MindMap AI server started!`);
  console.log(`👉 Open http://localhost:${PORT}/ in your browser`);
  console.log(`📁 Database: SQLite at ${dbPath}`);
  console.log(`🔑 Secure API key loaded: ${GEMINI_API_KEY ? 'Yes' : 'No'}`);
  console.log(`======================================================\n`);
});
