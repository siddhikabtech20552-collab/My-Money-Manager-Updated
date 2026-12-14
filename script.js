// ============================================
// MY MONEY MANAGER
// MONTHLY CALENDAR + TRANSACTION MANAGEMENT
// ============================================


// 1. LOAD EXISTING DATA

let data;

try {
    data = JSON.parse(localStorage.getItem("moneyManagerData"));
} catch (error) {
    data = null;
}

if (!data || typeof data !== "object") {
    data = {};
}

data.income = Array.isArray(data.income) ? data.income : [];
data.expenses = Array.isArray(data.expenses) ? data.expenses : [];
data.owe = Array.isArray(data.owe) ? data.owe : [];
data.receive = Array.isArray(data.receive) ? data.receive : [];
data.budgets = data.budgets && typeof data.budgets === "object" ? data.budgets : {};


// Give older records IDs if they do not have one.

function generateId() {
    if (crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return Date.now().toString() + Math.random().toString(16).slice(2);
}

[
    ...data.income,
    ...data.expenses,
    ...data.owe,
    ...data.receive
].forEach(record => {
    if (!record.id) {
        record.id = generateId();
    }
});


// 2. SAVE DATA

function saveData() {
    localStorage.setItem("moneyManagerData", JSON.stringify(data));
}


// 3. DATE AND MONEY HELPERS

function getLocalDate() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getCurrentMonth() {
    return getLocalDate().slice(0, 7);
}

function getSelectedMonth() {
    return document.getElementById("monthFilter").value || getCurrentMonth();
}

function formatMoney(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
    }).format(amount);
}

// SAVE MONTHLY BUDGET

document.getElementById("saveBudgetButton").addEventListener("click", function () {
    const budgetInput = document.getElementById("monthlyBudgetInput");
    const budgetAmount = Number(budgetInput.value);

    if (!Number.isFinite(budgetAmount) || budgetAmount <= 0) {
        alert("Please enter a valid budget greater than zero.");
        return;
    }

    const month = getSelectedMonth();

    data.budgets[month] = budgetAmount;

    saveData();
    refreshApp();

    alert("Monthly budget saved successfully!");
});


// UPDATE BUDGET PLANNER

function updateBudgetPlanner() {
    const month = getSelectedMonth();

    const budget = Number(data.budgets[month]) || 0;

    const expenses = monthlyRecords(data.expenses);
    const spent = totalAmount(expenses);

    const remaining = budget - spent;

    const percentage = budget > 0
        ? (spent / budget) * 100
        : 0;

    const progress = document.getElementById("budgetProgress");

    document.getElementById("monthlyBudgetInput").value =
        budget > 0 ? budget : "";

    document.getElementById("budgetLimit").textContent =
        formatMoney(budget);

    document.getElementById("budgetUsed").textContent =
        formatMoney(spent);

    document.getElementById("budgetRemaining").textContent =
        formatMoney(Math.max(remaining, 0));

    document.getElementById("budgetPercentage").textContent =
        Math.round(percentage) + "%";

    // Update progress bar.
    progress.style.width = Math.min(percentage, 100) + "%";

    progress.classList.remove("warning", "exceeded");

    if (percentage >= 100 && budget > 0) {
        progress.classList.add("exceeded");
    } else if (percentage >= 80) {
        progress.classList.add("warning");
    }

    // Display a suitable message.
    const message = document.getElementById("budgetMessage");

    if (budget === 0) {
        message.textContent =
            "Set a monthly budget to start tracking your spending.";
    } else if (percentage > 100) {
        message.textContent =
            "You have exceeded your budget by " +
            formatMoney(spent - budget) + ".";
    } else if (percentage >= 80) {
        message.textContent =
            "You are getting close to your monthly budget!";
    } else {
        message.textContent =
            "You have " + formatMoney(remaining) +
            " left in your monthly budget.";
    }
}

