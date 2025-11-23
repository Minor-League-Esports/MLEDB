# Digital Ocean Certificate Fix - Critical Update

## Certificate Analysis

**CRITICAL FINDING**: The existing `ca-certificate.crt` file is **NOT** a valid Digital Ocean certificate. It's a self-signed certificate that was likely created for internal testing or a different database provider.

## The Problem

The current certificate in your repository appears to be a self-signed certificate with:
- Subject: "8a79dedd-5d49-441a-8bea-1032baa2a043 Project CA"
- Issuer: Same as subject (self-signed)
- Valid from: Nov 1, 2021 to Oct 30, 2031

**This will NOT work with Digital Ocean managed databases.**

## Digital Ocean Certificate Requirements

Digital Ocean uses **standard trusted CA certificates**, specifically:
1. **DigiCert Global Root CA** (most common)
2. **Let's Encrypt Root CA** (for some services)
3. **System trusted certificates** (your OS should already have these)

## Solution Options

### Option 1: Use System Certificates (Recommended)
Digital Ocean databases use standard trusted CA certificates that are already installed on most systems. You likely don't need a custom certificate file.

**Update your Mikro-ORM configuration to use system certificates:**

```typescript
// In src/factories/ORMFactory.ts
driverOptions: {
    connection: Boolean(process.env.SPROCKET) ? {} : {
        ssl: {
            rejectUnauthorized: true,
            // Remove the 'ca' property to use system certificates
        }
    }
}
```

### Option 2: Use DigiCert Global Root CA
If you need explicit certificate validation, use the DigiCert certificate:

```bash
# Download the correct certificate
curl -o ca-certificate.crt https://cacerts.digicert.com/DigiCertGlobalRootCA.crt
```

### Option 3: Download from Digital Ocean Console
1. Log into your Digital Ocean account
2. Go to your database cluster
3. Download the CA certificate from the "Settings" or "Connection" tab
4. Replace the existing `ca-certificate.crt` file

## Updated Configuration

I've prepared an updated Mikro-ORM configuration that handles both scenarios:

```typescript
// Enhanced configuration for Digital Ocean
const sslConfig = Boolean(process.env.SPROCKET) ? {} : {
    ssl: {
        rejectUnauthorized: true,
        // Only use custom CA if file exists and is valid
        ...(fs.existsSync("ca-certificate.crt") && fs.statSync("ca-certificate.crt").size > 0 ? {
            ca: fs.readFileSync("ca-certificate.crt").toString()
        } : {})
    }
};
```

## Testing the Fix

### Test 1: System Certificates (Recommended)
1. Temporarily rename the current certificate:
   ```bash
   mv ca-certificate.crt ca-certificate.crt.old
   ```
2. Update your connection string to include `sslmode=require`
3. Test the connection

### Test 2: DigiCert Certificate
1. Download the DigiCert certificate:
   ```bash
   curl -o ca-certificate.crt https://cacerts.digicert.com/DigiCertGlobalRootCA.crt
   ```
2. Test the connection

### Test 3: Digital Ocean Console Certificate
1. Download the certificate from your Digital Ocean database console
2. Replace the `ca-certificate.crt` file
3. Test the connection

## Connection String Format

Make sure your connection string includes SSL parameters:
```
postgresql://username:password@your-db-host.db.ondigitalocean.com:25060/defaultdb?sslmode=require
```

## Verification Steps

1. **Check certificate validity**:
   ```bash
   openssl x509 -in ca-certificate.crt -text -noout | grep -A 5 "Subject:"
   ```

2. **Test database connection**:
   ```bash
   psql "postgresql://username:password@host:port/database?sslmode=require"
   ```

3. **Monitor application logs** for SSL connection errors

## Recommendation

**Start with Option 1 (system certificates)** as it's the most reliable approach for Digital Ocean. Only use custom certificates if system certificates don't work.

The enhanced logging I added will help you identify which certificate approach works best for your specific Digital Ocean setup.