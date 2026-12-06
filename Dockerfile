# Official Cypress image: Node 24, Cypress 16.5.0, Chrome, Firefox and Edge already installed.
# Its version matches package.json, so local and container runs use the same Cypress.
FROM cypress/included:16.5.0

# Folder inside the container where the project lives
WORKDIR /e2e

# Copy only the dependency files first: Docker caches this layer, so
# `npm ci` is skipped on rebuilds unless package*.json changed
COPY package.json package-lock.json ./

# The Cypress binary is already in the image, no need to download it again
ENV CYPRESS_INSTALL_BINARY=0
RUN npm ci

# Copy the rest of the project (tests, config, fixtures...)
COPY . .

# Command executed when the container starts: run every test headless in Chrome.
# Extra arguments are appended, e.g. docker compose run --rm cypress --spec "cypress/e2e/api/**"
ENTRYPOINT ["cypress", "run", "--browser", "chrome"]
