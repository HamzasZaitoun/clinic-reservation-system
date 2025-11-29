#!/bin/sh
echo "Building with minimal configuration..."
NODE_ENV=production npx vite build --mode production --legacy
