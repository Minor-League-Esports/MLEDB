# Database Connection Guide for Digital Ocean

## Problem Diagnosis

The bot service was experiencing database connection failures due to two main issues:

1. **Missing Certificate**: Docker containers were not copying the `ca-certificate.crt` file
2. **SSL Configuration**: The SSL settings needed adjustment for Digital Ocean compatibility

## Fixed Issues

### 1. Certificate Installation
All Dockerfiles have been updated to explicitly copy the certificate:
- `Dockerfile` - Added `COPY ca-certificate.crt ca-certificate.crt`
- `Dockerfile_12` - Added `COPY ca-certificate.crt ca-certificate.crt`
- `bot.Dockerfile` - Added `COPY ca-certificate.crt ca-certificate.crt`
- `gql.Dockerfile` - Added `COPY ca-certificate.crt ca-certificate.crt`
- `bull_worker.Dockerfile` - Added `COPY ca-certificate.crt ca-certificate.crt`

### 2. Enhanced Mikro-ORM Configuration
The `src/factories/ORMFactory.ts` has been improved with:
- Better SSL configuration (`rejectUnauthorized: true` for security)
- Enhanced connection pool settings
- Comprehensive logging for debugging
- Robust reconnection logic with exponential backoff
- Initial connection testing

## Required Environment Variables

Make sure these environment variables are set in your Docker containers:

### Essential Variables
```bash
# Database connection string from Digital Ocean
connstring="postgresql://username:password@host:port/database?sslmode=require"

# Node environment
NODE_ENV=production

# Optional: Database server name for SSL verification
DB_SERVERNAME="your-db-server-name.db.ondigitalocean.com"
```

### Optional Variables
```bash
# Set this to bypass SSL (not recommended for production)
SPROCKET=true

# Debug logging
DEBUG=true
```

## Testing the Connection

### 1. Build and Run Container
```bash
# Build the image
docker build -f bot.Dockerfile -t mledb-bot .

# Run with environment variables
docker run -e connstring="your-connection-string" -e NODE_ENV=production mledb-bot
```

### 2. Check Logs
Look for these log messages:
- `[ORMFactory] Starting ORM initialization...`
- `[ORMFactory] Successfully loaded CA certificate`
- `[ORMFactory] Initial database connection successful`

### 3. Verify Certificate
To verify the certificate is in the container:
```bash
docker run --rm -it mledb-bot ls -la ca-certificate.crt
```

## Digital Ocean Specific Settings

### Connection String Format
```
postgresql://username:password@db-hostname.db.ondigitalocean.com:25060/defaultdb?sslmode=require
```

### SSL Requirements
- Digital Ocean requires SSL connections
- The certificate file must be present
- `sslmode=require` should be in the connection string

## Troubleshooting

### Certificate Issues
If you see `[ORMFactory] Failed to load CA certificate`:
- Verify the certificate file exists in the container
- Check file permissions
- Ensure the Dockerfile copies the certificate

### Connection Issues
If you see `[ORMFactory] Initial database connection failed`:
- Verify the connection string is correct
- Check network connectivity to Digital Ocean
- Ensure firewall rules allow the connection
- Verify database user permissions

### SSL Issues
If you see SSL-related errors:
- Try setting `DB_SERVERNAME` environment variable
- Ensure the connection string includes `sslmode=require`
- Verify the certificate is valid and not expired

## Security Notes

- The `rejectUnauthorized` is now set to `true` for better security
- Connection strings are logged with credentials masked
- Certificate file should be kept secure and not committed to version control