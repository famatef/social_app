import { App, cert, getApps, initializeApp } from "firebase-admin";
import { getMessaging } from "firebase-admin/messaging";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

class NotificationService {
    private Client: App | undefined;

    constructor() {
        // Defer Firebase setup until a notification is sent so the app can start
        // when notification credentials have not been configured yet.
        this.Client = this.initializeApp();
    }

    private initializeApp(): App | undefined {
        const existingApp = getApps()[0];
        if (existingApp) return existingApp;

        // Keep the credential outside dist so TypeScript builds do not need to copy secrets.
        const credentialPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH
            ? resolve(process.cwd(), process.env.FIREBASE_SERVICE_ACCOUNT_PATH)
            : resolve(process.cwd(), "firebase.json");

        let serviceAccount: Record<string, unknown>;
        try {
            serviceAccount = JSON.parse(readFileSync(credentialPath, "utf8"));
        } catch (error) {
            console.warn(
                `Firebase notifications are disabled: service account file not found or invalid at ${credentialPath}. ` +
                "Set FIREBASE_SERVICE_ACCOUNT_PATH or place firebase.json in the project root."
            );
            return undefined;
        }

        return initializeApp({ credential: cert(serviceAccount) });
    }

    private getClient(): App {
        if (!this.Client) {
            this.Client = this.initializeApp();
        }
        if (!this.Client) {
            throw new Error(
                "Firebase notifications are not configured. Set FIREBASE_SERVICE_ACCOUNT_PATH to a valid service account JSON file."
            );
        }
        return this.Client;
    }

    async sendNotification({ token, data }: {
        token: string;
        data: {
            title: string;
            body: string;
        };
    }) {
        return await getMessaging(this.getClient()).send({
            token,
            data,
        });
    }
    async sendNotifications({ tokens, data }: {tokens: string[]; data: { title: string; body: string }}) {
        return await getMessaging(this.getClient()).sendEachForMulticast({
            tokens,
            data
        });
    }
}

export default new NotificationService();
