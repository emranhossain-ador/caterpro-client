import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins/admin";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { ac, roles } from "./permissions";

const client = new MongoClient(process.env.MONGO_DB_URL as string);
const db = client.db('caterprodb');

export const auth = betterAuth({
    emailAndPassword: {
        enabled: true,
        minPasswordLength: 6,
        maxPasswordLength: 15
    },
    database: mongodbAdapter(db, {
        client,
    }),
    socialProviders: {
        google: {
            clientId: process.env.GOOGLE_CLIENT_ID as string,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        },
    },
    plugins: [
        admin({
            defaultRole: "customer",
            adminRoles: ["admin"],
            ac,
            roles,
        }),
    ],
    user: {
        additionalFields: {
            role: {
                type: "string",
                input: false,
                defaultValue: 'customer'
            },
            address: {
                type: "string",
                input: true,
                required: false,
            },
            phoneNumber: {
                type: "string",
                input: true,
                required: false,
            },
            businessName: {
                type: "string",
                input: true,
                required: false,
            },
        }
    }
});