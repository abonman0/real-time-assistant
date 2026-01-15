// server/src/config/data-source.ts
import "reflect-metadata";
import { DataSource } from "typeorm";
import dotenv from "dotenv";

dotenv.config();

export const AppDataSource = new DataSource({
    type: "mysql",
    host: "localhost",
    port: 3306,
    username: "root", 
    password: "Taha2003ToyranAbC", 
    database: "speaking_partner_db",
    synchronize: true, 
    logging: false,
    entities: ["src/entities/**/*.ts"], 
    subscribers: [],
    migrations: [],
});