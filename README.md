# Salam Digital Bank

This is a simple, file-based banking API and frontend application built with Python (FastAPI) and vanilla JavaScript.

## Features

-   **Persistent Storage**: User data is saved to a `users.json` file, so information is not lost when the server restarts.
-   **User Authentication**: A complete signup and login system allowing users to register with a unique name, email, and PIN. Users can log in using either their name or email.
-   **Account Management**:
    -   Deposit funds into your account.
    -   Transfer money to other registered users.
-   **User Dashboard**: After a successful login, a dashboard displays the user's name, email, and current balance.
-   **Admin Dashboard**: A separate view that displays a list of all registered users and their account balances.
-   **Modern UI**: A responsive, dark-themed "glassmorphism" user interface for a clean and modern look.
-   **UX Enhancements**:
    -   Show/Hide PIN functionality on all PIN input fields.
    -   A dropdown menu for selecting a transfer recipient to prevent errors.
    -   Automatic redirection from signup to the login page.
    -   Clear feedback on the Admin Dashboard's "Refresh" button.

## API Endpoints

The following API endpoints are available:

-   `POST /signup`: Creates a new user account.
-   `POST /authenticate`: Authenticates a user with their name/email and PIN.
-   `POST /deposit`: Deposits an amount into the logged-in user's account.
-   `POST /bank-transfer`: Transfers an amount from the logged-in user to another user.
-   `GET /admin/users`: Retrieves a list of all users for the admin dashboard.

## How to Run

### 1. Start the Backend Server
Open your terminal in the project directory and run the following command. This command will start the server and correctly prevents it from restarting every time a new user signs up.

```sh
uvicorn main:app --reload --reload-exclude users.json
```
**Important**: You must keep this terminal window open while you are using the application.

### 2. Launch the Frontend
Navigate to the project folder on your computer and open the `index.html` file directly in your web browser (e.g., by double-clicking it).

---
*This application was built with the assistance of a generative AI tool.*
