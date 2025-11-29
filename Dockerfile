# Use official Node.js image
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install

# Copy rest of the source
COPY . .

# Build the project
RUN npm run build

# Expose the port (match your .env PORT)
EXPOSE 3001

# Start the app in production mode
CMD ["npm", "run", "start:prod"]