function formatDate(date) {
    const parts = date.split("-");

    return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

function monthlyRecords(records) {
    const month = getSelectedMonth();

    return records.filter(record =>
        record.date && record.date.startsWith(month)
    );
}

function totalAmount(records) {
    return records.reduce(
        (total, record) => total + Number(record.amount || 0),
        0
    );
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


// 4. MONTH SELECTOR

const monthFilter = document.getElementById("monthFilter");

monthFilter.value = getCurrentMonth();

monthFilter.addEventListener("change", function() {
    refreshApp();
});


// 5. UPDATE DASHBOARD

function updateDashboard() {

    const income = totalAmount(monthlyRecords(data.income));

    const expenses = totalAmount(monthlyRecords(data.expenses));

    const pendingOwe = data.owe.filter(record => !record.paid);

    const pendingReceive = data.receive.filter(record => !record.received);

    const owed = totalAmount(pendingOwe);

    const receivable = totalAmount(pendingReceive);

    // Monthly net balance.
    // Pending debts and receivables are displayed separately.

    const balance = income - expenses;

    document.getElementById("income").textContent =
        formatMoney(income);

    document.getElementById("expenses").textContent =
        formatMoney(expenses);

    document.getElementById("owed").textContent =
        formatMoney(owed);

    document.getElementById("receivable").textContent =
        formatMoney(receivable);

    document.getElementById("balance").textContent =
        formatMoney(balance);


    // Daily budget is calculated only for the current month.

    let dailyBudget = 0;

    if (getSelectedMonth() === getCurrentMonth()) {

        const today = new Date();

        const lastDay = new Date(
            today.getFullYear(),
            today.getMonth() + 1,
            0
        ).getDate();

        const remainingDays = lastDay - today.getDate() + 1;

        dailyBudget = Math.max(0, balance) / remainingDays;
    }

    document.getElementById("dailyBudget").textContent =
        formatMoney(dailyBudget);

    updateAlert(balance, dailyBudget);

    // Calculate today's spending.
const today = getLocalDate();

const todayExpenses = data.expenses.filter(expense =>
    expense.date === today
);

const todayTotal = totalAmount(todayExpenses);

// Get the selected month's budget.
const selectedMonth = getSelectedMonth();
const monthlyBudget = Number(data.budgets[selectedMonth]) || 0;

// Calculate remaining monthly budget.
const monthlySpent = totalAmount(monthlyRecords(data.expenses));
const remainingBudget = monthlyBudget - monthlySpent;

// Calculate remaining days in the selected month.
const [year, month] = selectedMonth.split("-").map(Number);

const daysInMonth = new Date(year, month, 0).getDate();

const remainingDays = Math.max(
    1,
    daysInMonth - new Date().getDate() + 1
);

// Calculate recommended daily spending limit.
const dailyLimit = monthlyBudget > 0
    ? Math.max(0, remainingBudget) / remainingDays
    : 0;

// Update HTML.
document.getElementById("todaySpending").textContent =
    formatMoney(todayTotal);

document.getElementById("dailyBudget").textContent =
    formatMoney(dailyLimit);

// Update daily spending alert.
const todayMessage =
    document.getElementById("todaySpendingMessage");

const dailyMessage =
    document.getElementById("dailyBudgetMessage");

const dailyCard =
    document.getElementById("todaySpending");

todayMessage.className = "";
dailyCard.className = "";

if (monthlyBudget === 0) {
    todayMessage.textContent = "Set a monthly budget first.";
    dailyMessage.textContent = "No daily limit available.";
} else if (getCurrentMonth() !== selectedMonth) {
    todayMessage.textContent = "Viewing historical month.";
    dailyMessage.textContent = "Daily limit is based on the selected month.";
} else if (todayTotal > dailyLimit) {
    todayMessage.textContent = "Daily spending limit exceeded!";
    todayMessage.classList.add("daily-exceeded");
} else if (dailyLimit > 0 && todayTotal >= dailyLimit * 0.8) {
    todayMessage.textContent = "Warning: You are close to your daily limit.";
    todayMessage.classList.add("daily-warning");
} else {
    todayMessage.textContent = "Your spending is within the daily limit.";
    todayMessage.classList.add("daily-safe");
}

dailyMessage.textContent =
    "Recommended spending per day for the remaining month.";
}


// 6. SPENDING ALERT

function updateAlert(balance, dailyBudget) {

    const alertBox = document.getElementById("alertMessage");

    if (balance < 0) {

        alertBox.textContent =
            "Your expenses exceed your recorded income for this month.";

    } else if (balance === 0) {

        alertBox.textContent =
            "Your monthly income has been fully used.";

    } else if (getSelectedMonth() !== getCurrentMonth()) {

        alertBox.textContent =
            "You are viewing a previous or future month.";

    } else {

        alertBox.textContent =
            `You have ${formatMoney(balance)} remaining. Your suggested daily budget is ${formatMoney(dailyBudget)}.`;
    }
}


// 7. ADD INCOME

document.getElementById("incomeForm").addEventListener("submit", function(event) {

    event.preventDefault();

    const amount = Number(
        document.getElementById("incomeAmount").value
    );

    const note = document.getElementById("incomeNote").value.trim();

    if (!Number.isFinite(amount) || amount <= 0 || !note) {
        alert("Enter a valid income amount and description.");
        return;
    }

    data.income.push({
        id: generateId(),
        amount: amount,
        note: note,
        date: getLocalDate()
    });

    saveData();

    this.reset();

    refreshApp();

    alert("Income added successfully!");
});


// 8. ADD EXPENSE

document.getElementById("expenseForm").addEventListener("submit", function(event) {

    event.preventDefault();

    const name = document.getElementById("expenseName").value.trim();

    const amount = Number(
        document.getElementById("expenseAmount").value
    );

    const category = document.getElementById("expenseCategory").value;

    const date = document.getElementById("expenseDate").value;

    if (!name || !category || !date ||
        !Number.isFinite(amount) || amount <= 0) {

        alert("Enter valid expense details.");
        return;
    }

    data.expenses.push({
        id: generateId(),
        name: name,
        amount: amount,
        category: category,
        date: date
    });

    saveData();

    this.reset();

    document.getElementById("expenseDate").value = getLocalDate();

    refreshApp();

    alert("Expense added successfully!");
});


// 9. CALENDAR GENERATION

function renderCalendar() {

    const calendar = document.getElementById("calendar");

    const selectedMonth = getSelectedMonth();

    const [year, month] = selectedMonth.split("-").map(Number);

    const firstDay = new Date(year, month - 1, 1).getDay();

    const daysInMonth = new Date(year, month, 0).getDate();

    const headings = [
        "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"
    ];

    let html = '<div class="calendar-grid">';

    headings.forEach(day => {
        html += `<div class="calendar-heading">${day}</div>`;
    });

    // Empty cells before the first day.

    for (let i = 0; i < firstDay; i++) {
        html += '<div class="calendar-day empty"></div>';
    }

    // Generate each day.

    for (let day = 1; day <= daysInMonth; day++) {

        const date =
            `${selectedMonth}-${String(day).padStart(2, "0")}`;

        const dailyIncome = totalAmount(
            data.income.filter(record => record.date === date)
        );

        const dailyExpense = totalAmount(
            data.expenses.filter(record => record.date === date)
        );

        const isToday = date === getLocalDate();

        html += `
            <div class="calendar-day ${isToday ? "today" : ""}">

                <strong>${day}</strong>

                ${dailyIncome > 0 ? `
                    <div class="calendar-income">
                        +${formatMoney(dailyIncome)}
                    </div>
                ` : ""}

                ${dailyExpense > 0 ? `
                    <div class="calendar-expense">
                        -${formatMoney(dailyExpense)}
                    </div>
                ` : ""}

            </div>
        `;
    }

    html += "</div>";

    calendar.innerHTML = html;
}


// 10. TRANSACTION MANAGEMENT

function renderTransactions() {

    const transactionList =
        document.getElementById("transactionList");

    const income = monthlyRecords(data.income).map(record => ({
        ...record,
        type: "income",
        description: record.note || "Income"
    }));

    const expenses = monthlyRecords(data.expenses).map(record => ({
        ...record,
        type: "expense",
        description: record.name || "Expense"
    }));

    const transactions = [...income, ...expenses];

    transactions.sort((a, b) =>
        b.date.localeCompare(a.date)
    );

    if (transactions.length === 0) {

        transactionList.innerHTML =
            "<p>No transactions found for this month.</p>";

        return;
    }

    transactionList.innerHTML = "";

    transactions.forEach(transaction => {

        const isIncome = transaction.type === "income";

        const isSettlement =
            Boolean(transaction.linkedOweId) ||
            Boolean(transaction.linkedReceiveId);

        const item = document.createElement("div");

        item.className = "transaction-item";

        item.innerHTML = `

            <div class="transaction-details">

                <strong>${escapeHTML(transaction.description)}</strong>

                <span>${escapeHTML(formatDate(transaction.date))}</span>

                <span>${isIncome ? "Income" : escapeHTML(transaction.category || "Expense")}</span>

                <span class="${isIncome ? "income-text" : "expense-text"}">
                    ${isIncome ? "+" : "-"}${formatMoney(Number(transaction.amount))}
                </span>

            </div>

            <div class="transaction-actions">

                ${isSettlement ? `
                    <span>Repayment/collection record</span>
                ` : `
                    <button class="edit-button"
                        data-action="edit"
                        data-type="${transaction.type}"
                        data-id="${escapeHTML(transaction.id)}">
                        Edit
                    </button>

                    <button class="delete-button"
                        data-action="delete"
                        data-type="${transaction.type}"
                        data-id="${escapeHTML(transaction.id)}">
                        Delete
                    </button>
                `}

            </div>
        `;

        transactionList.appendChild(item);
    });
}


// 11. EDIT TRANSACTIONS

document.getElementById("transactionList").addEventListener("click", function(event) {

    const button = event.target.closest('[data-action="edit"]');

    if (!button) return;

    const type = button.dataset.type;

    const id = button.dataset.id;

    const records = type === "income" ? data.income : data.expenses;

    const record = records.find(item => item.id === id);

    if (!record) return;

    const currentDescription =
        type === "income" ? record.note : record.name;

    const newDescription = prompt(
        "Enter description:",
        currentDescription
    );

    if (newDescription === null) return;

    if (!newDescription.trim()) {
        alert("Description cannot be empty.");
        return;
    }

    const newAmount = prompt(
        "Enter amount:",
        record.amount
    );

    if (newAmount === null) return;

    const amount = Number(newAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Enter a valid positive amount.");
        return;
    }

    const newDate = prompt(
        "Enter date (YYYY-MM-DD):",
        record.date
    );

    if (newDate === null) return;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate)) {
        alert("Use the date format YYYY-MM-DD.");
        return;
    }

    const parsedDate = new Date(newDate + "T00:00:00");

    if (Number.isNaN(parsedDate.getTime()) ||
        getDateString(parsedDate) !== newDate) {

        alert("Enter a valid calendar date.");
        return;
    }

    record.amount = amount;
    record.date = newDate;

    if (type === "income") {
        record.note = newDescription.trim();
    } else {
        record.name = newDescription.trim();

        const newCategory = prompt(
            "Enter category:",
            record.category
        );

        if (newCategory === null) return;

        if (!newCategory.trim()) {
            alert("Category cannot be empty.");
            return;
        }

        record.category = newCategory.trim();
    }

    saveData();

    refreshApp();

    alert("Transaction updated successfully!");
});


