import express from "express";
import cors from "cors";
import session from "express-session";
import bodyParser from "body-parser";
import db from "./db.js";

const app = express();
const port = process.env.PORT || 4000;

const corsOptions = {
  origin: true,
  credentials: true,
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));
app.use(bodyParser.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || "garage-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 4,
      sameSite: "lax",
      secure: false,
    },
  })
);

function requireAuth(req, res, next) {
  if (req.session?.userId) {
    return next();
  }
  return res.status(401).json({ message: "Unauthorized" });
}

app.post("/api/register", async (req, res) => {
  try {
    const { userName, password } = req.body;
    if (!userName || !password) {
      return res.status(400).json({ message: "Username and password are required." });
    }
    const [existing] = await db.query("SELECT * FROM Users WHERE UserName = ?", [userName]);
    if (existing.length > 0) {
      return res.status(409).json({ message: "Username already exists." });
    }
    await db.query("INSERT INTO Users (UserName, Password) VALUES (?, ?)", [userName, password]);
    res.json({ message: "User registered successfully." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Registration failed." });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { userName, password } = req.body;
    console.log('/api/login request from origin=', req.headers.origin, 'body=', req.body);
    if (!userName || !password) {
      return res.status(400).json({ message: "Username and password are required." });
    }
    const [rows] = await db.query("SELECT * FROM Users WHERE UserName = ? AND Password = ?", [userName, password]);
    console.log('DB query returned rows=', rows.length);
    if (rows.length === 0) {
      return res.status(401).json({ message: "Invalid credentials." });
    }
    req.session.userId = rows[0].UserId;
    req.session.userName = rows[0].UserName;
    console.log('Session set:', req.session.userId);
    res.json({ message: "Login successful.", userName: rows[0].UserName });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Login failed." });
  }
});

app.post("/api/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ message: "Logout failed." });
    }
    res.json({ message: "Logged out" });
  });
});

app.get("/api/session", (req, res) => {
  if (req.session?.userId) {
    return res.json({ authenticated: true, userName: req.session.userName });
  }
  res.json({ authenticated: false });
});

app.get("/api/purchased", requireAuth, async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM PurchasedSpareParts ORDER BY P_id DESC");
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to load purchased parts." });
  }
});

app.post("/api/purchased", requireAuth, async (req, res) => {
  try {
    const { P_Name, quantity, unit_price } = req.body;
    const total_price = Number(quantity) * Number(unit_price);
    await db.query(
      "INSERT INTO PurchasedSpareParts (P_Name, quantity, unit_price, total_price) VALUES (?, ?, ?, ?)",
      [P_Name, quantity, unit_price, total_price]
    );
    res.json({ message: "Purchased spare part recorded." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to save purchased part." });
  }
});

app.get("/api/stock-in", requireAuth, async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT si.in_id, si.P_id, p.P_Name, si.date, si.quantity FROM Stock_in si JOIN PurchasedSpareParts p ON si.P_id = p.P_id ORDER BY si.date DESC"
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to load stock-in records." });
  }
});

app.post("/api/stock-in", requireAuth, async (req, res) => {
  try {
    const { P_id, date, quantity } = req.body;
    await db.query("INSERT INTO Stock_in (P_id, date, quantity) VALUES (?, ?, ?)", [P_id, date, quantity]);
    res.json({ message: "Stock-in recorded." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to save stock-in record." });
  }
});

app.get("/api/stock-out", requireAuth, async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT so.Out_id, so.P_id, p.P_Name, so.date, so.quantity FROM Stock_out so JOIN PurchasedSpareParts p ON so.P_id = p.P_id ORDER BY so.date DESC"
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to load stock-out records." });
  }
});

app.post("/api/stock-out", requireAuth, async (req, res) => {
  try {
    const { P_id, date, quantity } = req.body;
    await db.query("INSERT INTO Stock_out (P_id, date, quantity) VALUES (?, ?, ?)", [P_id, date, quantity]);
    res.json({ message: "Stock-out recorded." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to save stock-out record." });
  }
});

app.get("/api/reports/daily", requireAuth, async (req, res) => {
  try {
    const [stockIn] = await db.query(
      "SELECT DATE(date) as date, SUM(quantity) as total_in FROM Stock_in GROUP BY DATE(date) ORDER BY DATE(date) DESC"
    );
    const [stockOut] = await db.query(
      "SELECT DATE(date) as date, SUM(quantity) as total_out FROM Stock_out GROUP BY DATE(date) ORDER BY DATE(date) DESC"
    );
    res.json({ stockIn, stockOut });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to generate daily reports." });
  }
});

app.get("/api/reports/monthly", requireAuth, async (req, res) => {
  try {
    const [stockIn] = await db.query(
      "SELECT DATE_FORMAT(date, '%Y-%m') as month, SUM(quantity) as total_in FROM Stock_in GROUP BY month ORDER BY month DESC"
    );
    const [stockOut] = await db.query(
      "SELECT DATE_FORMAT(date, '%Y-%m') as month, SUM(quantity) as total_out FROM Stock_out GROUP BY month ORDER BY month DESC"
    );
    res.json({ stockIn, stockOut });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to generate monthly reports." });
  }
});

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
