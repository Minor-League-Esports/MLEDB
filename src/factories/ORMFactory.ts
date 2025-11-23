import { MikroORM } from "@mikro-orm/core";
import { readFileSync, existsSync, statSync } from "fs";

let orm: MikroORM;

export async function getORM(): Promise<MikroORM> {
    if (orm) return orm;

    // Add diagnostic logging
    console.log("[ORMFactory] Starting ORM initialization...");
    console.log("[ORMFactory] NODE_ENV:", process.env.NODE_ENV);
    console.log("[ORMFactory] SPROCKET:", process.env.SPROCKET);
    console.log("[ORMFactory] connstring exists:", !!process.env.connstring);

    // Enhanced certificate handling for Digital Ocean
    let ca: string | undefined;
    const certPath = "ca-certificate.crt";

    if (existsSync(certPath) && statSync(certPath).size > 0) {
        try {
            const certContent = readFileSync(certPath).toString();

            // Validate certificate format
            if (certContent.includes("-----BEGIN CERTIFICATE-----") && certContent.includes("-----END CERTIFICATE-----")) {
                ca = certContent;
                console.log("[ORMFactory] Successfully loaded CA certificate");

                // Log certificate details for debugging
                const certLines = certContent.split('\n');
                const subjectLine = certLines.find(line => line.includes("Subject:"));
                if (subjectLine) {
                    console.log("[ORMFactory] Certificate subject:", subjectLine.trim());
                }
            } else {
                console.warn("[ORMFactory] Warning: Certificate file does not appear to be a valid PEM format");
                console.warn("[ORMFactory] File content preview:", certContent.substring(0, 100) + "...");
                ca = undefined; // Don't use invalid certificate
            }
        } catch (error) {
            console.error("[ORMFactory] Failed to load CA certificate:", error.message);
            console.error("[ORMFactory] Certificate file path:", process.cwd() + "/" + certPath);
            ca = undefined; // Don't fail completely, allow system certificates
        }
    } else {
        console.log("[ORMFactory] No CA certificate file found, will use system certificates");
    }

    // Enhanced SSL configuration for Digital Ocean
    const sslConfig = Boolean(process.env.SPROCKET) ? {} : {
        ssl: {
            rejectUnauthorized: true, // Changed from false for better security
            // Only include CA if we have a valid certificate
            ...(ca ? { ca: ca } : {}),
            // Additional SSL options for Digital Ocean compatibility
            servername: process.env.DB_SERVERNAME || undefined,
        }
    };

    console.log("[ORMFactory] SSL configuration:", JSON.stringify(sslConfig, null, 2));
    console.log("[ORMFactory] Connection string (masked):", process.env.connstring?.replace(/:\/\/[^@]+@/, "://***:***@"));

    orm = await MikroORM.init({
        entities: process.env.NODE_ENV === "development"
            ? ["./src/models/**/*.type.ts", "./src/models/**/*.core.ts"]
            : ["./dist/models/**/*.type.js", "./dist/models/**/*.core.js"],
        type: "postgresql",
        driverOptions: {
            connection: sslConfig
        },
        clientUrl: process.env["connstring"],
        subscribers: (await import("../models/db/EventSubscribers")).Subscribers,
        debug: Boolean(process.env?.NODE_ENV !== "production" || process.env.SPROCKET),
        resultCache: {
            expiration: 100,
            options: {}
        },
        // Add connection pool settings for better reliability
        pool: {
            min: 1,
            max: 10,
            acquireTimeoutMillis: 30000,
            createTimeoutMillis: 30000,
            destroyTimeoutMillis: 5000,
            idleTimeoutMillis: 30000,
            reapIntervalMillis: 1000,
            createRetryIntervalMillis: 200,
        },
    });

    // Enhanced connection monitoring with better error handling
    const monitorConnection = async () => {
        try {
            if (!await orm.isConnected()) {
                console.log("[ORMFactory] Database connection lost, attempting to reconnect...");
                try {
                    await orm.close();
                } catch (closeError) {
                    console.log("[ORMFactory] Error closing connection (may already be closed):", closeError.message);
                }

                let retryCount = 0;
                const maxRetries = 3;

                while (retryCount < maxRetries) {
                    try {
                        await orm.connect();
                        console.log("[ORMFactory] Successfully reconnected to database");
                        return;
                    } catch (connectError) {
                        retryCount++;
                        console.error(`[ORMFactory] Reconnection attempt ${retryCount} failed:`, connectError.message);
                        if (retryCount < maxRetries) {
                            await new Promise(resolve => setTimeout(resolve, 5000 * retryCount)); // Exponential backoff
                        }
                    }
                }

                console.error("[ORMFactory] Failed to reconnect after all attempts");
            }
        } catch (error) {
            console.error("[ORMFactory] Error in connection monitoring:", error.message);
        }
    };

    // Try to connect to the database once every minute
    // This should prevent cold start errors
    setInterval(monitorConnection, 60000);

    // Initial connection test
    try {
        await orm.connect();
        console.log("[ORMFactory] Initial database connection successful");
    } catch (initialError) {
        console.error("[ORMFactory] Initial database connection failed:", initialError.message);
        throw initialError;
    }

    return orm;
}
