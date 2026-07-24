#!/bin/bash
# SecureVault - Quick Start Script

echo ""
echo "🔐 SecureVault Startup"
echo "====================="

# Backend
echo ""
echo "▶ Starting Spring Boot backend on port 8080..."
cd backend && mvn spring-boot:run -q &
BACKEND_PID=$!

# Wait for backend
echo "  Waiting for backend to start..."
for i in {1..30}; do
  if curl -s http://localhost:8080/actuator/health > /dev/null 2>&1 || \
     curl -s http://localhost:8080/h2-console > /dev/null 2>&1; then
    echo "  ✅ Backend ready!"
    break
  fi
  sleep 2
done

# Frontend
echo ""
echo "▶ Starting React frontend on port 3000..."
cd ../frontend && npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ SecureVault is running!"
echo ""
echo "  Frontend:  http://localhost:3000"
echo "  Backend:   http://localhost:8080"
echo "  H2 Console: http://localhost:8080/h2-console"
echo ""
echo "Press Ctrl+C to stop both servers."

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Stopped.'; exit" INT TERM
wait