function getDateString(date) {

    const year = date.getFullYear();

    const month = String(date.getMonth() + 1).padStart(2, "0");

    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


// 12. DELETE TRANSACTIONS

document.getElementById("transactionList").addEventListener("click", function(event) {

    const button = event.target.closest('[data-action="delete"]');

    if (!button) return;

    const type = button.dataset.type;

    const id = button.dataset.id;

    if (!confirm("Are you sure you want to delete this transaction?")) {
        return;
    }

    if (type === "income") {

        data.income = data.income.filter(record => record.id !== id);

    } else {

        data.expenses = data.expenses.filter(record => record.id !== id);

        }

    saveData();

    refreshApp();
});


// 13. MONEY I OWE

document.getElementById("oweForm").addEventListener("submit", function(event) {

    event.preventDefault();

    const person = document.getElementById("owePerson").value.trim();

    const amount = Number(
        document.getElementById("oweAmount").value
    );

    const note = document.getElementById("oweNote").value.trim();

    if (!person || !Number.isFinite(amount) || amount <= 0) {
        alert("Enter valid details.");
        return;
    }

    data.owe.push({
        id: generateId(),
        person: person,
        amount: amount,
        note: note,
        date: getLocalDate(),
        paid: false
    });

    saveData();

    this.reset();

    renderOwe();

    updateDashboard();

    alert("Repayment record added!");
});


// 14. DISPLAY MONEY I OWE

function renderOwe() {

    const list = document.getElementById("oweList");

    if (data.owe.length === 0) {

        list.innerHTML = "<p>No repayment records.</p>";

        return;
    }

    list.innerHTML = "";

    data.owe.forEach(record => {

        const item = document.createElement("div");

        item.className = "record";

        item.innerHTML = `

            <span>
                <strong>${escapeHTML(record.person)}</strong><br>

                ${escapeHTML(record.note || "No description")}<br>

                ${formatMoney(Number(record.amount))}<br>

                Status: ${record.paid ? "Paid" : "Pending"}
            </span>

            ${record.paid ? "" : `
                <button data-action="pay"
                    data-id="${escapeHTML(record.id)}">
                    Mark Paid
                </button>
            `}

        `;

        list.appendChild(item);
    });
}


// 15. MARK DEBT AS PAID

document.getElementById("oweList").addEventListener("click", function(event) {

    const button = event.target.closest('[data-action="pay"]');

    if (!button) return;

    const record = data.owe.find(item => item.id === button.dataset.id);

    if (!record || record.paid) return;

    if (!confirm("Have you actually repaid this money?")) return;

    data.expenses.push({
        id: generateId(),
        name: "Repayment to " + record.person,
        amount: Number(record.amount),
        category: "Other",
        date: getLocalDate(),
        linkedOweId: record.id
    });

    record.paid = true;

    saveData();

    renderOwe();

    refreshApp();
});


// 16. MONEY OTHERS OWE ME

document.getElementById("receiveForm").addEventListener("submit", function(event) {

    event.preventDefault();

    const person = document.getElementById("receivePerson").value.trim();

    const amount = Number(
        document.getElementById("receiveAmount").value
    );

    const note = document.getElementById("receiveNote").value.trim();

    if (!person || !Number.isFinite(amount) || amount <= 0) {
        alert("Enter valid details.");
        return;
    }

    data.receive.push({
        id: generateId(),
        person: person,
        amount: amount,
        note: note,
        date: getLocalDate(),
        received: false
    });

    saveData();

    this.reset();

    renderReceive();

    updateDashboard();

    alert("Receivable record added!");
});


// 17. DISPLAY MONEY TO RECEIVE

function renderReceive() {

    const list = document.getElementById("receiveList");

    if (data.receive.length === 0) {

        list.innerHTML = "<p>No receivable records.</p>";

        return;
    }

    list.innerHTML = "";

    data.receive.forEach(record => {

        const item = document.createElement("div");

        item.className = "record";

        item.innerHTML = `

            <span>
                <strong>${escapeHTML(record.person)}</strong><br>

                ${escapeHTML(record.note || "No description")}<br>

                ${formatMoney(Number(record.amount))}<br>

                Status: ${record.received ? "Received" : "Pending"}
            </span>

            ${record.received ? "" : `
                <button data-action="receive"
                    data-id="${escapeHTML(record.id)}">
                    Mark Received
                </button>
            `}

        `;

        list.appendChild(item);
    });
}


// 18. MARK MONEY AS RECEIVED

document.getElementById("receiveList").addEventListener("click", function(event) {

    const button = event.target.closest('[data-action="receive"]');

    if (!button) return;

    const record = data.receive.find(item => item.id === button.dataset.id);

    if (!record || record.received) return;

    if (!confirm("Have you actually received this money?")) return;

    data.income.push({
        id: generateId(),
        amount: Number(record.amount),
        note: "Received from " + record.person,
        date: getLocalDate(),
        linkedReceiveId: record.id
    });

    record.received = true;

    const confirmed = confirm(
    "Are you sure you have repaid this amount?"
);

if (!confirmed) {
    return;
}

    saveData();

    renderReceive();

    refreshApp();
});


// 19. EXPENSE ANALYTICS

// Keep references to our charts so they can be updated.

let expensePieChart = null;
let incomeExpenseChart = null;


// UPDATE ANALYTICS

function updateAnalytics() {

    // Get transactions for the selected month.

    const expenses = monthlyRecords(data.expenses);

    const income = totalAmount(monthlyRecords(data.income));

    const totalExpenses = totalAmount(expenses);


    // Calculate expenses category-wise.

    const categories = {};

    expenses.forEach(expense => {

        const category = expense.category || "Other";

        categories[category] =
            (categories[category] || 0) + Number(expense.amount);

    });


    const categoryLabels = Object.keys(categories);

    const categoryValues = Object.values(categories);


    // Find chart elements.

    const pieCanvas = document.getElementById("expensePieChart");

    const barCanvas = document.getElementById("incomeExpenseChart");


    // Check whether Chart.js is loaded.

    if (typeof Chart === "undefined") {
        console.warn("Chart.js could not be loaded. Check your internet connection.");
        return;
    }


    // Destroy previous charts before creating new ones.

    if (expensePieChart) {
        expensePieChart.destroy();
    }

    if (incomeExpenseChart) {
        incomeExpenseChart.destroy();
    }


    // PIE / DOUGHNUT CHART

    expensePieChart = new Chart(pieCanvas, {

        type: "doughnut",

        data: {

            labels: categoryLabels,

            datasets: [{

                label: "Expenses",

                data: categoryValues,

                borderWidth: 2

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {
                    position: "bottom"
                },

                tooltip: {

                    callbacks: {

                        label: function(context) {

                            return context.label + ": " +
                                formatMoney(context.raw);

                        }

                    }

                }

            }

        }

    });


    // INCOME VS EXPENSES BAR CHART

    incomeExpenseChart = new Chart(barCanvas, {

        type: "bar",

        data: {

            labels: ["Selected Month"],

            datasets: [

                {

                    label: "Income",

                    data: [income],

                    borderWidth: 1

                },

                {

                    label: "Expenses",

                    data: [totalExpenses],

                    borderWidth: 1

                }

            ]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {
                    position: "bottom"
                }

            },

            scales: {

                y: {

                    beginAtZero: true,

                    ticks: {

                        callback: function(value) {

                            return "₹" + value;

                        }

                    }

                }

            }

        }

    });

}


// 20. MONTHLY REPORT

function updateReport() {

    const report = document.getElementById("report");
    if (!report) return;

    const income = totalAmount(monthlyRecords(data.income));

    const expenses = totalAmount(monthlyRecords(data.expenses));

    const balance = income - expenses;

    report.innerHTML = `

        <p><strong>Selected Month:</strong>
        ${escapeHTML(getSelectedMonth())}</p>

        <p><strong>Total Income:</strong>
        ${formatMoney(income)}</p>

        <p><strong>Total Expenses:</strong>
        ${formatMoney(expenses)}</p>

        <p><strong>Monthly Net Balance:</strong>
        ${formatMoney(balance)}</p>

        <p><strong>Pending Repayments:</strong>
        ${formatMoney(totalAmount(data.owe.filter(record => !record.paid)))}</p>

        <p><strong>Pending Receivables:</strong>
        ${formatMoney(totalAmount(data.receive.filter(record => !record.received)))}</p>

    `;
}


// 21. REFRESH ALL MONTHLY INFORMATION

function refreshApp() {

    updateDashboard();

    renderCalendar();

    renderTransactions();

    updateAnalytics();

    updateReport();

    updateBudgetPlanner();
}

// EXPORT TRANSACTIONS TO CSV

document.getElementById("exportCSVButton").addEventListener("click", function () {

    // Get transactions for the selected month.
    const selectedIncome = monthlyRecords(data.income);
    const selectedExpenses = monthlyRecords(data.expenses);

    // Combine income and expenses.
    const transactions = [
        ...selectedIncome.map(item => ({
            date: item.date,
            type: "Income",
            description: item.note || "Income",
            category: "Income",
            amount: Number(item.amount)
        })),

        ...selectedExpenses.map(item => ({
            date: item.date,
            type: "Expense",
            description: item.name || "Expense",
            category: item.category || "Other",
            amount: Number(item.amount)
        }))
    ];

    if (transactions.length === 0) {
        alert("There are no transactions to export for this month.");
        return;
    }

    // Sort transactions by date.
    transactions.sort((a, b) =>
        a.date.localeCompare(b.date)
    );

    // Protect spreadsheet cells from formula execution.
    function safeCSVValue(value) {
        let text = String(value ?? "");

        if (/^[=+\-@\t\r]/.test(text)) {
            text = "'" + text;
        }

        return '"' + text.replace(/"/g, '""') + '"';
    }

    // Create CSV headings.
    const headings = [
        "Date",
        "Type",
        "Description",
        "Category",
        "Amount"
    ];

    // Convert transactions into CSV rows.
    const rows = transactions.map(item => [
        item.date,
        item.type,
        item.description,
        item.category,
        item.amount
    ]);

    const csvContent = [
        headings.map(safeCSVValue).join(","),
        ...rows.map(row => row.map(safeCSVValue).join(","))
    ].join("\r\n");

    // Create downloadable CSV file.
    const blob = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "My-Money-Manager-" +
        getSelectedMonth() + ".csv";

    document.body.appendChild(link);
    link.click();

    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    alert("Your transactions have been exported successfully!");
});

// DARK MODE FUNCTIONALITY

const themeToggle = document.getElementById("themeToggle");

// Apply saved theme when website loads.
function applyTheme() {
    const savedTheme = localStorage.getItem("moneyManagerTheme");

    if (savedTheme === "dark") {
        document.body.classList.add("dark-mode");
        themeToggle.textContent = "☀️ Light Mode";
    } else {
        document.body.classList.remove("dark-mode");
        themeToggle.textContent = "🌙 Dark Mode";
    }
}

// Switch between light and dark themes.
themeToggle.addEventListener("click", function () {
    document.body.classList.toggle("dark-mode");

    const isDarkMode =
        document.body.classList.contains("dark-mode");

    if (isDarkMode) {
        localStorage.setItem("moneyManagerTheme", "dark");
        themeToggle.textContent = "☀️ Light Mode";
    } else {
        localStorage.setItem("moneyManagerTheme", "light");
        themeToggle.textContent = "🌙 Dark Mode";
    }
});

// Load saved theme.
applyTheme();

// MOBILE SIDEBAR NAVIGATION

const menuToggle = document.getElementById("menuToggle");
const sidebarOverlay = document.getElementById("sidebarOverlay");

function closeSidebar() {
    document.body.classList.remove("sidebar-open");

    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");
    menuToggle.textContent = "☰";
}

menuToggle.addEventListener("click", function () {
    const isOpen = document.body.classList.toggle("sidebar-open");

    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute(
        "aria-label",
        isOpen ? "Close navigation menu" : "Open navigation menu"
    );

    menuToggle.textContent = isOpen ? "✕" : "☰";
});

// Close menu when overlay is clicked.
sidebarOverlay.addEventListener("click", closeSidebar);

// Close menu after selecting a navigation link.
document.querySelectorAll(".sidebar a").forEach(link => {
    link.addEventListener("click", closeSidebar);
});

// Close menu when Escape is pressed.
document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
        closeSidebar();
    }
});

