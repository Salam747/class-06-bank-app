document.addEventListener('DOMContentLoaded', () => {
    // --- Element Selections ---
    const views = {
        login: document.getElementById('login-view'),
        signup: document.getElementById('signup-view'),
        dashboard: document.getElementById('dashboard-view'),
        admin: document.getElementById('admin-view')
    };
    const responseElements = document.querySelectorAll('.response-area');
    const API_URL = 'http://127.0.0.1:8000';

    // --- State ---
    let currentUser = null;

    // --- Utility Functions ---
    function showView(viewName) {
        Object.values(views).forEach(view => view.classList.add('hidden'));
        responseElements.forEach(response => response.classList.add('hidden'));
        if (views[viewName]) {
            views[viewName].classList.remove('hidden');
        }
    }

    function showResponse(element, message, isError = false) {
        element.textContent = message;
        element.classList.remove('hidden');
        element.classList.toggle('success', !isError);
        element.classList.toggle('error', isError);
    }
    
    // --- View Toggling ---
    document.getElementById('show-signup-link').addEventListener('click', (e) => { e.preventDefault(); showView('signup'); });
    document.getElementById('show-login-link-from-signup').addEventListener('click', (e) => { e.preventDefault(); showView('login'); });
    document.getElementById('show-admin-link').addEventListener('click', (e) => { e.preventDefault(); showView('admin'); fetchAdminData(); });
    document.getElementById('show-login-link-from-admin').addEventListener('click', (e) => { e.preventDefault(); showView('login'); });

    // --- PIN Toggle Logic ---
    document.querySelectorAll('.pin-toggle').forEach(button => {
        button.addEventListener('click', (e) => {
            const targetId = e.target.getAttribute('data-target');
            const pinInput = document.getElementById(targetId);
            if (pinInput.type === 'password') {
                pinInput.type = 'text';
                e.target.textContent = 'Hide';
            } else {
                pinInput.type = 'password';
                e.target.textContent = 'Show';
            }
        });
    });

    // --- Generic Fetch Logic ---
    async function handleFetch(button, url, options, responseElement, successCallback) {
        if(button) button.disabled = true;
        try {
            const response = await fetch(url, options);
            const data = await response.json();
            if (response.ok) {
                successCallback(data);
            } else {
                showResponse(responseElement, data.detail, true);
            }
        } catch (error) {
            showResponse(responseElement, 'Network Error: Cannot connect to server.', true);
        } finally {
            if(button) button.disabled = false;
        }
    }

    // --- Signup ---
    document.getElementById('signup-btn').addEventListener('click', async (e) => {
        const name = document.getElementById('signup-name').value.trim();
        const email = document.getElementById('signup-email').value.trim();
        const pin = document.getElementById('signup-pin').value.trim();
        if (!name || !email || !pin) {
            showResponse(document.getElementById('signup-response'), 'All fields are required.', true);
            return;
        }
        await handleFetch(e.target, `${API_URL}/signup`,
            { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, pin: parseInt(pin) }) },
            document.getElementById('signup-response'),
            (data) => {
                showResponse(document.getElementById('signup-response'), data.message || 'Signup successful! Redirecting to login...');
                setTimeout(() => {
                    showView('login');
                }, 2000);
            }
        );
    });

    // --- Login ---
    document.getElementById('login-btn').addEventListener('click', async (e) => {
        const identifier = document.getElementById('login-identifier').value.trim();
        const pin = document.getElementById('login-pin').value.trim();
        if (!identifier || !pin) {
            showResponse(document.getElementById('login-response'), 'All fields are required.', true);
            return;
        }
        await handleFetch(e.target, `${API_URL}/authenticate`,
            { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email_or_name: identifier, pin: parseInt(pin) }) },
            document.getElementById('login-response'),
            (data) => {
                currentUser = data;
                renderDashboard();
                showView('dashboard');
            }
        );
    });
    
    // --- Logout ---
    document.getElementById('logout-btn').addEventListener('click', () => {
        currentUser = null;
        showView('login');
    });

    // --- Render User Dashboard ---
    async function renderDashboard() {
        if (!currentUser) return;
        document.getElementById('welcome-message').textContent = `Welcome, ${currentUser.name}`;
        document.getElementById('email-display').textContent = currentUser.email;
        document.getElementById('balance-display').textContent = `$${currentUser.balance.toFixed(2)}`;
        await populateRecipientDropdown();
    }
    
    // --- Populate Recipient Dropdown ---
    async function populateRecipientDropdown() {
        const select = document.getElementById('transfer-recipient-select');
        select.innerHTML = '<option value="">Select a recipient...</option>';
        try {
            const response = await fetch(`${API_URL}/admin/users`);
            const users = await response.json();
            if(response.ok) {
                for (const name in users) {
                    if (name !== currentUser.name) {
                        const option = document.createElement('option');
                        option.value = name;
                        option.textContent = name;
                        select.appendChild(option);
                    }
                }
            }
        } catch(e) { console.error("Failed to populate recipients", e); }
    }

    // --- Deposit ---
    document.getElementById('deposit-btn').addEventListener('click', async (e) => {
        const amountInput = document.getElementById('deposit-amount');
        await handleFetch(e.target, `${API_URL}/deposit`,
            { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: currentUser.name, amount: parseFloat(amountInput.value) }) },
            document.getElementById('dashboard-response'),
            (data) => {
                currentUser.balance = data.balance;
                renderDashboard();
                showResponse(document.getElementById('dashboard-response'), `Deposit successful. New balance: $${data.balance.toFixed(2)}`);
                amountInput.value = '';
            }
        );
    });

    // --- Bank Transfer ---
    document.getElementById('transfer-btn').addEventListener('click', async (e) => {
        const recipientName = document.getElementById('transfer-recipient-select').value;
        const amount = document.getElementById('transfer-amount').value;
        const pin = document.getElementById('transfer-pin').value;
        if(!recipientName) {
            showResponse(document.getElementById('dashboard-response'), 'Please select a recipient.', true);
            return;
        }
        await handleFetch(e.target, `${API_URL}/bank-transfer`,
            { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sender_name: currentUser.name, sender_pin: parseInt(pin), recipient_name: recipientName, amount: parseFloat(amount) }) },
            document.getElementById('dashboard-response'),
            (data) => {
                currentUser.balance = data.sender.balance;
                renderDashboard();
                showResponse(document.getElementById('dashboard-response'), data.message);
                document.getElementById('transfer-amount').value = '';
                document.getElementById('transfer-pin').value = '';
            }
        );
    });

    // --- Admin Dashboard ---
    async function fetchAdminData(button) {
        const table = document.getElementById('admin-user-table');
        if(button) {
            button.disabled = true;
            button.textContent = 'Refreshing...';
            table.classList.add('table-loading');
        }

        // Artificial delay to make the refresh noticeable
        await new Promise(resolve => setTimeout(resolve, 500));

        try {
            const response = await fetch(`${API_URL}/admin/users`);
            const data = await response.json();
            const tableBody = table.querySelector('tbody');
            tableBody.innerHTML = '';
            if (response.ok) {
                for (const name in data) {
                    tableBody.innerHTML += `<tr><td>${name}</td><td>${data[name].email}</td><td>$${data[name].balance.toFixed(2)}</td></tr>`;
                }
            } else {
                tableBody.innerHTML = `<tr><td colspan="3" class="error">${data.detail}</td></tr>`;
            }
        } catch (err) {
            const tableBody = table.querySelector('tbody');
            tableBody.innerHTML = `<tr><td colspan="3" class="error">Failed to load data.</td></tr>`;
        } finally {
            if(button) {
                button.disabled = false;
                button.textContent = 'Refresh Data';
                table.classList.remove('table-loading');
            }
        }
    }
    document.getElementById('refresh-admin-data-btn').addEventListener('click', (e) => fetchAdminData(e.target));
    
    showView('login');
});
