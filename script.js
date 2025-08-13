// Load all books
document.getElementById("loadBooks").addEventListener("click", () => {
  fetch("/books")
    .then(res => res.json())
    .then(data => {
      const list = document.getElementById("bookList");
      list.innerHTML = "";

      if (!Array.isArray(data) || data.length === 0) {
        list.innerHTML = "<li>No books found in library</li>";
        return;
      }

      data.forEach(book => {
        const li = document.createElement("li");
        li.textContent = `${book.title} by ${book.author} (Copies: ${book.availableCopies})`;
        list.appendChild(li);
      });
    })
    .catch(err => {
      console.error("Error loading books:", err);
      alert("Failed to load books");
    });
});

// Add new book
document.getElementById("addBook").addEventListener("click", () => {
  const title = document.getElementById("title").value.trim();
  const author = document.getElementById("author").value.trim();
  const copies = parseInt(document.getElementById("copies").value);

  if (!title || !author || isNaN(copies)) {
    alert("Please enter title, author, and copies correctly");
    return;
  }

  fetch("/add-book", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: Date.now(),
      title,
      author,
      availableCopies: copies
    })
  })
    .then(res => res.json())
    .then(msg => {
      console.log("Add book response:", msg);
      alert(msg.message || msg.error || "Unknown response");
    })
    .catch(err => {
      console.error("Request failed:", err);
      alert("Failed to add book");
    });
});

// Search book by title
document.getElementById("searchBook").addEventListener("click", () => {
  const title = document.getElementById("searchTitle").value.trim();
  if (!title) {
    alert("Please enter a book title to search");
    return;
  }

  fetch(`/search?title=${encodeURIComponent(title)}`)
    .then(res => res.json())
    .then(result => {
      console.log("Search result:", result);
      const resultDiv = document.getElementById("searchResult");

      if (result.error) {
        resultDiv.textContent = result.error;
      } else {
        resultDiv.textContent = `${result.title} by ${result.author} (Copies: ${result.availableCopies})`;
      }
    })
    .catch(err => {
      console.error("Search failed:", err);
      alert("Failed to search book");
    });
});
