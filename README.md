# ⏳ Time Capsule

This is a little app I built that lets you "seal" messages and send them to the future. You just write what you want to say, pick a delivery date, and the system handles the rest. It won't let anyone see the message until the time actually comes.

I also added a sleek "Glassmorphism" interface because I wanted it to look like something out of a sci-fi movie.

## ✨ What it does
- **Saves your messages**: Everything is stored in a database, so even if the server restarts, your messages aren't lost.
- **Auto-delivery**: There's a background "worker" that constantly checks the time. As soon as a message is due, it marks it as delivered and logs it.
- **Secure**: You have to create an account and log in to use it. You'll only ever see your own messages.
- **Character Limit**: Keeps things short and sweet (500 chars max).

## 🚀 Getting it Started
If you want to run this locally, it's pretty simple:

1. **Install the stuff**: Run `npm install` to get the dependencies.
2. **Fire it up**: Run `npm start`.
3. **Go to the browser**: Open `http://localhost:3000`. You'll see the login screen there.

## 🧪 How to test if it's working
I wrote a script called `test.sh` that basically does a "dry run" for you. It creates a user, sends a message 15 seconds into the future, waits for it, and checks if it delivered correctly. 

Just run:
```bash
./test.sh
```

If you prefer using **cURL** to test the API directly, here is the flow:

1. **Login**:
   ```bash
   curl -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d '{"username": "testuser", "password": "password123"}'
   ```
2. **Post a message** (put your token where it says `<TOKEN>`):
   ```bash
   curl -X POST http://localhost:3000/messages -H "Authorization: Bearer <TOKEN>" -H "Content-Type: application/json" -d '{"recipient_email": "future@me.com", "message": "Hey from the past!", "deliver_at": "2026-01-01T00:00:00Z"}'
   ```

## 📂 What's inside?
- `index.js` - This is the heart of the app.
- `worker.js` - This is the tiny program that runs in the background to deliver your notes.
- `public/` - All the pretty frontend files are in here.
- `db.js` - Handles the SQLite database setup.
- `delivery.log` - This is where the app keeps a record of every successful delivery.

Hope you like it!
