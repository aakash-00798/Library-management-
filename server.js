const path = require("path");
const http = require("http");
const url = require("url");
const fs = require("fs");
const { MongoClient } = require("mongodb");

const mongoUrl = "mongodb://127.0.0.1:27017";
const dbName = "librarydb";
let booksCollection;

// ---------------- Connect to MongoDB and start server ----------------
MongoClient.connect(mongoUrl, { useUnifiedTopology: true })
  .then(client => {
    console.log("✅ Connected to MongoDB");
    const db = client.db(dbName);
    booksCollection = db.collection("books");

    // Start server only after DB connection
    startServer();
  })
  .catch(err => {
    console.error("❌ MongoDB connection error:", err);
    process.exit(1);
  });

function startServer() {
  const server = http.createServer((req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const routePath = parsedUrl.pathname;
    const method = req.method;

    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    // Serve frontend
    if (routePath === "/" && method === "GET") {
      res.writeHead(200, { "Content-Type": "text/html" });
      const html = fs.readFileSync(path.join(__dirname, "public", "index.html"));
      res.end(html);
      return;
    }
    if (routePath.endsWith(".css")) {
      res.writeHead(200, { "Content-Type": "text/css" });
      const css = fs.readFileSync(path.join(__dirname, "public", routePath));
      res.end(css);
      return;
    }
    if (routePath.endsWith(".js")) {
      res.writeHead(200, { "Content-Type": "application/javascript" });
      const js = fs.readFileSync(path.join(__dirname, "public", routePath));
      res.end(js);
      return;
    }

    // ---------------- MongoDB API Routes ----------------

    // Get all books
    if (routePath === "/books" && method === "GET") {
      booksCollection.find().toArray()
        .then(books => {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify(books));
        })
        .catch(err => {
          res.writeHead(500, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: err.message }));
        });
      return;
    }

    // Add new book
    if (routePath === "/add-book" && method === "POST") {
      let body = "";
      req.on("data", chunk => body += chunk);
      req.on("end", () => {
        try {
          const newBook = JSON.parse(body);
          booksCollection.insertOne(newBook)
            .then(() => {
              res.writeHead(201, { "Content-Type": "application/json" });
              res.end(JSON.stringify({ message: "Book added successfully", book: newBook }));
            })
            .catch(err => {
              res.writeHead(500, { "Content-Type": "application/json" });
              res.end(JSON.stringify({ error: "Failed to add book: " + err.message }));
            });
        } catch (err) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Invalid JSON format" }));
        }
      });
      return;
    }

    // Search by title
    if (routePath === "/search" && method === "GET") {
      const title = parsedUrl.query.title;
      if (!title) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Title query parameter is required" }));
        return;
      }
      booksCollection.findOne({ title: { $regex: `^${title}$`, $options: "i" } })
        .then(book => {
          if (!book) {
            res.writeHead(404, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "Book not found" }));
          } else {
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify(book));
          }
        })
        .catch(err => {
          res.writeHead(500, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: err.message }));
        });
      return;
    }

    // Default: 404
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Route not found" }));
  });

  const PORT = 3000;
  server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
}
