#!/bin/bash
# scripts/dev.sh

echo "🚀 Starting Shopify Insights Backend in Development Mode..."

# Check if docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker and try again."
    exit 1
fi

# Start services
docker-compose up --build