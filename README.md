# Zainee Parivar — Community Event Management App

A modern React Native (iOS + Android) app for community event management with user registration, admin verification, event enrollment, and seat pass allocation.

## 🎨 Design Inspiration

- [Event Ticket Booking App — Dribbble](https://dribbble.com/search/shots/popular?q=event+ticket+booking+app)
- [Sign Up / Registration Flow — Dribbble](https://dribbble.com/search/shots/popular?q=sign+up+registration+form+mobile+app)
- [Event Management Premium UI — Dribbble](https://dribbble.com/search/shots/popular?q=event+management+app+premium+ui+kit)

## 📱 Features

### User Features
- **Registration** with ITS Number (8-digit), Full Name, Phone, Jamaat, Mohalla, Password
- **Login** with ITS Number + Password (24-hour session)
- **Browse Events** — view upcoming community events
- **Book Passes** — select seat & pass type (General / VIP / Family) for verified users
- **My Passes** — view all your booked passes with pass code
- **Profile** — view personal info, verification status, logout

### Admin Features
- **Dashboard** — stats (total users, pending, verified, active events)
- **User Management** — approve / reject pending user registrations
- **Create Events** — set title, date, time, venue, seat count
- **View Passes** — see all bookings per event

### Security
- JWT-based session management (24-hour expiry)
- Secure token storage (expo-secure-store)
- Password hashing (bcrypt)
- Role-based access control (admin / user)
- Verification-gated booking (pending users can't book)

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React Native + Expo SDK 54 |
| Navigation | React Navigation (Stack + Bottom Tabs) |
| State | React Context API |
| Secure Storage | expo-secure-store |
| Backend | Express.js |
| Database | MongoDB (Mongoose) |
| Auth | JWT (24h sessions) |
| Password | bcryptjs |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ installed
- MongoDB Atlas account (free tier) or local MongoDB
- Expo Go app on your phone

### 1. Clone & Install

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 2. Configure Server

```bash
# In server/ directory, edit .env file
cp .env.example .env
```

Edit `server/.env` with your MongoDB connection string:
```
PORT=5000
MONGO_URI=mongodb+srv://your_user:your_pass@cluster0.xxxxx.mongodb.net/zainee_parivar
JWT_SECRET=your_random_secret_key
JWT_EXPIRES_IN=24h
ADMIN_ITS=12345678
ADMIN_PASSWORD=admin@123
ADMIN_NAME=Your Admin Name
ADMIN_PHONE=9876543210
```

### 3. Configure Client

Edit `client/src/constants/data.ts` and update `API_BASE_URL` with your machine's local IP:
```typescript
export const API_BASE_URL = 'http://YOUR_LOCAL_IP:5000/api';
```

Find your IP with: `ipconfig` (Windows) or `ifconfig` (Mac/Linux)

### 4. Start the Server

```bash
cd server
npm run dev
```

### 5. Start the Client

```bash
cd client
npx expo start
```

Scan the QR code with **Expo Go** on your phone.

---

## 📋 Default Admin Credentials

| Field | Value |
|-------|-------|
| ITS Number | `12345678` |
| Password | `admin@123` |

These are configured in `server/.env`. Change them before deploying.

---

## 📂 Project Structure

```
Zainee Parivar App/
├── server/                     # Express.js Backend
│   ├── src/
│   │   ├── config/db.js        # MongoDB connection
│   │   ├── controllers/        # Business logic
│   │   ├── middleware/auth.js   # JWT + role guards
│   │   ├── models/             # User, Event, Pass schemas
│   │   ├── routes/             # API endpoints
│   │   ├── utils/              # Token generation
│   │   └── server.js           # Entry point
│   ├── .env                    # Environment variables
│   └── package.json
│
├── client/                     # React Native (Expo)
│   ├── src/
│   │   ├── components/         # Button, Input, Dropdown
│   │   ├── constants/          # Theme, dropdown data
│   │   ├── context/            # AuthContext
│   │   ├── navigation/         # AppNavigator
│   │   ├── screens/
│   │   │   ├── auth/           # Login, Register
│   │   │   ├── main/           # Home, EventDetail, MyPasses, Profile
│   │   │   └── admin/          # Dashboard, Users, CreateEvent
│   │   └── services/           # API client, auth service
│   ├── App.tsx                 # Root component
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## 🔄 User Flow

1. **New User** → Opens app → Sees Login screen → Taps "Register"
2. **Registers** with ITS (8-digit), name, phone, jamaat, mohalla, password
3. **Status = Pending** → Can browse events but can't book passes
4. **Admin** logs in → Goes to Dashboard → Manages Users → Approves the user
5. **Status = Verified** → User can now book passes for events
6. **Session** lasts 24 hours, then user must re-login

---

## 📄 License

Private — For Zainee Parivar community use only.