// ===================================
// TRANSACTION SEARCH AND FILTER
// ===================================

const transactionSearch =
    document.getElementById("transactionSearch");

const transactionTypeFilter =
    document.getElementById("transactionTypeFilter");

const clearTransactionFilters =
    document.getElementById("clearTransactionFilters");

function filterTransactions() {

    const searchText =
        transactionSearch.value.toLowerCase().trim();

    const selectedType =
        transactionTypeFilter.value;

    const transactions =
        document.querySelectorAll(".transaction-item");

    transactions.forEach(transaction => {

        const transactionText =
            transaction.textContent.toLowerCase();

        const isIncome =
            transactionText.includes("income");

        const isExpense =
            transactionText.includes("expense");

        const matchesSearch =
            transactionText.includes(searchText);

        let matchesType = true;

        if (selectedType === "income") {
            matchesType = isIncome;
        } else if (selectedType === "expense") {
            matchesType = isExpense;
        }

        transaction.style.display =
            matchesSearch && matchesType ? "" : "none";

    });
}

// Search while typing.
transactionSearch.addEventListener("input", filterTransactions);

// Filter by transaction type.
transactionTypeFilter.addEventListener("change", filterTransactions);

// Clear filters.
clearTransactionFilters.addEventListener("click", function() {

    transactionSearch.value = "";
    transactionTypeFilter.value = "all";

    filterTransactions();

});

