from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
import json
import os

# --- Data Persistence ---
USERS_FILE = "users.json"
DEFAULT_USERS = {
    "Ab.Salam": {"pin": 123, "balance": 12000, "email": "salam@example.com"},
    "Saeed": {"pin": 111, "balance": 50000, "email": "saeed@example.com"},
    "hamza": {"pin": 222, "balance": 7000, "email": "hamza@example.com"},
}

def load_users():
    if not os.path.exists(USERS_FILE):
        with open(USERS_FILE, 'w') as f:
            json.dump(DEFAULT_USERS, f, indent=4)
        return DEFAULT_USERS
    with open(USERS_FILE, 'r') as f:
        return json.load(f)

def save_users(users_data):
    with open(USERS_FILE, 'w') as f:
        json.dump(users_data, f, indent=4)

# Load users at startup
users = load_users()

# --- FastAPI App and Middleware ---
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Pydantic Models ---
class LoginDetails(BaseModel):
    email_or_name: str
    pin: int

class SignupDetails(BaseModel):
    name: str
    email: str
    pin: int

class DepositDetails(BaseModel):
    name: str
    amount: float

class TransferDetails(BaseModel):
    sender_name: str
    sender_pin: int
    recipient_name: str
    amount: float

# --- Endpoints ---
@app.post("/authenticate")
def authenticate(login_details: LoginDetails):
    # Find user by name or email first
    found_name = None
    for name, data in users.items():
        if name == login_details.email_or_name or data["email"] == login_details.email_or_name:
            found_name = name
            break
    
    # If a user was found, check their pin
    if found_name:
        user_data = users[found_name]
        if user_data["pin"] == login_details.pin:
            return {"name": found_name, "balance": user_data["balance"], "email": user_data["email"]}

    # If user not found or pin is incorrect
    raise HTTPException(status_code=401, detail="Invalid credentials")

@app.post("/signup")
def signup(signup_details: SignupDetails):
    if signup_details.name in users:
        raise HTTPException(status_code=400, detail="Username already exists")
    for name, data in users.items():
        if data["email"] == signup_details.email:
            raise HTTPException(status_code=400, detail="Email already registered")

    users[signup_details.name] = {"pin": signup_details.pin, "balance": 0, "email": signup_details.email}
    save_users(users)
    return {"message": "User created successfully", "name": signup_details.name}

@app.post("/deposit")
def deposit(deposit_details: DepositDetails):
    if deposit_details.name not in users:
        raise HTTPException(status_code=404, detail="User not found")
    if deposit_details.amount <= 0:
        raise HTTPException(status_code=400, detail="Invalid deposit amount")
        
    users[deposit_details.name]["balance"] += deposit_details.amount
    save_users(users)
    return {"name": deposit_details.name, "balance": users[deposit_details.name]["balance"]}

@app.post("/bank-transfer")
def bank_transfer(transfer_details: TransferDetails):
    sender = users.get(transfer_details.sender_name)
    if not sender or sender["pin"] != transfer_details.sender_pin:
        raise HTTPException(status_code=401, detail="Invalid sender credentials")
    if transfer_details.recipient_name not in users:
        raise HTTPException(status_code=404, detail="Recipient not found")
    if transfer_details.amount <= 0:
        raise HTTPException(status_code=400, detail="Invalid transfer amount")
    if sender["balance"] < transfer_details.amount:
        raise HTTPException(status_code=400, detail="Insufficient balance")

    users[transfer_details.sender_name]["balance"] -= transfer_details.amount
    users[transfer_details.recipient_name]["balance"] += transfer_details.amount
    save_users(users)
    
    return {
        "message": "Transfer successful",
        "sender": {"name": transfer_details.sender_name, "balance": users[transfer_details.sender_name]["balance"]},
        "recipient": {"name": transfer_details.recipient_name, "balance": users[transfer_details.recipient_name]["balance"]},
    }

@app.get("/admin/users")
def get_all_users():
    all_users_safe = {name: {"balance": data["balance"], "email": data["email"]} for name, data in users.items()}
    return all_users_safe