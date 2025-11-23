#!/bin/bash

# Script to download the correct Digital Ocean CA certificate
# This should be run to get the proper certificate for Digital Ocean databases

echo "Downloading Digital Ocean CA certificates..."

# Digital Ocean uses DigiCert certificates
# Download the DigiCert Global Root CA certificate
curl -o digicert-global-root-ca.crt https://cacerts.digicert.com/DigiCertGlobalRootCA.crt

# Alternative: Let's Encrypt certificate (also commonly used)
curl -o lets-encrypt-root-ca.crt https://letsencrypt.org/certs/isrgrootx1.pem

# Digital Ocean specific certificate (if available)
# This is the most likely certificate needed for Digital Ocean managed databases
curl -o digital-ocean-ca.crt https://www.digitalocean.com/docs/databases/ca-certificate.crt 2>/dev/null || echo "Digital Ocean specific certificate not available, using DigiCert"

echo "Certificates downloaded. You should use the DigiCert Global Root CA for Digital Ocean databases."
echo "Replace the ca-certificate.crt file with digicert-global-root-ca.crt"

# Show certificate details
echo ""
echo "DigiCert Global Root CA Details:"
openssl x509 -in digicert-global-root-ca.crt -text -noout | grep -A 5 "Subject:"

echo ""
echo "Let's Encrypt Root CA Details:"
openssl x509 -in lets-encrypt-root-ca.crt -text -noout | grep -A 5 "Subject:"