// 22. INITIALIZE APPLICATION

function initializeApp() {

    document.getElementById("expenseDate").value = getLocalDate();

    renderOwe();

    renderReceive();

    saveData();

    refreshApp();
}


// START WEBSITE

initializeApp();

// =====================================
// STEP 22.2 - DOWNLOAD BACKUP
// =====================================

const exportBackupButton = document.getElementById("exportBackupButton");

if (exportBackupButton) {

    exportBackupButton.addEventListener("click", function () {

        try {

            // Create backup information
            const backupData = {
                appName: "My Money Manager",
                backupVersion: 1,
                backupDate: new Date().toISOString(),

                data: data
            };

            // Convert data into JSON format
            const jsonData = JSON.stringify(backupData, null, 4);

            // Create downloadable file
            const blob = new Blob(
                [jsonData],
                { type: "application/json" }
            );

            // Generate download URL
            const downloadURL = URL.createObjectURL(blob);

            // Create temporary download link
            const link = document.createElement("a");

            link.href = downloadURL;

            const today = new Date().toISOString().split("T")[0];

            link.download = `My-Money-Manager-Backup-${today}.json`;

            // Start download
            document.body.appendChild(link);

            link.click();

            // Clean up
            document.body.removeChild(link);

            URL.revokeObjectURL(downloadURL);

            // Display success message
            const backupMessage = document.getElementById("backupMessage");

            if (backupMessage) {
                backupMessage.textContent = "Backup downloaded successfully!";
                backupMessage.style.color = "green";
            }

        } catch (error) {

            console.error("Backup error:", error);

            const backupMessage = document.getElementById("backupMessage");

            if (backupMessage) {
                backupMessage.textContent = "Unable to download backup.";
                backupMessage.style.color = "red";
            }

        }

    });

}
// =====================================
// STEP 22.3 - RESTORE BACKUP
// =====================================

