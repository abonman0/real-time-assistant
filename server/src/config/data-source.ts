// server/src/config/data-source.ts
import "reflect-metadata";
import { DataSource } from "typeorm";
import dotenv from "dotenv";
import path from "path";

// .env dosyasını server klasöründen oku
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

// MySQL veritabanı bağlantı bilgileri
const MYSQL_HOST = process.env.MYSQL_HOST || process.env.DB_HOST || "localhost";
const MYSQL_PORT = parseInt(process.env.MYSQL_PORT || process.env.DB_PORT || "3306");
const MYSQL_USER = process.env.MYSQL_USER || process.env.DB_USER || "root";
const MYSQL_PASSWORD = process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || "Taha2003ToyranAbC";
const MYSQL_DATABASE = process.env.MYSQL_DATABASE || process.env.DB_NAME || "speaking_partner";

export const AppDataSource = new DataSource({
    type: "mysql",
    host: MYSQL_HOST,
    port: MYSQL_PORT,
    username: MYSQL_USER,
    password: MYSQL_PASSWORD,
    database: MYSQL_DATABASE,
    synchronize: true, // Otomatik tablo oluşturma
    logging: false,
    entities: ["src/entities/**/*.ts"], 
    subscribers: [],
    migrations: [],
    charset: "utf8mb4",
    timezone: "+00:00",
});