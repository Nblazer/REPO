FROM node:18-slim

# Create app directory
WORKDIR /usr/src/app

# Copy package files first to leverage Docker cache
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy remaining files
COPY . .

# Expose nothing (bot uses outbound)

# Run the bot
CMD ["node", "index.js"]
