// Configuration
const API_BASE_URL = "http://localhost:3000";
const RETRY_ATTEMPTS = 3;
const RETRY_DELAY = 1000;

// Category emoji mapping
const categoryEmojis = {
  Food: "🍔",
  Transportation: "🚗",
  Entertainment: "🎬",
  Healthcare: "🏥",
  Shopping: "🛍️",
  Bills: "📄",
  Education: "📚",
  Other: "📌",
};

// DOM Elements
const expenseForm = document.getElementById("expense-form");
const expensesList = document.getElementById("expenses-list");
const filterCategory = document.getElementById("filter-category");
const sortOrder = document.getElementById("sort-order");
const formMessage = document.getElementById("form-message");
const submitBtn = document.getElementById("submit-btn");
const loadingExpenses = document.getElementById("loading-expenses");
const noExpenses = document.getElementById("no-expenses");
const sidebarTotal = document.getElementById("sidebar-total");
const sidebarCount = document.getElementById("sidebar-count");

// Initialize app
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("date").valueAsDate = new Date();
  loadExpenses();
  expenseForm.addEventListener("submit", handleSubmitExpense);
  document.getElementById("sort-order").addEventListener("change", loadExpenses);

  // Nav switching
  document.querySelectorAll(".nav-item").forEach(item => {
    item.addEventListener("click", () => {
      document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
      item.classList.add("active");
      const view = item.dataset.view;
      document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
      document.getElementById("view-" + view).classList.add("active");
    });
  });

  // Category pills
  document.querySelectorAll("#category-pills .pill").forEach(pill => {
    pill.addEventListener("click", () => {
      document.querySelectorAll("#category-pills .pill").forEach(p => p.classList.remove("active"));
      pill.classList.add("active");
      document.getElementById("filter-category").value = pill.dataset.cat;
      loadExpenses();
    });
  });
});

function generateIdempotencyKey() {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function showMessage(message, type = "success") {
  formMessage.textContent = message;
  formMessage.className = `form-message ${type}`;
  formMessage.style.display = "block";
  setTimeout(() => { formMessage.style.display = "none"; }, 5000);
}

async function fetchWithRetry(url, options = {}, attempt = 1) {
  try {
    const response = await fetch(url, options);
    if (response.ok) return response;
    if (response.status >= 400 && response.status < 500) return response;
    if (attempt < RETRY_ATTEMPTS) {
      await new Promise(r => setTimeout(r, RETRY_DELAY * attempt));
      return fetchWithRetry(url, options, attempt + 1);
    }
    return response;
  } catch (error) {
    if (attempt < RETRY_ATTEMPTS) {
      await new Promise(r => setTimeout(r, RETRY_DELAY * attempt));
      return fetchWithRetry(url, options, attempt + 1);
    }
    throw error;
  }
}

async function handleSubmitExpense(e) {
  e.preventDefault();

  const formData = new FormData(expenseForm);
  const expense = {
    amount: parseFloat(formData.get("amount")),
    category: formData.get("category"),
    description: formData.get("description"),
    date: formData.get("date"),
  };

  submitBtn.disabled = true;
  submitBtn.querySelector(".btn-text").textContent = "Adding...";
  submitBtn.querySelector(".btn-loader").style.display = "inline-block";

  const idempotencyKey = generateIdempotencyKey();

  try {
    const response = await fetchWithRetry(`${API_BASE_URL}/expenses`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(expense),
    });

    const data = await response.json();

    if (response.ok) {
      showMessage("Expense added successfully!", "success");
      expenseForm.reset();
      document.getElementById("date").valueAsDate = new Date();
      loadExpenses();
    } else {
      showMessage(data.error || "Failed to add expense", "error");
    }
  } catch (error) {
    showMessage("Network error. Please check your connection and try again.", "error");
  } finally {
    submitBtn.disabled = false;
    submitBtn.querySelector(".btn-text").textContent = "Add Expense";
    submitBtn.querySelector(".btn-loader").style.display = "none";
  }
}

async function loadExpenses() {
  loadingExpenses.style.display = "flex";
  // Clear all expense items but keep loading state
  Array.from(expensesList.children).forEach(child => {
    if (child !== loadingExpenses) child.remove();
  });
  noExpenses.style.display = "none";

  const params = new URLSearchParams();
  const category = filterCategory.value;
  const sort = sortOrder.value;
  if (category) params.append("category", category);
  if (sort) params.append("sort", sort);

  try {
    const response = await fetchWithRetry(`${API_BASE_URL}/expenses?${params.toString()}`);
    const data = await response.json();

    if (response.ok) {
      displayExpenses(data.expenses, data.total, data.count);
    } else {
      throw new Error(data.error || "Failed to load expenses");
    }
  } catch (error) {
    expensesList.innerHTML = '<div class="loading-state" style="color:#c66">Failed to load expenses. Is the backend running?</div>';
  } finally {
    loadingExpenses.style.display = "none";
  }
}

function displayExpenses(expenses, total, count) {
  // Update sidebar
  sidebarTotal.textContent = `₹${total.toFixed(2)}`;
  sidebarCount.textContent = `${count} ${count === 1 ? 'entry' : 'entries'}`;

  // Clear expense items
  Array.from(expensesList.children).forEach(child => {
    if (child !== loadingExpenses) child.remove();
  });

  if (expenses.length === 0) {
    noExpenses.style.display = "block";
    return;
  }

  expenses.forEach((expense, i) => {
    const el = createExpenseElement(expense, i);
    expensesList.appendChild(el);
  });
}

function createExpenseElement(expense, index) {
  const div = document.createElement("div");
  div.className = "expense-item";
  div.style.animationDelay = `${index * 0.04}s`;

  const emoji = categoryEmojis[expense.category] || "📌";

  const date = new Date(expense.date);
  const formattedDate = date.toLocaleDateString("en-IN", {
    year: "numeric", month: "short", day: "numeric",
  });

  div.innerHTML = `
    <div class="expense-emoji">${emoji}</div>
    <div class="expense-info">
      <div class="expense-desc">${escapeHtml(expense.description)}</div>
      <div class="expense-meta">
        <span class="expense-cat-tag">${expense.category}</span>
        <span>${formattedDate}</span>
      </div>
    </div>
    <div class="expense-amount">₹${expense.amount.toFixed(2)}</div>
  `;

  return div;
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

window.addEventListener("online", () => {
  showMessage("Back online! Refreshing expenses...", "success");
  loadExpenses();
});

window.addEventListener("offline", () => {
  showMessage("You are offline. Changes will be attempted when connection is restored.", "error");
});
