#!/bin/bash
set -e

echo "Starting server in background..."
npm start &
SERVER_PID=$!

sleep 2

echo "Registering user..."
REGISTER_RES=$(curl -s -X POST http://localhost:3000/auth/register -H "Content-Type: application/json" -d '{"username": "testuser", "password": "password123"}')
echo $REGISTER_RES

echo "Logging in..."
LOGIN_RES=$(curl -s -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d '{"username": "testuser", "password": "password123"}')
echo $LOGIN_RES
TOKEN=$(echo $LOGIN_RES | grep -o '"token":"[^"]*' | grep -o '[^"]*$')
echo "Token: $TOKEN"

echo "Creating message with past deliver_at (Should fail)..."
PAST_RES=$(curl -s -X POST http://localhost:3000/messages -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"recipient_email": "test@example.com", "message": "Past msg", "deliver_at": "2020-01-01T00:00:00Z"}')
echo $PAST_RES

echo "Creating message with future deliver_at..."
FUTURE_TIME=$(date -d '+15 seconds' -u +"%Y-%m-%dT%H:%M:%SZ")
FUTURE_RES=$(curl -s -X POST http://localhost:3000/messages -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"recipient_email": "test@example.com", "message": "Future msg", "deliver_at": "'$FUTURE_TIME'"}')
echo $FUTURE_RES

echo "Getting messages..."
GET_RES=$(curl -s -X GET http://localhost:3000/messages -H "Authorization: Bearer $TOKEN")
echo $GET_RES

echo "Waiting for 25 seconds for delivery worker to process..."
sleep 25

echo "Getting messages again to check status..."
GET_RES2=$(curl -s -X GET http://localhost:3000/messages -H "Authorization: Bearer $TOKEN")
echo $GET_RES2

echo "Checking delivery.log..."
cat delivery.log || echo "No log file found"

echo "Stopping server..."
kill $SERVER_PID
wait $SERVER_PID 2>/dev/null || true
echo "Done."
