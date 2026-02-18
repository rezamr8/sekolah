#!/bin/bash
echo "Testing Backend API Flow (Port 3000)..."

# 1. List Users
echo -n "1. GET /users: "
curl -s "http://localhost:3000/users" | grep "data" > /dev/null && echo "✅ OK" || echo "❌ FAIL"

# 2. Stats
echo -n "2. GET /users/stats: "
curl -s "http://localhost:3000/users/stats" | grep "role" > /dev/null && echo "✅ OK" || echo "❌ FAIL"

# 3. Create User (Test)
echo -n "3. POST /users (Create Test User): "
curl -s -X POST "http://localhost:3000/users" \
     -H "Content-Type: application/json" \
     -d '{"name":"Test User","email":"test.unique.'$(date +%s)'@test.com","password":"password123","role":"STUDENT"}' \
     | grep "success" > /dev/null && echo "✅ OK" || echo "❌ FAIL"

echo "Done."
