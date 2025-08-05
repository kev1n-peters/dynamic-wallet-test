#!/bin/bash

echo "Opening bundle analysis reports..."

# Check if reports exist
if [ ! -d ".next/analyze" ]; then
  echo "No bundle analysis reports found. Run 'bun run analyze' first."
  exit 1
fi

# Open all reports in browser
if [ -f ".next/analyze/client.html" ]; then
  echo "Opening client bundle report..."
  open ".next/analyze/client.html"
fi

if [ -f ".next/analyze/nodejs.html" ]; then
  echo "Opening server bundle report..."
  open ".next/analyze/nodejs.html"
fi

if [ -f ".next/analyze/edge.html" ]; then
  echo "Opening edge bundle report..."
  open ".next/analyze/edge.html"
fi

echo "Bundle reports opened in your browser!"