const restoreBackupButton = document.getElementById("restoreBackupButton");
const restoreBackupFile = document.getElementById("restoreBackupFile");
const backupMessage = document.getElementById("backupMessage");

if (restoreBackupButton && restoreBackupFile) {

    restoreBackupButton.addEventListener("click", async function () {

        try {

            // Check whether a file was selected
            const file = restoreBackupFile.files[0];

            if (!file) {
                backupMessage.textContent = "Please select a backup file first.";
                backupMessage.style.color = "red";
                return;
            }

            // Check file extension
            if (!file.name.toLowerCase().endsWith(".json")) {
                backupMessage.textContent = "Please select a valid JSON file.";
                backupMessage.style.color = "red";
                return;
            }

            // Read selected file
            const fileContent = await file.text();

            // Convert JSON into JavaScript object
            const backup = JSON.parse(fileContent);

            // Validate backup information
            if (
                backup.appName !== "My Money Manager" ||
                backup.backupVersion !== 1 ||
                !backup.data ||
                typeof backup.data !== "object" ||
                Array.isArray(backup.data)
            ) {
                throw new Error("Invalid backup file.");
            }

            const restoredData = backup.data;

            // Validate required data collections
            const requiredArrays = [
                "income",
                "expenses",
                "owe",
                "receive"
            ];

            for (const key of requiredArrays) {

                if (
                    !Array.isArray(restoredData[key]) ||
                    !restoredData[key].every(item =>
                        item !== null &&
                        typeof item === "object" &&
                        !Array.isArray(item)
                    )
                ) {
                    throw new Error("Backup contains invalid " + key + " data.");
                }

            }

            // Validate monthly budgets
            if (
                !restoredData.budgets ||
                typeof restoredData.budgets !== "object" ||
                Array.isArray(restoredData.budgets)
            ) {
                throw new Error("Backup contains invalid budget data.");
            }

            // Ask before replacing existing records
            const confirmed = confirm(
                "Restoring this backup will replace your current income, expenses, owed money, received money, and budgets. Continue?"
            );

            if (!confirmed) {
                backupMessage.textContent = "Restore cancelled.";
                backupMessage.style.color = "orange";
                return;
            }

            // Create a safety backup of current data before restoring

const safetyBackup = {
    appName: "My Money Manager",
    backupVersion: 1,
    backupDate: new Date().toISOString(),
    data: JSON.parse(JSON.stringify(data))
};

// Convert current data into JSON
const safetyJSON = JSON.stringify(safetyBackup, null, 4);

// Create downloadable backup file
const safetyBlob = new Blob(
    [safetyJSON],
    { type: "application/json" }
);

const safetyURL = URL.createObjectURL(safetyBlob);

const safetyLink = document.createElement("a");

safetyLink.href = safetyURL;
safetyLink.download =
    `My-Money-Manager-Safety-Backup-${Date.now()}.json`;

document.body.appendChild(safetyLink);

safetyLink.click();

document.body.removeChild(safetyLink);

setTimeout(function () {
    URL.revokeObjectURL(safetyURL);
}, 1000);
            // Replace existing data
            data.income = restoredData.income;
            data.expenses = restoredData.expenses;
            data.owe = restoredData.owe;
            data.receive = restoredData.receive;
            data.budgets = restoredData.budgets;

            // Save restored data
            saveData();

            // Refresh dashboard
            refreshApp();

            // Display success message
            backupMessage.textContent = "Backup restored successfully!";
            backupMessage.style.color = "green";

            // Clear selected file
            restoreBackupFile.value = "";

        } catch (error) {

            console.error("Restore error:", error);

            backupMessage.textContent =
                "Unable to restore backup. Please select a valid backup file.";

            backupMessage.style.color = "red";

        }

    });

}